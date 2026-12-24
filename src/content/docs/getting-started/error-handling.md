---
title: Error Handling
---

The most visible difference between a Kori handler and a plain `net/http` handler is the return type.

```go
// plain net/http
func handler(w http.ResponseWriter, r *http.Request) { ... }

// Kori
func handler(w http.ResponseWriter, r *http.Request) error { ... }
```

## Returning errors

Return any `error` from a handler. Kori intercepts it and writes the response.

```go
func getUser(w http.ResponseWriter, r *http.Request) error {
    user, err := db.Find(r.PathValue("id"))
    if err != nil {
        return kori.NotFound("user not found")
    }
    return kori.JSON(w, http.StatusOK, user)
}
```

The rules are:

| Returned value | Behavior |
|---|---|
| `nil` | Nothing — you already wrote the response |
| `*kori.HTTPError` | JSON response with the error's status code |
| Any other `error` | `500 Internal Server Error` |

## HTTP errors

Kori provides constructors for common status codes:

```go
return kori.BadRequest("invalid input")           // 400
return kori.Unauthorized("missing token")         // 401
return kori.Forbidden("insufficient permissions") // 403
return kori.NotFound("user not found")            // 404
return kori.Conflict("email already in use")      // 409
return kori.UnprocessableEntity("invalid data")   // 422
return kori.InternalServerError("unexpected err") // 500
```

All of them accept an optional second argument for structured details:

```go
return kori.NotFound("user not found", map[string]string{
    "id": r.PathValue("id"),
})

return kori.NewError(http.StatusTooManyRequests, "rate limit exceeded", map[string]int{
    "retry_after": 60,
})
```

## Automatic error responses

When a handler returns a `*kori.HTTPError`, the default error handler writes:

```json
{
  "message": "user not found"
}
```

With details:

```json
{
  "message": "rate limit exceeded",
  "details": { "retry_after": 60 }
}
```

Unknown errors (anything that is not `*kori.HTTPError`) produce:

```json
{
  "message": "internal server error"
}
```

## Custom error handler

Replace the default handler with `kori.SetErrorHandler`. Call it once at startup, before any requests are handled.

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    var he *kori.HTTPError
    if !errors.As(err, &he) {
        slog.Error("unhandled error", "err", err, "path", r.URL.Path)
        he = kori.InternalServerError("internal server error")
    }

    w.Header().Set("Content-Type", "application/json; charset=utf-8")
    w.WriteHeader(he.Status)
    json.NewEncoder(w).Encode(he)
})
```

A common use case is RFC 7807 Problem Details:

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    var he *kori.HTTPError
    if !errors.As(err, &he) {
        he = kori.InternalServerError("internal server error")
    }

    w.Header().Set("Content-Type", "application/problem+json")
    w.WriteHeader(he.Status)
    json.NewEncoder(w).Encode(map[string]any{
        "type":   "https://api.example.com/errors",
        "status": he.Status,
        "detail": he.Message,
    })
})
```

## Different formats per router

`SetErrorHandler` is the default of the whole process. `kori.OnError` sets the error handler of a router, group or route, so an API and a website can share a binary:

```go
api := kori.With(mux, kori.OnError(writeAPIError))
web := kori.With(mux, kori.OnError(renderErrorPage))

kori.GET(api, "/api/users/{id}", getUser)
kori.GET(web, "/users/{id}", userPage)
```

The most specific one wins: the route, then the group, then the default. In a middleware, report errors with `kori.HandleError(w, r, err)`, which uses the handler of the current route.

## Unmatched routes

Requests that match no route never reach a Kori handler, so `http.ServeMux` answers `404` and `405` in plain text. Wrap the mux with `kori.MuxErrors` to write them in the same format as your other errors:

```go
http.ListenAndServe(":8080", kori.MuxErrors(mux))
```

It uses the default error handler, or the one you pass as the second argument. On Chi, use [Chi's own hooks](/guides/chi#404-and-405-responses).

## Wrapping the default handler

`kori.GetErrorHandler` returns the default handler. Use it to add behavior around the existing one — logging, metrics, tracing — instead of reimplementing the response format:

```go
base := kori.GetErrorHandler()

kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    slog.Error("request failed", "err", err, "path", r.URL.Path)
    base(w, r, err)
})
```

Capture `base` before calling `SetErrorHandler`, not inside the new handler — otherwise it would call itself.

## HTTPError type

```go
type HTTPError struct {
    Status  int    `json:"-"`
    Message string `json:"message"`
    Details any    `json:"details,omitempty"`
}
```

You can construct one directly for custom status codes:

```go
return kori.NewError(http.StatusPaymentRequired, "payment required")
return kori.NewError(http.StatusServiceUnavailable, "service unavailable", map[string]string{
    "reason": "database unreachable",
})
```
