require "test_helper"

class DomainTest < ActiveSupport::TestCase
  test "cobre os 41 pontos do mapa, sem repetir endereço" do
    assert_equal (1..41).to_a, Domain.all.map(&:number)
    assert_equal 41, Domain.all.map(&:slug).uniq.size
  end

  test "toda HQ citada existe no catálogo" do
    Domain.all.each { |domain| assert_kind_of Array, domain.comics }
    assert_empty Comic.all.keys - Domain.all.flat_map { |domain| domain.comics.map(&:key) }
  end

  test "só três domínios ficam além do Escudo" do
    assert_equal %w[terras-mortas perfeicao nova-xandar], Domain.all.select(&:beyond_shield?).map(&:slug)
  end

  test "a busca acha pelo nome em português e pelo original" do
    text = Domain.find_by_slug("terra-verde").search_text
    assert_includes text, "terra verde"
    assert_includes text, "greenland"
  end

  test "a vizinhança vale nos dois sentidos e o recorte existe" do
    Domain.all.each do |domain|
      domain.neighbors.each { |other| assert_includes other.neighbors, domain }
      assert_match(/\A#\h{6}\z/, domain.color)
      assert Rails.public_path.join(domain.piece_path.delete_prefix("/")).exist?
    end
  end

  test "todo domínio tem um lugar no globo" do
    places = JSON.parse(Rails.public_path.join("globe/places.json").read)["places"]
    # O Escudo é um muro, desenhado à parte.
    assert_equal (1..40).map(&:to_s), places.keys.sort_by(&:to_i)
    assert places.values.all? { |place| place["area"].positive? }
  end
end
