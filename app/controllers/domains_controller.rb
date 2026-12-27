# Todas as telas são a mesma página, com o globo ao fundo; muda só a vista aberta.
class DomainsController < ApplicationController
  before_action { @domains = Domain.all }

  def home
    render_view ""
  end

  def index
    render_view "dominios"
  end

  def show
    @selected = Domain.find_by_slug(params[:slug])
    raise ActionController::RoutingError, "Domínio não encontrado" unless @selected

    render_view @selected.number.to_s
  end

  def films
    render_view "filmes"
  end

  private

  def render_view(view)
    @view = view
    render :atlas
  end
end
