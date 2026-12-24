---
title: Middleware
---

Kori uses the standard `net/http` middleware signature:

```go
type Middleware = func(http.Handler) http.Handler
```

This is a type alias, not a new type. Any existing `net/http` middleware works with Kori without adaptation, including the ones in Chi's [`middleware`](https://pkg.go.dev/github.com/go-chi/chi/v5/middleware) package.

## Writing middleware

A middleware receives the next handler and returns a new one. To reject a request, write the error with `kori.HandleError`, so it looks like the errors your handlers return:

```go
func requireToken(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        if r.Header.Get("Authorization") == "" {
            kori.HandleError(w, r, kori.Unauthorized("missing token"))
            return
        }
        next.ServeHTTP(w, r)
    })
}
```

## Where middleware runs

Middleware can wrap a group, a single route, or the whole router.

## Group-level middleware

Middleware passed to `kori.Group` applies to every route registered under that group:

```go
api := kori.Group(mux, "/api", authMiddleware)

kori.GET(api, "/users", listUsers)   // authMiddleware applies
kori.POST(api, "/users", createUser) // authMiddleware applies
```

Multiple middleware functions are passed in order:

```go
admin := kori.Group(mux, "/admin", authMiddleware, auditMiddleware)

kori.GET(admin, "/stats", statsHandler)
kori.DELETE(admin, "/users/{id}", deleteUser)
```

## Route-level middleware

`kori.Use` attaches middleware to a single route. It returns an [Option](/core-concepts/options) passed at registration time:

```go
kori.DELETE(mux, "/admin/users/{id}", deleteUser,
    kori.Use(authMiddleware, auditMiddleware),
)
```

Multiple `kori.Use` calls on the same route compose in order:

```go
kori.POST(mux, "/payments", createPayment,
    kori.Use(authMiddleware),
    kori.Use(idempotencyMiddleware),
)
```

## Global middleware

For middleware that must run on every request, wrap the router when you start the server. The outermost one runs first:

```go
http.ListenAndServe(":8080", logging(recoverer(mux)))
```

This also covers requests that match no route: `404` and `405` responses, and CORS preflight requests. Group and route middleware never see those.

## Middleware precedence

Middleware executes from outermost to innermost. The order is:

1. Global (around the router)
2. Group-level (passed to `kori.Group` or `kori.With`), from the parent to the nested group
3. Route-level (`kori.Use`)

```go
mux := http.NewServeMux()

api := kori.Group(mux, "/api", authMiddleware) // 2. runs second

kori.DELETE(api, "/users/{id}", deleteUser,
    kori.Use(auditMiddleware), // 3. runs third
)

http.ListenAndServe(":8080", logging(mux)) // 1. runs first
```
