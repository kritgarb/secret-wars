# Um domínio do Battleworld, lido de config/battleworld/domains.yml.
class Domain
  DATA_PATH = Rails.root.join("config/battleworld/domains.yml")
  ENGLISH_PATH = Rails.root.join("config/battleworld/domains.en.yml")
  TERRAIN_PATH = Rails.root.join("config/battleworld/terrain.json")

  attr_reader :number, :slug

  class << self
    def all = @all ||= load_all
    def terrain = @terrain ||= JSON.parse(TERRAIN_PATH.read)
    def find_by_slug(slug) = all.find { |domain| domain.slug == slug }

    private

    def load_all
      english = YAML.load_file(ENGLISH_PATH)
      YAML.load_file(DATA_PATH).map { |attrs| new(attrs, english.fetch(attrs["number"])) }.freeze
    end
  end

  def initialize(attrs, english)
    @number, @slug, @earth = attrs.values_at("number", "slug", "earth")
    @texts = {
      "pt-BR": attrs.slice("name", "baron", "summary"),
      en: { "name" => attrs["original"], "baron" => english["baron"], "summary" => english["summary"] }
    }
    @series = attrs.fetch("series")
    @beyond_shield = attrs.fetch("beyond_shield", false)
  end

  # Nome, governante e resumo seguem o idioma da visita.
  def name = text["name"]
  def baron = text["baron"]
  def summary = text["summary"]
  def earth = I18n.locale == :en ? @earth&.sub(" e ", " and ") : @earth
  def comics = @series.map { |key| Comic.find(key) }
  def color = terrain.fetch("color")
  def neighbors = terrain.fetch("neighbors").map { |number| self.class.all[number - 1] }
  def piece_path = "/globe/filme/pieces/#{number}.webp"
  def beyond_shield? = @beyond_shield
  def to_param = slug
  # A busca aceita os dois idiomas, seja qual for o da visita.
  def search_text
    names = @texts.values.flat_map { |texts| texts.values_at("name", "baron") }
    I18n.transliterate([ *names, @earth, *comics.flat_map(&:all_titles) ].compact.uniq.join(" ")).downcase
  end

  private

  def text = @texts.fetch(I18n.locale)
  def terrain = self.class.terrain.fetch(number.to_s)
end
