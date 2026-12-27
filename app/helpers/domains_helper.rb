module DomainsHelper
  # Letras da linha mais longa quando o título quebra em até duas linhas. O CSS usa para encher a coluna.
  def title_fit(title)
    words = title.split
    splits = (1..words.size).map { |i| [ words.first(i).join(" "), words.drop(i).join(" ") ].map(&:size).max }
    [ splits.min, 6 ].max
  end

  # Tamanhos na colcha do índice: 41 blocos ocupam 54 células, que fecham em 6, 3 e 2 colunas.
  def tile_size(domain)
    case domain.number
    when 1, 19, 31 then "big"
    when 9, 10, 24, 37 then "wide"
    end
  end

  def issues_label(comic)
    return t("domains.comic.single_issue") if comic.single_issue?

    first, last = comic.issues.split("–")
    t("domains.comic.issues", first: first, last: last)
  end

  # O outro idioma, como o visitante o chama, e o código usado no endereço.
  def other_language = I18n.locale == :en ? { code: "pt", lang: "pt-BR", name: "Ver em português" } : { code: "en", lang: "en", name: "View in English" }
end
