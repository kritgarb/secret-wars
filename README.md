# Mundo Bélico

Atlas 3D do Mundo Bélico (Battleworld), o planeta criado pelo Doutor Destino em *Secret Wars* (2015), com os 41 territórios do mapa oficial, quem governa cada um e em quais HQs aparecem. O planeta tem dois visuais: o do filme e o dos quadrinhos.

Projeto de fã, sem vínculo com Marvel ou Disney. Não inclui artes nem capas das HQs. O logotipo na tela inicial é da Marvel.

## Rodar

Requer Ruby 3.4.

```
bundle install
bin/rails server
```

No Windows, use `ruby bin/rails server`. O site abre em http://localhost:3000.

## Testar

```
bin/rails test
bin/rubocop
bin/brakeman
```

O GitHub Actions roda os mesmos três comandos a cada push na `main` e em cada pull request.

## Onde fica cada coisa

- `config/battleworld/domains.yml` e `comics.yml`: textos, barões e séries.
- `config/battleworld/gcd_cache.json`: datas e créditos já baixados.
- `app/javascript/globe`: cena 3D (three.js).
- `script/globe`: gera as texturas em `public/globe`, nos visuais `filme` e `quadrinhos`. Só rode de novo ao mudar a geografia: `npm install && npm run bake`.
- `bin/rails comics:sync`: baixa datas e créditos das HQs. A API tem limite por hora; a tarefa continua de onde parou.

## Fontes

- Nomes em português: os usados na imprensa brasileira quando existem; os demais são tradução deste projeto.
- Posição e numeração dos domínios: mapa promocional da Marvel. Litoral, relevo e cores são criação deste projeto.
- Dados das HQs: [Grand Comics Database](https://www.comics.org), CC BY-SA 4.0.
- Fontes Big Shoulders e Saira, licença OFL. three.js, licença MIT.
