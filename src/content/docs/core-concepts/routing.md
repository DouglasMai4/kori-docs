---
title: Routing
---

Kori adds no router of its own. It registers routes on the one you give it: the standard `http.ServeMux`, or another such as Chi.

## Registering routes

Every route registration follows the same signature:

```go
kori.METHOD(router, pattern, handler, ...options)
```

The router is always passed explicitly. Kori holds no global router state.

```go
mux := http.NewServeMux()

kori.GET(mux, "/users", listUsers)
kori.POST(mux, "/users", createUser)
```

## HTTP methods

Kori exports a function for each HTTP method:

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

Name parameters with `{param}` in the pattern. Read a single one with `r.PathValue`:

```go
func getUser(w http.ResponseWriter, r *http.Request) error {
    id := r.PathValue("id")
    // use id...
    return kori.JSON(w, http.StatusOK, user)
}
```

When there are multiple parameters or you need type conversion and validation, use `kori.BindPath`:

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
    // p.UserID, p.PostID are decoded and validated
    return kori.JSON(w, http.StatusOK, post)
}
```

## Nested routes

Patterns can be nested using `kori.Group`. See [Groups](/core-concepts/groups) for details.

```go
api := kori.Group(mux, "/api/v1")
kori.GET(api, "/users", listUsers)       // GET /api/v1/users
kori.GET(api, "/users/{id}", getUser)    // GET /api/v1/users/{id}
```

## Patterns

Kori passes patterns through unchanged, so they follow the rules of the router. These are the ones of [`http.ServeMux`](https://pkg.go.dev/net/http#hdr-Patterns-ServeMux) that surprise most people:

| Pattern | Matches |
| --- | --- |
| `/users/{id}` | One segment: `/users/42`, not `/users/42/posts` |
| `/files/{path...}` | The rest of the path: `/files/a/b.txt` |
| `/{$}` | Only `/` |
| `/` | Every path that no other route matches |
| `/users/` | `/users/` and everything under it |

- A `GET` route also answers `HEAD`.
- When two patterns match, the more specific one wins, whatever the order of registration. If neither is more specific, as in `/users/{id}` and `/{kind}/me`, registration panics.
- There are no regular expressions or partial segments such as `/{id}.json`. Validate the parameter with `BindPath` instead.

## Plain handlers

Anything registered directly on the mux works next to Kori routes:

```go
mux := http.NewServeMux()

mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
    w.Write([]byte("ok"))
})
mux.Handle("GET /static/", http.StripPrefix("/static/", http.FileServer(http.Dir("static"))))

kori.GET(mux, "/users", listUsers)
```

Groups have a `Handle` method too, which adds the group's prefix and options:

```go
api := kori.Group(mux, "/api", authMiddleware)
api.Handle("GET /export", exportHandler) // GET /api/export, authMiddleware applies
```

## The router

`kori.Router` is a one-method interface:

```go
type Router interface {
    Handle(pattern string, h http.Handler)
}
```

`*http.ServeMux` and the groups returned by `kori.Group` and `kori.With` implement it. So does any router that accepts `"METHOD /path"` patterns and fills `r.PathValue`, such as [Chi](/guides/chi).

Use it to split registration across packages without tying them to one router:

```go
func Routes(r kori.Router, h *UserHandler) {
    kori.GET(r, "/users", h.List)
    kori.POST(r, "/users", h.Create)
}
```
