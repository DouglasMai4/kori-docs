---
title: Using Chi
description: Register Kori routes on a Chi router, with its patterns, middleware and sub-routers.
---

Kori uses `http.ServeMux` by default, but works on a [Chi](https://github.com/go-chi/chi) v5 router too. Pass it where the examples use `mux`:

```bash
go get github.com/go-chi/chi/v5
```

```go
r := chi.NewRouter()
r.Use(middleware.Logger, middleware.Recoverer)

// plain Chi routes, untouched
r.Get("/health", healthHandler)

// Kori routes on the same router
api := kori.Group(r, "/api", authMiddleware)
kori.GET(api, "/users/{id:[0-9]+}", getUser)
```

Chi fills `r.PathValue`, so handlers and `kori.BindPath` work the same on both routers.

## When to choose Chi

`http.ServeMux` covers most APIs and adds no dependency. Chi is worth it when you need regular expressions in patterns, sub-routers with `Mount`, or already have an application built on it.

Kori passes patterns through unchanged, so matching follows the rules of the router:

| | `http.ServeMux` | Chi |
| --- | --- | --- |
| Rest of the path | `/files/{path...}` | `/files/*`, read with `r.PathValue("*")` |
| Regular expressions | No | `/{id:[0-9]+}` |
| `/` | Every unmatched path | Only `/` |
| `HEAD` on a `GET` route | Answered | `405` |

## Groups

Chi's own sub-routers accept Kori routes:

```go
r.Route("/admin", func(r chi.Router) {
    r.Use(middleware.NoCache)
    kori.GET(r, "/users/{id}", getUser)
})
```

A Kori group is not a Chi router. It has the prefix, middleware and options of `kori.Group` and `kori.With`, but not methods such as `Use`, `Get` or `Route`. Write functions that register routes with the `kori.Router` interface, which accepts both.

The OpenAPI module sees the prefix of Kori groups, not the prefix of `r.Route` or `r.Mount`. For documented routes, prefer `kori.Group`.

## 404 and 405 responses

`kori.MuxErrors` is only for `http.ServeMux`. On Chi, use its hooks to write these responses in the format of your other errors:

```go
r.NotFound(func(w http.ResponseWriter, r *http.Request) {
    kori.HandleError(w, r, kori.NotFound("not found"))
})
r.MethodNotAllowed(func(w http.ResponseWriter, r *http.Request) {
    kori.HandleError(w, r, kori.NewError(http.StatusMethodNotAllowed, "method not allowed"))
})
```

## Chi middleware on `http.ServeMux`

Chi's [`middleware`](https://pkg.go.dev/github.com/go-chi/chi/v5/middleware) package is made of standard `net/http` middleware. Most of it works without Chi's router:

```go
mux := http.NewServeMux()
kori.GET(mux, "/users", listUsers)

http.ListenAndServe(":8080", middleware.Logger(middleware.Recoverer(mux)))
```
