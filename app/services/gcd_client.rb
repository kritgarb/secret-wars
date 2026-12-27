require "net/http"

# Lê séries e edições da API pública do Grand Comics Database (dados CC BY-SA 4.0).
class GcdClient
  HOST = "www.comics.org"

  class Error < StandardError; end
  class RateLimited < Error
    attr_reader :retry_after

    def initialize(retry_after)
      @retry_after = retry_after.to_i
      super("Limite da API atingido; tente de novo em #{(@retry_after / 60.0).ceil} min")
    end
  end

  # A busca já devolve a lista de edições, o que poupa uma consulta por série.
  def find_series(title)
    results = get("/api/series/name/#{ERB::Util.url_encode(title)}/year/2015/").fetch("results")
    matches = results.select { |s| s["name"].casecmp?(title) && s["country"] == "us" && s["active_issues"].any? }
    matches.max_by { |s| s["active_issues"].size }
  end

  def series(id) = get("/api/series/#{Integer(id)}/")

  def first_issue(series)
    issue = get(URI(series.fetch("active_issues").first).path)
    story = issue.fetch("story_set").find { |s| s["type"] == "comic story" } || {}
    { "on_sale" => issue["on_sale_date"].presence, "writers" => names(story["script"]), "artists" => names(story["pencils"]) }
  end

  private

  def names(credit)
    credit.to_s.split(";").map { |name| name.gsub(/\(.*?\)|\[.*?\]/, "").squish }
      .reject { |name| name.empty? || name.in?(%w[? None]) }.uniq
  end

  def get(path)
    uri = URI::HTTPS.build(host: HOST, path: path, query: "format=json")
    response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 25) do |http|
      http.get(uri.request_uri, "User-Agent" => "battleworld-atlas/0.1", "Accept" => "application/json")
    end
    raise RateLimited, response["Retry-After"] if response.code == "429"
    raise Error, "GCD respondeu #{response.code} em #{path}" unless response.is_a?(Net::HTTPSuccess)

    JSON.parse(response.body)
  rescue JSON::ParserError, SocketError, Timeout::Error, SystemCallError, OpenSSL::SSL::SSLError => error
    raise Error, "Falha ao ler #{path}: #{error.message}"
  end
end
