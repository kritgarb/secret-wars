# Mundo Bélico (kritgarb/secret-wars). Rails sem banco de dados.
FROM ruby:3.4.13-slim AS build
WORKDIR /app
ENV RAILS_ENV=production BUNDLE_DEPLOYMENT=1 BUNDLE_WITHOUT=development:test BUNDLE_PATH=/usr/local/bundle
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends build-essential libyaml-dev > /dev/null
COPY Gemfile Gemfile.lock .ruby-version ./
RUN bundle install --quiet
COPY . .
RUN SECRET_KEY_BASE_DUMMY=1 ruby bin/rails assets:precompile

FROM ruby:3.4.13-slim
WORKDIR /app
ENV RAILS_ENV=production BUNDLE_DEPLOYMENT=1 BUNDLE_WITHOUT=development:test BUNDLE_PATH=/usr/local/bundle PORT=3000
RUN useradd --system rails
COPY --from=build /usr/local/bundle /usr/local/bundle
COPY --from=build /app /app
RUN mkdir -p tmp log && chown -R rails tmp log
USER rails
EXPOSE 3000
CMD ["bundle", "exec", "puma", "-C", "config/puma.rb"]
