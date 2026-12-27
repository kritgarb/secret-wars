require "test_helper"

class DomainsControllerTest < ActionDispatch::IntegrationTest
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
end
