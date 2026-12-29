---
title: OpenAPI v0.8
description: Documente erros como application/problem+json, e qualquer outro tipo de conteúdo.
release:
  module: openapi
  versions:
    - version: 0.8.0
      date: 2026-12-29
      summary: Tipos de conteúdo diferentes de application/json nas respostas.
---

## Tipos de conteúdo das respostas

Toda resposta era documentada como `application/json`. Envolva um corpo ou um envelope em `ContentType` para documentar o que a API realmente envia:

```go
spec.SetErrorEnvelope(kopenapi.ContentType("application/problem+json", Problem{}))
```

Funciona em todo lugar que recebe uma resposta, inclusive para textos e arquivos. Veja mais em [outros tipos de conteúdo](/pt-br/openapi/envelopes#outros-tipos-de-conteúdo).

## Tipos de conteúdo no openapitest

O [`openapitest`](/pt-br/openapi/testing) agora compara o tipo de conteúdo de uma resposta com o documentado. Antes, ele aceitava qualquer tipo JSON, como `application/problem+json` em uma resposta documentada como `application/json`.

## Atualizando

```bash
go get github.com/douglasmai4/kori/openapi@v0.8.0
```

As especificações continuam iguais até você usar `ContentType`. Se um teste começar a falhar por causa do tipo de conteúdo, a especificação estava errada: envolva essa resposta, ou o envelope, em `ContentType`.
