Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  root "domains#home"
  get "dominios" => "domains#index", as: :domains
  get "dominios/:slug" => "domains#show", as: :domain
  get "filmes" => "domains#films", as: :films
end
