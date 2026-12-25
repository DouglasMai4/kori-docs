---
title: Kori v1.0
description: Kori runs on net/http with no dependencies, validates on its own, and lets each router have its own error format and limits.
release:
  module: kori
  versions:
    - version: 1.0.0
      date: 2026-12-25
      summary: Routes on http.ServeMux, a built-in validator, no dependencies, and errors and limits per router.
---

## Routes on net/http

Kori now registers routes on the standard `http.ServeMux`. Path values come from `r.PathValue`:

```go
mux := http.NewServeMux()

api := kori.Group(mux, "/api")
kori.GET(api, "/users/{id}", getUser)

http.ListenAndServe(":8080", mux)
```

Chi still works: pass a Chi router in the same place. What changed is that Kori no longer depends on it, and that a [Kori group is not a Chi router](/guides/chi#groups) anymore.

## A built-in validator

The same `validate` tags are now read by Kori's own validator, tested against go-playground/validator. With Chi and the validator gone, the main module has **no dependencies**.

A misspelled rule panics on the first bind of the struct, even when the field is empty, and every rule has a readable message. For a rule that Kori does not have, plug in another validator with [`kori.SetValidator`](/core-concepts/validation#using-another-validator).

## Errors and limits per router

The error format and the body limits used to be global. Now each router, group or route can have its own:

```go
api := kori.With(mux, kori.OnError(writeAPIError), kori.MaxBodyBytes(1<<20))
web := kori.With(mux, kori.OnError(renderErrorPage))

kori.POST(api, "/avatar", uploadAvatar, kori.MaxBodyBytes(20<<20)) // 20 MB here
```

- `kori.OnError` and `kori.MaxBodyBytes` are described in [Custom error responses](/guides/custom-errors#one-format-per-router) and [Body limits](/getting-started/request-binding#body-limits). `MaxBodyBytes` also covers forms and file uploads.
- `kori.HandleError` writes an error from a middleware in the format of the current route. It replaces `kori.GetErrorHandler`, which was removed.
- `kori.MuxErrors` gives the router's own `404` and `405` responses [the same format](/getting-started/error-handling#unmatched-routes).

## Fixes

- A number that does not fit its field returns `400`. Before, `?n=300` in an `int8` reached the handler as `44`.
- `BindMultipart` fills file fields of embedded structs.
- `kori.JSON` returns a `500` when the value cannot be encoded, instead of a `200` with a broken body.
- `NewSSEWriter` works behind middlewares that wrap the response writer, and an event `ID` or name with a line break is rejected. It keeps the `Cache-Control` you set, and a client that leaves early no longer reaches the error handler.

## Upgrading

```bash
go get github.com/douglasmai4/kori@v1.0.0
```

This version has breaking changes. [Migrating to v1](/guides/migrating-to-v1) lists each one with its replacement. If you use the OpenAPI module, update it [in the same step](/release-notes/openapi-0-7).
