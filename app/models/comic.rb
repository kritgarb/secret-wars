# Uma série de quadrinhos. O básico vem de comics.yml; data e créditos, do cache do GCD.
class Comic
  DATA_PATH = Rails.root.join("config/battleworld/comics.yml")
  CACHE_PATH = Rails.root.join("config/battleworld/gcd_cache.json")

  attr_reader :key, :issues, :gcd_id, :on_sale, :writers, :artists

  class << self
    def all = @all ||= load_all
    def find(key) = all.fetch(key)
    def reload! = @all = nil

    private

    def load_all
      cache = CACHE_PATH.exist? ? JSON.parse(CACHE_PATH.read) : {}
      YAML.load_file(DATA_PATH).to_h { |key, attrs| [ key, new(key, attrs.merge(cache.fetch(key, {}))) ] }
    end
  end

  def initialize(key, attrs)
    @key = key
    @title = attrs.fetch("title")
    @original = attrs["original"]
    @issues = attrs.fetch("issues")
    @gcd_id = attrs["gcd_id"]
    @on_sale = Date.iso8601(attrs["on_sale"]) if attrs["on_sale"].present?
    @writers = attrs["writers"] || []
    @artists = attrs["artists"] || []
  end

  # Título com que a série é catalogada nos EUA.
  def us_title = @original || @title
  def title = I18n.locale == :en ? us_title : @title
  # Só há o que mostrar quando o título da página é uma tradução.
  def original = (@original unless I18n.locale == :en)
  def all_titles = [ @title, @original ].compact
  def single_issue? = issues == "1"
  def url = gcd_id && "https://www.comics.org/series/#{gcd_id}/"
end
