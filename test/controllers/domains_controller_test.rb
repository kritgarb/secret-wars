require "test_helper"

class DomainsControllerTest < ActionDispatch::IntegrationTest
  setup { visit_from BRAZIL }

  test "a página inicial mostra só o planeta" do
    get root_path
    assert_response :success
    assert_select "h1 img[alt=?]", "Guerras Secretas: Mundo Bélico"
    assert_select ".legal a[href=?]", "https://github.com/kritgarb/secret-wars"
    assert_select "[data-detail][hidden]"
    assert_select "[data-catalog][hidden]"
  end

  test "o índice lista os 41 pedaços" do
    get domains_path
    assert_response :success
    assert_select "[data-catalog]:not([hidden]) li a", 41
  end

  test "cada domínio abre pelo próprio endereço" do
    Domain.all.each do |domain|
      get domain_path(domain)
      assert_response :success
      assert_select "article:not([hidden]) h1", text: domain.name, count: 1
    end
  end

  test "a ficha de filmes abre pelo próprio endereço e esconde os spoilers" do
    get films_path
    assert_response :success
    assert_select "article:not([hidden]) h1", text: "Dos quadrinhos ao cinema", count: 1
    assert_select "details:not([open]) .comics li", 3
  end

  test "domínio inexistente responde 404" do
    get "/dominios/wakanda"
    assert_response :not_found
  end

  test "abre em português no Brasil e em inglês fora, seja qual for o navegador" do
    { BRAZIL => "pt-BR", "2804:14d::1" => "pt-BR", "8.8.8.8" => "en", "81.2.69.142" => "en", "2001:4860:4860::8888" => "en" }.each do |ip, language|
      visit_from ip
      get root_path, headers: { "Accept-Language" => language == "en" ? "pt-BR" : "en-US" }
      assert_select "html[lang=?]", language, message: ip
    end
  end

  test "sem país conhecido, vale o idioma do navegador" do
    visit_from "10.0.0.2"
    get root_path, headers: { "Accept-Language" => "pt-BR,pt;q=0.9" }
    assert_select "html[lang=pt-BR]"
    get root_path, headers: { "Accept-Language" => "de-DE" }
    assert_select "html[lang=en]"
  end

  test "atrás do proxy, vale o IP do visitante" do
    visit_from "172.18.0.5"
    get root_path, headers: { "X-Forwarded-For" => "8.8.8.8" }
    assert_select "html[lang=en]"
    get root_path, headers: { "X-Forwarded-For" => BRAZIL }
    assert_select "html[lang=pt-BR]"
  end

  test "a troca de idioma volta para a mesma página e continua valendo" do
    get "/dominios/terra-verde?lang=en"
    assert_redirected_to "/dominios/terra-verde"
    follow_redirect!
    assert_select "article:not([hidden]) h1", text: "Greenland"
    get films_path
    assert_select "article:not([hidden]) h1", text: "From comics to film"
    get "/filmes?lang=pt"
    follow_redirect!
    assert_select "article:not([hidden]) h1", text: "Dos quadrinhos ao cinema"
  end

  test "a troca de idioma ignora valor desconhecido e não leva para outro site" do
    get "/?lang=xx"
    assert_response :success
    middleware = VisitorLocale.new(->(_) { [ 200, {}, [] ] })
    [ "//exemplo.com", "/\\exemplo.com" ].each do |path|
      _, headers = middleware.call(Rack::MockRequest.env_for("/?lang=en").merge("PATH_INFO" => path))
      assert_equal "/exemplo.com", headers["location"]
    end
  end

  test "em inglês, nenhuma página mostra texto em português" do
    visit_from "8.8.8.8"
    [ root_path, domains_path, films_path, *Domain.all.map { |domain| domain_path(domain) } ].each do |path|
      get path
      assert_response :success
      visible = Nokogiri::HTML(response.body).tap { |page| page.css("script, .language").remove }.text
      assert_no_match(/translation missing|[ãõç]|\b(não|uma|dos|das|território|governa|Destino|Guerras)\b/i, visible, path)
    end
  end

  test "em português, a página de filmes não mostra texto em inglês" do
    get films_path
    assert_select "article:not([hidden]) .summary", text: /Os dois filmes dos Vingadores/
    assert_no_match(/\b(the|and|with|released)\b/i, css_select("article[data-article=filmes]").text)
  end

  private

  BRAZIL = "200.160.2.3"
  private_constant :BRAZIL

  def visit_from(ip) = self.remote_addr = ip
end
