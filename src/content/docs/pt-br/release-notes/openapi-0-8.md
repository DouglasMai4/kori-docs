---
title: OpenAPI v0.8
description: Documente erros como application/problem+json, e qualquer outro tipo de conteúdo.
release:
  module: openapi
  versions:
    - version: 0.8.0
      date: 2026-12-29
      summary: Tipos de conteúdo diferentes de application/json nas respostas.
    - version: 0.8.1
      date: 2026-12-30
      summary: Exemplos de listas e mapas seguem o schema.
---

## Tipos de conteúdo das respostas

Toda resposta era documentada como `application/json`. Envolva um corpo ou um envelope em `ContentType` para documentar o que a API realmente envia:

```go
spec.SetErrorEnvelope(kopenapi.ContentType("application/problem+json", Problem{}))
```

Funciona em todo lugar que recebe uma resposta, inclusive para textos e arquivos. Veja mais em [outros tipos de conteúdo](/pt-br/openapi/envelopes#outros-tipos-de-conteúdo).

## Tipos de conteúdo no openapitest

O [`openapitest`](/pt-br/openapi/testing) agora compara o tipo de conteúdo de uma resposta com o documentado. Antes, ele aceitava qualquer tipo JSON, como `application/problem+json` em uma resposta documentada como `application/json`.

## v0.8.1

A tag `example` de uma lista era documentada como texto puro, então `example:"student"` em um `[]string` aparecia como string. Agora vira `["student"]`, e vírgulas separam os valores. Mapas e listas de structs recebem JSON. Veja mais em [exemplos de listas e mapas](/pt-br/openapi/schemas#exemplos-de-listas-e-mapas).

Tipos numéricos com um método `MarshalText`, que são documentados como string, agora mantêm o exemplo como texto.

## Atualizando

```bash
go get github.com/douglasmai4/kori/openapi@v0.8.1
```

As especificações continuam iguais até você usar `ContentType`. Se um teste começar a falhar por causa do tipo de conteúdo, a especificação estava errada: envolva essa resposta, ou o envelope, em `ContentType`.
