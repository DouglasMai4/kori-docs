---
title: OpenAPI v0.2
description: 'A primeira versão: uma especificação OpenAPI 3.1 gerada a partir das structs que você já tem.'
release:
  module: openapi
  versions:
    - version: 0.2.0
      date: 2026-06-01
      summary: 'Primeira versão: uma especificação OpenAPI 3.1 gerada a partir das suas structs Go.'
    - version: 0.2.1
      date: 2026-06-02
      summary: Os caminhos na especificação incluem o prefixo do grupo.
---

## Uma especificação ao lado das suas rotas

O `kori/openapi` documenta uma rota no lugar em que você a registra. As structs que você usa no binding e na validação viram parâmetros e schemas, sem YAML para manter e sem etapa de geração:

```go
spec := kopenapi.NewSpec(kopenapi.Config{Title: "Todo API", Version: "1.0.0"})

kori.GET(r, "/todos", listTodos, spec.Route(kopenapi.RouteConfig{
    Summary:   "List todos",
    Tags:      []string{"todos"},
    Params:    ListParams{},
    Responses: map[int]any{200: []Todo{}},
}))

r.Get("/openapi.json", spec.JSONHandler())
r.Get("/docs", spec.ScalarHandler("/openapi.json"))
```

- **Schemas** usam as tags `json` e `validate` que você já escreve. `doc` e `example` adicionam descrições e valores de exemplo.
- **IDs de operação** são gerados a partir do método e do caminho, como `list-todos` e `get-todo`.
- **A saída** está disponível em JSON, YAML e em uma página de referência do [Scalar](https://scalar.com).

A [introdução ao OpenAPI](/pt-br/openapi) percorre um exemplo completo.

## v0.2.1

Os caminhos de rotas em grupos agora incluem o prefixo do grupo, como `/api/v1/todos` em vez de `/todos`. A correção está no [Kori v0.2.1](/pt-br/release-notes/kori-0-2#v021), que esta versão exige.

## Instalando

```bash
go get github.com/douglasmai4/kori/openapi@v0.2.1
```
