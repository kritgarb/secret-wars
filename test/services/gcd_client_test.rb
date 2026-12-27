require "test_helper"

class GcdClientTest < ActiveSupport::TestCase
  class FakeClient < GcdClient
    def initialize(responses) = @responses = responses
    private def get(path) = @responses.fetch(path)
  end

  test "extrai data e créditos da primeira edição" do
    client = FakeClient.new(
      "/api/series/7/" => { "active_issues" => [ "https://www.comics.org/api/issue/9/?format=json" ] },
      "/api/issue/9/" => { "on_sale_date" => "2015-05-20", "story_set" => [
        { "type" => "cover", "script" => "None", "pencils" => "Capista" },
        { "type" => "comic story", "script" => "Cullen Bunn (credited)", "pencils" => "Matteo Lolli; ?" }
      ] }
    )
    assert_equal({ "on_sale" => "2015-05-20", "writers" => [ "Cullen Bunn" ], "artists" => [ "Matteo Lolli" ] }, client.first_issue(client.series(7)))
  end

  test "a busca escolhe a série americana de mesmo nome com mais edições" do
    series = ->(name, country, issues) { { "name" => name, "country" => country, "active_issues" => Array.new(issues, "x") } }
    expected = series.call("Inferno", "us", 5)
    client = FakeClient.new("/api/series/name/Inferno/year/2015/" => { "results" => [
      series.call("Inferno", "us", 1), series.call("Inferno", "mx", 9), series.call("Inferno: Warzones!", "us", 7), expected
    ] })
    assert_equal expected, client.find_series("Inferno")
  end

  test "o limite de uso informa quanto falta" do
    assert_match "52 min", GcdClient::RateLimited.new("3106").message
  end
end
