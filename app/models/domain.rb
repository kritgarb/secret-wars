# Um domínio do Battleworld, lido de config/battleworld/domains.yml.
class Domain
  DATA_PATH = Rails.root.join("config/battleworld/domains.yml")
  TERRAIN_PATH = Rails.root.join("config/battleworld/terrain.json")

  attr_reader :number, :slug, :name, :original, :baron, :earth, :summary

  class << self
    def all = @all ||= YAML.load_file(DATA_PATH).map { |attrs| new(attrs) }.freeze
    def terrain = @terrain ||= JSON.parse(TERRAIN_PATH.read)
    def find_by_slug(slug) = all.find { |domain| domain.slug == slug }
  end

  def initialize(attrs)
    @number, @slug, @name, @original, @baron, @earth, @summary =
      attrs.values_at("number", "slug", "name", "original", "baron", "earth", "summary")
    @series = attrs.fetch("series")
    @beyond_shield = attrs.fetch("beyond_shield", false)
  end

  def comics = @series.map { |key| Comic.find(key) }
  def color = terrain.fetch("color")
  def neighbors = terrain.fetch("neighbors").map { |number| self.class.all[number - 1] }
  def piece_path = "/globe/filme/pieces/#{number}.webp"
  def beyond_shield? = @beyond_shield
  def to_param = slug
  def search_text = I18n.transliterate([ name, original, baron, earth, *comics.flat_map { |comic| [ comic.title, comic.original ] } ].compact.join(" ")).downcase

  private

  def terrain = self.class.terrain.fetch(number.to_s)
end
