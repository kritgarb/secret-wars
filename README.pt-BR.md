![Logo Secret Wars: Battleworld em verde](app/assets/images/logo.webp)

[English](README.md) | **Português**

# Mundo Bélico

Atlas 3D do Mundo Bélico (Battleworld), o planeta que o Doutor Destino criou em *Guerras Secretas* (2015). Para fãs da Marvel que querem saber quem governa cada um dos 41 territórios e em qual HQ encontrar cada história.

Projeto de fã, sem vínculo com Marvel ou Disney.

## Etiquetas

[![CI](https://github.com/kritgarb/secret-wars/actions/workflows/ci.yml/badge.svg)](https://github.com/kritgarb/secret-wars/actions/workflows/ci.yml)
[![Site](https://img.shields.io/website?url=https%3A%2F%2Fbattleworld.bendevsolutions.com&label=site&up_message=no%20ar&down_message=fora%20do%20ar)](https://battleworld.bendevsolutions.com/)
[![Ruby 3.4](https://img.shields.io/badge/Ruby-3.4-CC342D?logo=ruby&logoColor=white)](https://www.ruby-lang.org/)
[![Rails 8.1](https://img.shields.io/badge/Rails-8.1-D30001?logo=rubyonrails&logoColor=white)](https://rubyonrails.org/)
[![three.js 0.171](https://img.shields.io/badge/three.js-0.171-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/en/v1.0.0/)

## Demonstração

**[battleworld.bendevsolutions.com](https://battleworld.bendevsolutions.com/)**

![O planeta girando e dois territórios sendo abertos](docs/screenshots/demo.webp)

## Screenshots

![Planeta com os nomes dos territórios](docs/screenshots/planeta.jpg)

![Ficha do território Mundo Estranho](docs/screenshots/territorio.jpg)

![Lista dos 41 territórios](docs/screenshots/lista.jpg)

## Funcionalidades

- Globo 3D para girar, aproximar e clicar em cada território
- Dois visuais do planeta: o do filme e o dos quadrinhos
- Ficha de cada território, com governante, realidade de origem, HQs e vizinhos
- Site em português e inglês: abre em português no Brasil e em inglês nos outros países, com troca no menu
- Busca por território, governante ou HQ, nos dois idiomas
- Página com as HQs que inspiraram os filmes dos Vingadores
- Layout próprio para computador, tablet e celular
- Navegação por teclado e respeito à preferência por menos movimento

## Stack utilizada

**Front-end:** three.js, JavaScript com import maps, CSS

**Back-end:** Ruby 3.4, Rails 8.1, sem banco de dados

**Texturas do globo:** Node.js, sharp, simplex-noise

## Instalação

Requer Ruby 3.4.

```bash
  git clone https://github.com/kritgarb/secret-wars.git
  cd secret-wars
  bundle install
```

## Rodando localmente

Clone o projeto

```bash
  git clone https://github.com/kritgarb/secret-wars.git
```

Entre no diretório do projeto

```bash
  cd secret-wars
```

Instale as dependências

```bash
  bundle install
```

Inicie o servidor

```bash
  ruby bin/rails server
```

O site abre em http://localhost:3000.

## Variáveis de Ambiente

Para rodar localmente, nenhuma é necessária. Em produção:

`SECRET_KEY_BASE`: obrigatória. Gere uma com `ruby bin/rails secret`

`PORT`: porta do servidor. Padrão: `3000`

`RAILS_LOG_LEVEL`: nível de detalhe do log. Padrão: `info`

`RAILS_MAX_THREADS`: threads do Puma. Padrão: `3`

## Uso/Exemplos

Cada território é uma linha de `config/battleworld/domains.yml`. Para mudar um texto, edite a linha e reinicie o servidor:

```yaml
- { number: 2, slug: distopia, name: "Distopia", original: "Dystopia", baron: Maestro, earth: "69413", series: [future-imperfect], summary: "O que sobrou depois da guerra nuclear." }
```

Os textos em inglês ficam em `config/battleworld/domains.en.yml`, pelo mesmo número. As frases da interface ficam em `config/locales/pt-BR.yml` e `en.yml`.

As séries citadas em `series` ficam em `config/battleworld/comics.yml`:

```yaml
planet-hulk: { title: "Planeta Hulk", original: "Planet Hulk", issues: "1–5", gcd_id: 89421 }
```

Para baixar as datas e os créditos das HQs que faltam:

```bash
  ruby bin/rails comics:sync
```

A API do Grand Comics Database tem limite por hora. A tarefa continua de onde parou.

Para atualizar a lista de IPs do Brasil, que define o idioma de abertura:

```bash
  ruby bin/rails brazil:ips
```

## Documentação da API

O site não tem API em JSON. Estas são as rotas, que devolvem páginas HTML.

#### Planeta

```http
  GET /
```

#### Lista dos territórios

```http
  GET /dominios
```

#### Ficha de um território

```http
  GET /dominios/${slug}
```

| Parâmetro | Tipo     | Descrição                                                          |
| :-------- | :------- | :----------------------------------------------------------------- |
| `slug`    | `string` | **Obrigatório**. O nome na URL, como `mundo-estranho` ou `arcadia` |

#### Filmes e HQs

```http
  GET /filmes
```

#### Troca de idioma

```http
  GET /?lang=en
```

| Parâmetro | Tipo     | Descrição                                                                      |
| :-------- | :------- | :----------------------------------------------------------------------------- |
| `lang`    | `string` | `pt` ou `en`. Funciona em qualquer página e vale até o navegador ser fechado |

#### Estado do servidor

```http
  GET /up
```

## Documentação de cores

| Cor                 | Hexadecimal                                                       |
| ------------------- | ----------------------------------------------------------------- |
| Abismo (fundo)      | ![#030605](https://dummyimage.com/10/030605/030605.png) `#030605` |
| Manto do Destino    | ![#0b241b](https://dummyimage.com/10/0b241b/0b241b.png) `#0b241b` |
| Lilás do logo       | ![#c58ad0](https://dummyimage.com/10/c58ad0/c58ad0.png) `#c58ad0` |
| Amarelo de destaque | ![#f1e04a](https://dummyimage.com/10/f1e04a/f1e04a.png) `#f1e04a` |
| Osso (texto)        | ![#eceee4](https://dummyimage.com/10/eceee4/eceee4.png) `#eceee4` |
| Ferro (apoio)       | ![#c0cac4](https://dummyimage.com/10/c0cac4/c0cac4.png) `#c0cac4` |

Cada ficha também usa a cor do próprio território, tirada da textura do globo.

## Rodando os testes

Para rodar os testes, rode o seguinte comando

```bash
  ruby bin/rails test
```

Estilo do código e segurança

```bash
  ruby bin/rubocop
  ruby bin/brakeman
```

O GitHub Actions roda os três a cada push na `main` e em cada pull request.

## Deploy

Com `RAILS_ENV=production` e `SECRET_KEY_BASE` definidas, rode

```bash
  ruby bin/rails assets:precompile
  ruby bin/rails server
```

Em produção, o Rails supõe que há um proxy com HTTPS na frente, como Traefik ou nginx. O proxy precisa repassar o IP do visitante em `X-Forwarded-For`, que define o idioma. Não há banco de dados para configurar.

## Documentação

| Caminho | O que tem |
| :-- | :-- |
| `config/battleworld/domains.yml` e `comics.yml` | Textos, governantes e séries |
| `config/battleworld/domains.en.yml` | Textos dos territórios em inglês |
| `config/locales` | Frases da interface nos dois idiomas |
| `config/brazil_ips.txt` | Faixas de IP do Brasil, do LACNIC |
| `config/battleworld/gcd_cache.json` | Datas e créditos já baixados |
| `app/javascript/globe` | Cena 3D |
| `script/globe` | Gerador das texturas de `public/globe` |

## Melhorias

- **Texturas prontas:** relevo, nuvens e luzes são calculados uma vez, em Node, e servidos como imagens
- **Um visual por vez:** as texturas dos quadrinhos só são baixadas por quem escolhe esse visual
- **Uma página só:** trocar de território não recarrega o globo, e cada ficha tem o próprio endereço
- **Sem etapa de build no JavaScript:** o navegador lê os módulos direto, com import maps

## Aprendizados

- **Descobrir o território clicado:** uma textura guarda o número do território em cada pixel. O clique vira latitude e longitude, e o número sai dali
- **Destacar sem redesenhar:** o shader compara esse número com o território escolhido e apaga os outros
- **Respeitar o limite de uma API pública:** o que já foi baixado fica salvo, e a tarefa retoma de onde parou

## FAQ

#### Dá para ler as HQs no site?

Não. O site mostra em qual HQ está cada história, com datas e créditos.

#### Este é o mapa oficial?

A posição e a numeração dos territórios seguem o mapa promocional da Marvel. Litoral, relevo e cores são criação deste projeto.

#### Por que alguns nomes são diferentes dos que conheço?

Os nomes seguem os usados no Brasil quando existem. Os que faltavam foram traduzidos aqui. A busca aceita também o nome em inglês.

#### Como o site escolhe o idioma?

Pelo país do IP, comparado com a lista pública do LACNIC guardada no projeto. Nenhum serviço externo recebe o seu IP. Quem usa VPN pode trocar no menu.

#### Por que algumas HQs estão sem data e créditos?

Eles ainda não foram baixados do Grand Comics Database.

## Roadmap

- Completar as datas e os créditos das 41 séries (14 prontas)

- Revisar os nomes de territórios que ainda não têm tradução conhecida

## Contribuindo

Contribuições são sempre bem-vindas!

Abra uma [issue](https://github.com/kritgarb/secret-wars/issues) para combinar a mudança ou envie um pull request. Os commits seguem o [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).

## Feedback

Se você tiver algum feedback, conte em uma [issue](https://github.com/kritgarb/secret-wars/issues).

## Suporte

Para suporte, abra uma [issue](https://github.com/kritgarb/secret-wars/issues) dizendo o navegador e o aparelho que você usa.

## Relacionados

Seguem alguns projetos relacionados

- [three.js](https://github.com/mrdoob/three.js)
- [Grand Comics Database](https://www.comics.org)

## Referência

- [Grand Comics Database](https://www.comics.org): dados das HQs, CC BY-SA 4.0
- [LACNIC](https://ftp.lacnic.net/pub/stats/lacnic/): faixas de IP do Brasil
- [O Vício](https://ovicio.com.br/todos-os-41-reinos-do-mundo-belico-explicados/): nomes dos territórios em português
- [readme.so](https://readme.so/): modelo deste README

## Licença

O código ainda não tem licença definida. Nomes e logotipo pertencem à Marvel. As fontes Big Shoulders e Saira usam a licença OFL, e o three.js usa a MIT.

## Autores

- [@kritgarb](https://www.github.com/kritgarb)

## Apêndice

O planeta e a história completa estão em *Guerras Secretas* (2015), de Jonathan Hickman e Esad Ribić, edições 1 a 9.
