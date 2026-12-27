# Mundo Bélico

Atlas 3D do Mundo Bélico (Battleworld), o planeta que o Doutor Destino criou em *Guerras Secretas* (2015). Para fãs da Marvel que querem saber quem governa cada um dos 41 territórios e em qual HQ encontrar cada história.

Projeto de fã, sem vínculo com Marvel ou Disney.

[![CI](https://github.com/kritgarb/secret-wars/actions/workflows/ci.yml/badge.svg)](https://github.com/kritgarb/secret-wars/actions/workflows/ci.yml)
![Ruby 3.4](https://img.shields.io/badge/Ruby-3.4-CC342D?logo=ruby&logoColor=white)
![Rails 8.1](https://img.shields.io/badge/Rails-8.1-D30001?logo=rubyonrails&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-0.171-000000?logo=threedotjs&logoColor=white)

## Screenshots

![Planeta com os nomes dos territórios](docs/screenshots/planeta.jpg)

![Ficha do território Mundo Estranho](docs/screenshots/territorio.jpg)

![Lista dos 41 territórios](docs/screenshots/lista.jpg)

## Funcionalidades

- Globo 3D para girar, aproximar e clicar em cada território
- Dois visuais do planeta: o do filme e o dos quadrinhos
- Ficha de cada território, com governante, realidade de origem, HQs e vizinhos
- Busca por território, governante ou HQ, em português ou pelo nome original
- Página com as HQs que inspiraram os filmes dos Vingadores
- Funciona em computador, tablet e celular

## Stack utilizada

**Front-end:** three.js, JavaScript com import maps, CSS

**Back-end:** Ruby 3.4, Rails 8.1, sem banco de dados

**Texturas do globo:** Node.js, sharp, simplex-noise

## Rodando localmente

Requer Ruby 3.4.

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

## Documentação

| Caminho | O que tem |
| :-- | :-- |
| `config/battleworld/domains.yml` e `comics.yml` | Textos, governantes e séries |
| `config/battleworld/gcd_cache.json` | Datas e créditos já baixados |
| `app/javascript/globe` | Cena 3D |
| `script/globe` | Gerador das texturas de `public/globe` |

Baixe as datas e os créditos das HQs. A API tem limite por hora, e a tarefa continua de onde parou

```bash
  ruby bin/rails comics:sync
```

Gere as texturas de novo, só se mudar a geografia

```bash
  cd script/globe
  npm install
  npm run bake
```

## Roadmap

- Completar as datas e os créditos das 41 séries (14 prontas)

- Publicar o site

## Contribuindo

Contribuições são sempre bem-vindas!

Os commits seguem o [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).

## Referência

- [Grand Comics Database](https://www.comics.org): dados das HQs, CC BY-SA 4.0
- [O Vício](https://ovicio.com.br/todos-os-41-reinos-do-mundo-belico-explicados/): nomes dos territórios em português; os que faltavam foram traduzidos neste projeto
- Mapa promocional da Marvel: posição e numeração dos territórios. Litoral, relevo e cores são criação deste projeto

## Licença

O código ainda não tem licença definida. Nomes e logotipo pertencem à Marvel. As fontes Big Shoulders e Saira usam a licença OFL, e o three.js usa a MIT.

## Autores

- [@kritgarb](https://www.github.com/kritgarb)
