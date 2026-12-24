---
title: Kori v0.2
description: O módulo OpenAPI chega, e as options enxergam o caminho completo das rotas em grupos.
release:
  module: kori
  versions:
    - version: 0.2.0
      date: 2026-06-01
      summary: Lançada junto com o novo módulo kori/openapi.
    - version: 0.2.1
      date: 2026-06-02
      summary: As options recebem o caminho completo das rotas dentro de grupos.
---

## Suporte a OpenAPI

Esta versão marca o lançamento do `kori/openapi`, um módulo separado que gera uma especificação OpenAPI 3.1 a partir das structs que você já usa no binding. O pacote principal não mudou. Veja em [OpenAPI v0.2](/pt-br/release-notes/openapi-0-2) o que o módulo faz.

## v0.2.1

Uma option em uma rota de grupo recebia só a última parte do caminho. `RouteInfo.Pattern` agora inclui o prefixo de todos os grupos acima:

```go
api := kori.Group(r, "/api/v1")
admin := kori.Group(api, "/admin")

kori.GET(admin, "/users", listUsers, logRoute)
// v0.2.0: ri.Pattern == "/users"
// v0.2.1: ri.Pattern == "/api/v1/admin/users"
```

Para carregar o prefixo, `kori.Group` agora retorna `*kori.Router` em vez de `chi.Router`. Ele embute `chi.Router`, então os métodos do Chi continuam funcionando.

## Atualizando

```bash
go get github.com/douglasmai4/kori@v0.2.1
```

Se você usa `kori/openapi` com grupos, atualize os dois módulos. Sem essa correção, a especificação lista os caminhos sem o prefixo.
