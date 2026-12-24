---
title: OpenAPI v0.2
description: 'The first release: an OpenAPI 3.1 spec generated from the structs you already have.'
release:
  module: openapi
  versions:
    - version: 0.2.0
      date: 2026-06-01
      summary: 'First release: an OpenAPI 3.1 spec generated from your Go structs.'
    - version: 0.2.1
      date: 2026-06-02
      summary: Paths in the spec include the group prefix.
---

## A spec that lives next to your routes

`kori/openapi` documents a route where you register it. The structs you use for binding and validation become parameters and schemas, with no YAML to maintain and no generation step:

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

- **Schemas** use the `json` and `validate` tags you already write. `doc` and `example` add descriptions and sample values.
- **Operation IDs** are generated from the method and the path, such as `list-todos` and `get-todo`.
- **Output** is available as JSON, YAML and a [Scalar](https://scalar.com) reference page.

The [OpenAPI introduction](/openapi) walks through a complete example.

## v0.2.1

Paths of grouped routes now include the group prefix, such as `/api/v1/todos` instead of `/todos`. The fix is in [Kori v0.2.1](/release-notes/kori-0-2#v021), which this version requires.

## Installing

```bash
go get github.com/douglasmai4/kori/openapi@v0.2.1
```
