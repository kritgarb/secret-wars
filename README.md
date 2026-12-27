![Secret Wars: Battleworld logo in green](app/assets/images/logo.webp)

**English** | [Português](README.pt-BR.md)

# Battleworld

A 3D atlas of Battleworld, the planet Doctor Doom created in *Secret Wars* (2015). For Marvel fans who want to know who rules each of the 41 domains and which comic tells each story.

Fan project, not affiliated with Marvel or Disney.

## Badges

[![CI](https://github.com/kritgarb/secret-wars/actions/workflows/ci.yml/badge.svg)](https://github.com/kritgarb/secret-wars/actions/workflows/ci.yml)
[![Site](https://img.shields.io/website?url=https%3A%2F%2Fbattleworld.bendevsolutions.com&label=site&up_message=online&down_message=offline)](https://battleworld.bendevsolutions.com/)
[![Ruby 3.4](https://img.shields.io/badge/Ruby-3.4-CC342D?logo=ruby&logoColor=white)](https://www.ruby-lang.org/)
[![Rails 8.1](https://img.shields.io/badge/Rails-8.1-D30001?logo=rubyonrails&logoColor=white)](https://rubyonrails.org/)
[![three.js 0.171](https://img.shields.io/badge/three.js-0.171-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/en/v1.0.0/)

## Demo

**[battleworld.bendevsolutions.com](https://battleworld.bendevsolutions.com/)**

![The planet spinning and two domains being opened](docs/screenshots/en/demo.webp)

## Screenshots

![Planet with the names of the domains](docs/screenshots/en/planet.jpg)

![Page of the Weirdworld domain](docs/screenshots/en/domain.jpg)

![List of the 41 domains](docs/screenshots/en/list.jpg)

## Features

- 3D globe you can spin, zoom and click, domain by domain
- Two looks for the planet: the film one and the comics one
- A page for each domain, with its ruler, home reality, comics and neighbors
- Site in English and Portuguese: it opens in Portuguese in Brazil and in English everywhere else, with a switch in the menu
- Search by domain, ruler or comic, in both languages
- A page on the comics that inspired the Avengers films
- Dedicated layouts for desktop, tablet and phone
- Keyboard navigation and support for the reduced motion preference

## Tech Stack

**Client:** three.js, JavaScript with import maps, CSS

**Server:** Ruby 3.4, Rails 8.1, no database

**Globe textures:** Node.js, sharp, simplex-noise

## Installation

Requires Ruby 3.4.

```bash
  git clone https://github.com/kritgarb/secret-wars.git
  cd secret-wars
  bundle install
```

## Run Locally

Clone the project

```bash
  git clone https://github.com/kritgarb/secret-wars.git
```

Go to the project directory

```bash
  cd secret-wars
```

Install dependencies

```bash
  bundle install
```

Start the server

```bash
  ruby bin/rails server
```

The site opens at http://localhost:3000.

## Environment Variables

None are needed to run locally. In production:

`SECRET_KEY_BASE`: required. Generate one with `ruby bin/rails secret`

`PORT`: server port. Default: `3000`

`RAILS_LOG_LEVEL`: log detail level. Default: `info`

`RAILS_MAX_THREADS`: Puma threads. Default: `3`

## Usage/Examples

Each domain is one line in `config/battleworld/domains.yml`, with its texts in Portuguese. `original` is the name in English:

```yaml
- { number: 2, slug: distopia, name: "Distopia", original: "Dystopia", baron: Maestro, earth: "69413", series: [future-imperfect], summary: "O que sobrou depois da guerra nuclear." }
```

The English texts are in `config/battleworld/domains.en.yml`, under the same number:

```yaml
2: { baron: Maestro, summary: "What was left after the nuclear war." }
```

To change a text, edit the line and restart the server. Interface texts are in `config/locales/en.yml` and `pt-BR.yml`.

The series listed in `series` are in `config/battleworld/comics.yml`:

```yaml
planet-hulk: { title: "Planeta Hulk", original: "Planet Hulk", issues: "1–5", gcd_id: 89421 }
```

To download the missing comic dates and credits:

```bash
  ruby bin/rails comics:sync
```

The Grand Comics Database API has an hourly limit. The task picks up where it stopped.

To update the list of Brazilian IPs, which sets the opening language:

```bash
  ruby bin/rails brazil:ips
```

## API Reference

The site has no JSON API. These are its routes, which return HTML pages. The paths are in Portuguese in both languages.

#### Planet

```http
  GET /
```

#### List of domains

```http
  GET /dominios
```

#### Domain page

```http
  GET /dominios/${slug}
```

| Parameter | Type     | Description                                                          |
| :-------- | :------- | :------------------------------------------------------------------- |
| `slug`    | `string` | **Required**. The name in the URL, like `mundo-estranho` or `arcadia` |

#### Films and comics

```http
  GET /filmes
```

#### Language switch

```http
  GET /?lang=en
```

| Parameter | Type     | Description                                                          |
| :-------- | :------- | :------------------------------------------------------------------- |
| `lang`    | `string` | `pt` or `en`. Works on any page and lasts until the browser is closed |

#### Server status

```http
  GET /up
```

## Color Reference

| Color               | Hex                                                               |
| ------------------- | ----------------------------------------------------------------- |
| Abyss (background)  | ![#030605](https://dummyimage.com/10/030605/030605.png) `#030605` |
| Doom's cloak        | ![#0b241b](https://dummyimage.com/10/0b241b/0b241b.png) `#0b241b` |
| Logo lilac          | ![#c58ad0](https://dummyimage.com/10/c58ad0/c58ad0.png) `#c58ad0` |
| Highlight yellow    | ![#f1e04a](https://dummyimage.com/10/f1e04a/f1e04a.png) `#f1e04a` |
| Bone (text)         | ![#eceee4](https://dummyimage.com/10/eceee4/eceee4.png) `#eceee4` |
| Iron (secondary)    | ![#c0cac4](https://dummyimage.com/10/c0cac4/c0cac4.png) `#c0cac4` |

Each domain page also uses the domain's own color, taken from the globe texture.

## Running Tests

To run tests, run the following command

```bash
  ruby bin/rails test
```

Code style and security

```bash
  ruby bin/rubocop
  ruby bin/brakeman
```

GitHub Actions runs all three on every push to `main` and on every pull request.

## Deployment

With `RAILS_ENV=production` and `SECRET_KEY_BASE` set, run

```bash
  ruby bin/rails assets:precompile
  ruby bin/rails server
```

In production, Rails assumes there is an HTTPS proxy in front, such as Traefik or nginx. The proxy must pass the visitor's IP in `X-Forwarded-For`, which sets the language. There is no database to set up.

## Documentation

| Path | What it holds |
| :-- | :-- |
| `config/battleworld/domains.yml` and `comics.yml` | Texts, rulers and series |
| `config/battleworld/domains.en.yml` | Domain texts in English |
| `config/locales` | Interface texts in both languages |
| `config/brazil_ips.txt` | Brazilian IP ranges, from LACNIC |
| `config/battleworld/gcd_cache.json` | Dates and credits already downloaded |
| `app/javascript/globe` | 3D scene |
| `script/globe` | Generator of the textures in `public/globe` |

## Optimizations

- **Ready-made textures:** terrain, clouds and lights are computed once, in Node, and served as images
- **One look at a time:** the comics textures are only downloaded by those who choose that look
- **A single page:** switching domains does not reload the globe, and each domain has its own address
- **No JavaScript build step:** the browser reads the modules directly, with import maps

## Lessons Learned

- **Finding the clicked domain:** a texture stores the domain number in each pixel. The click becomes a latitude and longitude, and the number comes from there
- **Highlighting without redrawing:** the shader compares that number with the chosen domain and dims the others
- **Respecting a public API's limit:** what has been downloaded is saved, and the task resumes where it stopped

## FAQ

#### Can I read the comics on the site?

No. The site shows which comic holds each story, with dates and credits.

#### Is this the official map?

The position and numbering of the domains follow Marvel's promotional map. Coastlines, terrain and colors were created for this project.

#### How does the site choose the language?

By the country of the IP, checked against LACNIC's public list, which is stored in the project. No external service receives your IP. If you use a VPN, you can switch in the menu.

#### Why do some comics have no date or credits?

They have not been downloaded from the Grand Comics Database yet.

## Roadmap

- Complete the dates and credits of the 41 series (14 done)

- Review the Portuguese names of domains that have no known translation yet

## Contributing

Contributions are always welcome!

Open an [issue](https://github.com/kritgarb/secret-wars/issues) to discuss the change or send a pull request. Commits follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).

## Feedback

If you have any feedback, tell us in an [issue](https://github.com/kritgarb/secret-wars/issues).

## Support

For support, open an [issue](https://github.com/kritgarb/secret-wars/issues) with the browser and device you use.

## Related

Here are some related projects

- [three.js](https://github.com/mrdoob/three.js)
- [Grand Comics Database](https://www.comics.org)

## Acknowledgements

- [Grand Comics Database](https://www.comics.org): comics data, CC BY-SA 4.0
- [LACNIC](https://ftp.lacnic.net/pub/stats/lacnic/): Brazilian IP ranges
- [O Vício](https://ovicio.com.br/todos-os-41-reinos-do-mundo-belico-explicados/): domain names in Portuguese
- [readme.so](https://readme.so/): template for this README

## License

The code has no license yet. Names and logo belong to Marvel. The Big Shoulders and Saira fonts use the OFL license, and three.js uses MIT.

## Authors

- [@kritgarb](https://www.github.com/kritgarb)

## Appendix

The planet and the full story are in *Secret Wars* (2015), by Jonathan Hickman and Esad Ribić, issues 1 to 9.
