---
title: Checking in Tests
description: Fail your tests when a handler and its OpenAPI documentation disagree.
---

A `RouteConfig` repeats what the handler already does, so the two can drift apart: a new field that nobody documented, a `409` missing from the responses. The `openapitest` package makes your tests fail when that happens.

## Wrap the router

`openapitest.Check` returns a handler that serves your router and compares each request with the documentation of its route. Send it the requests your tests already make:

```go
import "github.com/douglasmai4/kori/openapi/openapitest"

func TestCreateTodo(t *testing.T) {
    mux, spec := newAPI() // your function that registers the routes
    api := openapitest.Check(t, spec, mux)

    req := httptest.NewRequest(http.MethodPost, "/todos", strings.NewReader(`{"title":"Buy milk"}`))
    rec := httptest.NewRecorder()
    api.ServeHTTP(rec, req)

    if rec.Code != http.StatusCreated {
        t.Fatalf("status = %d, want 201", rec.Code)
    }
}
```

When something does not match, the test fails with the route and the difference:

```text
POST /todos does not match its documentation:
  request body: documented as api.CreateTodo, handler binds api.NewTodo
    priority: read but not documented
  response 409: not documented, only 201, 422
```

It also works with a real server: `httptest.NewServer(openapitest.Check(t, spec, mux))`.

## What it compares

| `RouteConfig` | Compared with |
| --- | --- |
| `Params` | Names, types and limits of the structs passed to `Bind`, `BindPath`, `BindQuery` and `BindHeader` |
| `Body` | Fields, types and limits of the struct passed to `BindJSON`, `BindForm` or `BindMultipart` |
| `Responses` | The status, the content type, and the fields and types of the JSON sent, including errors and [envelopes](/openapi/envelopes) |

The Go types may have different names, as long as they describe the same thing. Responses are compared as sent, so `kori.RawJSON` and direct writes to `w` count too.

## What it cannot see

- Routes that receive no request in your tests, and routes without `spec.Route`.
- Values read directly from the request, such as `r.PathValue` or `r.URL.Query()`. If a handler binds part of its query and reads the rest directly, the rest is reported as not read.
- The items of a list that was empty in the response.

:::note
A nil slice is sent as `null`, which does not match a documented array, so it is reported. Return an empty slice instead. The same goes for a nil pointer inside a list.
:::
