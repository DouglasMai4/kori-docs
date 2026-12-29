---
title: Custom error responses
description: Replace the default error format, log unexpected errors, and map domain errors to HTTP status codes.
---

Every error a Kori handler returns passes through one function: the error handler. Replace it once and the whole API changes shape, or set one per router.

## The default

Out of the box, `*HTTPError` values are written as JSON with their status, and any other error becomes a generic 500 so internals never leak:

```json
{ "message": "user not found" }
{ "message": "validation failed", "details": [{ "field": "email", "pointer": "/email", "tag": "email", "message": "email must be a valid email address" }] }
{ "message": "internal server error" }
```

## Logging unexpected errors

The most common customization keeps the format and adds logging for anything that is not an `HTTPError`. `HTTPError` already encodes to the default body, so `kori.JSON` writes it as is:

```go
func main() {
    kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
        var he *kori.HTTPError
        if !errors.As(err, &he) {
            slog.ErrorContext(r.Context(), "unhandled error",
                "method", r.Method,
                "path", r.URL.Path,
                "err", err,
            )
            he = kori.InternalServerError("internal server error")
        }
        kori.JSON(w, he.Status, he)
    })
}
```

## Mapping domain errors

Keep your service layer free of HTTP and translate at the edge:

```go
// package store
var (
    ErrNotFound  = errors.New("not found")
    ErrDuplicate = errors.New("duplicate")
)
```

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    switch {
    case errors.Is(err, store.ErrNotFound):
        err = kori.NotFound("resource not found")
    case errors.Is(err, store.ErrDuplicate):
        err = kori.Conflict("resource already exists")
    }

    var he *kori.HTTPError
    if !errors.As(err, &he) {
        he = kori.InternalServerError("internal server error")
    }
    kori.JSON(w, he.Status, he)
})
```

Handlers can now simply `return err` from the repository call.

## Problem Details (RFC 9457)

To speak `application/problem+json`, write the response yourself:

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    he := kori.InternalServerError("internal server error")
    errors.As(err, &he)

    w.Header().Set("Content-Type", "application/problem+json")
    w.WriteHeader(he.Status)
    json.NewEncoder(w).Encode(map[string]any{
        "type":     "about:blank",
        "title":    http.StatusText(he.Status),
        "status":   he.Status,
        "detail":   he.Message,
        "instance": r.URL.Path,
        "errors":   he.Details,
    })
})
```

Each validation error in `errors` has a [`pointer`](/core-concepts/validation#locating-nested-fields) to the field in the JSON body. To document these responses, see [Other content types](/openapi/envelopes#other-content-types).

## One format per router

`SetErrorHandler` changes the default of the whole process. When one binary serves two audiences, give each router its own handler with `kori.OnError`:

```go
api := kori.With(kori.Group(mux, "/api"), kori.OnError(writeProblem))
web := kori.With(mux, kori.OnError(renderErrorPage))

kori.GET(api, "/users/{id}", getUser) // application/problem+json
kori.GET(web, "/users/{id}", userPage) // HTML
```

A route can override its router, and nested groups inherit it. Middlewares follow the same choice when they report errors with `kori.HandleError`.

## 404 and 405 from the router

`http.ServeMux` answers requests that match no route in plain text. `kori.MuxErrors` sends those responses to an error handler too:

```go
http.ListenAndServe(":8080", kori.MuxErrors(mux, nil))          // default handler
http.ListenAndServe(":8080", kori.MuxErrors(mux, writeProblem)) // or your own
```

A `404` or `405` returned by your own handlers is not affected. If the mux has a `/` route, it matches everything and there is nothing left for `MuxErrors` to do.

:::caution
`SetErrorHandler` is global. Call it once during startup, before the server begins accepting requests.
:::
