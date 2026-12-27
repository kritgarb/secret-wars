require "ipaddr"

# Escolhe o idioma da visita: português para quem acessa do Brasil, inglês para os demais.
# ?lang=en ou ?lang=pt troca à mão, e a escolha dura até o navegador ser fechado.
class VisitorLocale
  RANGES_PATH = File.expand_path("../../config/brazil_ips.txt", __dir__)
  LOCALES = { "pt" => :"pt-BR", "en" => :en }.freeze

  def initialize(app)
    @app = app
    # Por família de IP, em ordem: [primeiro endereço, último endereço].
    @ranges = File.foreach(RANGES_PATH, chomp: true).grep_v(/\A#/).map { |line| line.split("-").map { |ip| IPAddr.new(ip) } }
      .group_by { |first, _| first.ipv4? }.transform_values { |pairs| pairs.map { |pair| pair.map(&:to_i) }.sort }
  end

  def call(env)
    request = ActionDispatch::Request.new(env)
    chosen = Rack::Utils.parse_query(request.query_string)["lang"]
    return remember(request, chosen) if request.get? && LOCALES.key?(chosen)

    I18n.with_locale(LOCALES[request.cookies["lang"]] || locale_for(request)) { @app.call(env) }
  end

  private

  def remember(request, chosen)
    # Uma barra só no começo: "//site" levaria para outro endereço.
    path = "/" + request.path.sub(%r{\A[/\\]+}, "")
    cookie = "lang=#{chosen}; path=/; samesite=lax; httponly#{"; secure" if request.ssl?}"
    [ 302, { "location" => path, "set-cookie" => cookie, "cache-control" => "no-store" }, [] ]
  end

  def locale_for(request)
    ip = IPAddr.new(request.remote_ip.to_s)
    ip = ip.native if ip.ipv4_mapped?
    # Rede interna não tem país: vale o idioma do navegador.
    return by_browser(request) if ip.private? || ip.loopback? || ip.link_local?

    brazil?(ip) ? :"pt-BR" : :en
  rescue IPAddr::Error, ActionDispatch::RemoteIp::IpSpoofAttackError
    by_browser(request)
  end

  def by_browser(request) = request.get_header("HTTP_ACCEPT_LANGUAGE").to_s.match?(/\Apt\b/i) ? :"pt-BR" : :en

  def brazil?(ip)
    ranges, number = @ranges.fetch(ip.ipv4?, []), ip.to_i
    after = ranges.bsearch_index { |first, _| first > number } || ranges.size
    after.positive? && ranges[after - 1].last >= number
  end
end
