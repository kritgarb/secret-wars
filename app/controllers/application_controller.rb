class ApplicationController < ActionController::Base
  # Only allow modern browsers supporting webp images, web push, badges, import maps, CSS nesting, and CSS :has.
  allow_browser versions: :modern, block: -> {
    page = I18n.locale == :en ? "406-unsupported-browser.en.html" : "406-unsupported-browser.html"
    render file: Rails.public_path.join(page), layout: false, status: :not_acceptable
  }
end
