---
title: Routing
---

Kori registers routes on an `http.ServeMux`, or on any other [router](/core-concepts/routing#the-router) such as Chi. Every registration function follows the same shape:

```go
kori.METHOD(router, pattern, handler, ...options)
```

The router is always explicit — Kori never holds a global reference to it.

## HTTP methods

```go
kori.GET(mux, "/users", listUsers)
kori.POST(mux, "/users", createUser)
kori.PUT(mux, "/users/{id}", replaceUser)
kori.PATCH(mux, "/users/{id}", updateUser)
kori.DELETE(mux, "/users/{id}", deleteUser)
kori.HEAD(mux, "/users/{id}", headUser)
kori.OPTIONS(mux, "/users", optionsUsers)
```

## Route parameters

Name parameters with `{param}` in the pattern and read them with `r.PathValue`:

```go
func getUser(w http.ResponseWriter, r *http.Request) error {
    id := r.PathValue("id")
    // use id...
    return kori.JSON(w, http.StatusOK, user)
}
```

When there are multiple parameters or you need validation, use `kori.BindPath` instead:

```go
type PostParams struct {
    UserID string `path:"user_id" validate:"required,uuid4"`
    PostID string `path:"post_id" validate:"required,uuid4"`
}

func getPost(w http.ResponseWriter, r *http.Request) error {
    var p PostParams
    if err := kori.BindPath(r, &p); err != nil {
        return err
    }
    // p.UserID, p.PostID
    return kori.JSON(w, http.StatusOK, post)
}
```

## Route groups

`kori.Group` returns a router with a shared prefix. Middleware passed to `Group` applies to every route in the group.

```go
// Prefix only
api := kori.Group(mux, "/api/v1")
kori.GET(api, "/users", listUsers)
kori.POST(api, "/users", createUser)

// Prefix + middleware
admin := kori.Group(mux, "/admin", authMiddleware, auditMiddleware)
kori.GET(admin, "/stats", statsHandler)
kori.DELETE(admin, "/users/{id}", deleteUser)
```

Groups nest:

```go
api := kori.Group(mux, "/api")
v2  := kori.Group(api, "/v2")   // prefix: /api/v2
kori.GET(v2, "/users", listUsersV2)
```

## Per-route middleware

Use `kori.Use(...)` to attach middleware to a single route:

```go
kori.DELETE(mux, "/admin/users/{id}", deleteUser,
    kori.Use(authMiddleware, auditMiddleware),
)
```

Multiple options compose naturally:

```go
kori.POST(mux, "/payments", createPayment,
    kori.Use(authMiddleware),
    kori.Use(idempotencyMiddleware),
)
```

## Mixing with plain handlers

Standard handlers and Kori handlers coexist on the same router:

```go
mux := http.NewServeMux()

// plain net/http — no error return
mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
    w.Write([]byte("ok"))
})

// Kori handlers
kori.GET(mux, "/users", listUsers)
kori.POST(mux, "/users", createUser)
```

:::caution
On `http.ServeMux`, `/` matches every path that no other route does. Use `kori.GET(mux, "/{$}", home)` for the home page alone. See [Patterns](/core-concepts/routing#patterns).
:::
