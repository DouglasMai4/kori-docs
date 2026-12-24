---
title: Kori v0.6
description: Declare options uma vez e aplique-as a todas as rotas de um router.
release:
  module: kori
  versions:
    - version: 0.6.0
      date: 2026-12-08
      summary: kori.With aplica as mesmas options a todas as rotas de um router.
---

## Options padrão com `kori.With`

Options como `kori.Use` precisavam ser repetidas em cada rota. `kori.With` as associa a um router, sem adicionar prefixo:

```go
// Antes
kori.GET(r, "/me", me, kori.Use(auth))
kori.GET(r, "/users", listUsers, kori.Use(auth))

// Depois
authed := kori.With(r, kori.Use(auth))
kori.GET(authed, "/me", me)
kori.GET(authed, "/users", listUsers)
```

O router original não muda, então rotas públicas e protegidas podem ficar lado a lado. Grupos criados a partir de `authed` herdam suas options, e as options passadas a uma rota rodam depois das herdadas, então podem sobrescrevê-las. Veja mais em [options padrão](/pt-br/core-concepts/groups#options-padrão).

## Options que compartilham dados

`RouteInfo.Set` e `RouteInfo.Value` permitem que uma option deixe um valor para as options que rodam depois dela. Isso é útil se você escreve suas próprias options: um padrão definido no router pode ser lido por cada rota.

```go
type tagKey struct{}

func Tag(name string) kori.Option {
    return func(ri *kori.RouteInfo) { ri.Set(tagKey{}, name) }
}
```

O [OpenAPI v0.6](/pt-br/release-notes/openapi-0-6) usa isso para respostas e segurança compartilhadas por um grupo. Veja [compartilhando dados entre options](/pt-br/core-concepts/options#compartilhando-dados-entre-options).

## Atualizando

```bash
go get github.com/douglasmai4/kori@v0.6.0
```

Esta versão só adiciona à API. O código existente continua funcionando como está.
