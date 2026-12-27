namespace :comics do
  desc "Baixa data e créditos das HQs do Grand Comics Database (retoma de onde parou)"
  task sync: :environment do
    path = Comic::CACHE_PATH
    cache = path.exist? ? JSON.parse(path.read) : {}
    client = GcdClient.new

    Comic.all.each_value do |comic|
      next if cache.key?(comic.key)

      series = comic.gcd_id ? client.series(comic.gcd_id) : client.find_series(comic.us_title)
      next puts("sem resultado: #{comic.title}") unless series

      id = series["api_url"][%r{/series/(\d+)/}, 1].to_i
      cache[comic.key] = { "gcd_id" => id, **client.first_issue(series) }
      path.write(JSON.pretty_generate(cache) + "\n")
      puts "ok: #{comic.title}"
      sleep 1
    rescue GcdClient::RateLimited => error
      puts "#{error.message}. Salvas até agora: #{cache.size} de #{Comic.all.size}."
      break
    rescue GcdClient::Error => error
      puts "erro em #{comic.title}: #{error.message}"
    end
  end
end
