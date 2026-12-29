---
title: Kori v1.1
description: Os erros de validação dizem onde um campo aninhado está no corpo da requisição.
release:
  module: kori
  versions:
    - version: 1.1.0
      date: 2026-12-29
      summary: Os erros de validação localizam campos aninhados com um JSON Pointer.
---

## Campos aninhados nos erros de validação

Um erro dentro de uma lista ou de uma struct aninhada informava só o nome do campo, então o cliente não sabia qual item falhou. `ValidationDetail` agora tem um `Pointer`, um JSON Pointer para o campo no corpo da requisição:

```json
{ "field": "quantity", "pointer": "/items/1/quantity", "tag": "min", "param": "1", "message": "quantity must be at least 1" }
```

`field` continua igual. O `BindJSON` preenche o pointer, e outras origens, como query e formulários, o deixam de fora. Veja mais em [localizando campos aninhados](/pt-br/core-concepts/validation#localizando-campos-aninhados).

## Atualizando

```bash
go get github.com/douglasmai4/kori@v1.1.0
```

Os erros de validação de corpos JSON ganham o novo campo `pointer`. Testes que comparam o corpo inteiro da resposta precisam incluí-lo.
