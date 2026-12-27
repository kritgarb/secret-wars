require "net/http"
require "ipaddr"

namespace :brazil do
  desc "Atualiza as faixas de IP do Brasil com a lista pública do LACNIC"
  task ips: :environment do
    lines = Net::HTTP.get(URI("https://ftp.lacnic.net/pub/stats/lacnic/delegated-lacnic-extended-latest")).lines(chomp: true)
    ranges = lines.filter_map do |line|
      _, country, type, start, size, _, status = line.split("|")
      next unless country == "BR" && type.in?(%w[ipv4 ipv6]) && status.in?(%w[allocated assigned])

      first = IPAddr.new(start)
      [ first.family, first.to_i, first.to_i + (type == "ipv4" ? size.to_i : 2**(128 - size.to_i)) - 1 ]
    end
    abort "A lista do LACNIC veio incompleta; nada foi alterado." if ranges.size < 10_000

    merged = ranges.sort.each_with_object([]) do |(family, first, last), all|
      previous = all.last
      if previous && previous[0] == family && first <= previous[2] + 1
        previous[2] = [ previous[2], last ].max
      else
        all << [ family, first, last ]
      end
    end
    text = merged.map { |family, *ends| ends.map { |ip| IPAddr.new(ip, family) }.join("-") }
    VisitorLocale::RANGES_PATH.then { |path| File.write(path, "# Faixas de IP do Brasil, do LACNIC. Atualize com: bin/rails brazil:ips\n#{text.join("\n")}\n") }
    puts "#{text.size} faixas salvas."
  end
end
