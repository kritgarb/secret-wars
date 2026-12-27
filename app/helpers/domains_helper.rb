module DomainsHelper
  MONTHS = %w[janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro].freeze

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

  def month_and_year(date) = "#{MONTHS[date.month - 1]} de #{date.year}"

  def issues_label(comic) = comic.single_issue? ? "Edição 1" : "Edições #{comic.issues.sub("–", " a ")}"
end
