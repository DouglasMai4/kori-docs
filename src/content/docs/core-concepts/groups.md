---
title: Groups
---

`kori.Group` returns a router with a shared URL prefix and optional middleware.

## Creating groups

```go
func Group(r Router, prefix string, middlewares ...Middleware) *RouteGroup
```

Pass a [router](/core-concepts/routing#the-router) and a prefix. The returned `*kori.RouteGroup` is a router too, so you can register routes and nest groups on it. It adds nothing to the mux by itself: each route is registered with its full path.

```go
api := kori.Group(mux, "/api")

kori.GET(api, "/users", listUsers)    // GET /api/users
kori.POST(api, "/users", createUser)  // POST /api/users
```

## Shared prefixes

Routes registered on a group inherit its prefix automatically:

```go
mux := http.NewServeMux()

api      := kori.Group(mux, "/api")
users    := kori.Group(api, "/users")
products := kori.Group(api, "/products")

kori.GET(users, "/", listUsers)          // GET /api/users
kori.GET(users, "/{id}", getUser)       // GET /api/users/{id}
kori.POST(users, "/", createUser)        // POST /api/users

kori.GET(products, "/", listProducts)    // GET /api/products
kori.GET(products, "/{id}", getProduct) // GET /api/products/{id}
```

The root of a group, `/`, is the prefix without a trailing slash: `/api/users/` is a different path and returns `404`.

## Shared middleware

Middleware passed to `Group` applies to every route in that group, and is inherited by any nested group:

```go
api := kori.Group(mux, "/api", authMiddleware, logMiddleware)

kori.GET(api, "/users", listUsers)   // authMiddleware + logMiddleware apply
kori.POST(api, "/users", createUser) // authMiddleware + logMiddleware apply
```

Middleware and options of the parent run before those of the nested group.

:::note
Group middleware runs only for the group's routes, not for unmatched paths under the prefix. Anything that must see every request, such as [CORS](/guides/cors) or access logs, belongs [around the router](/core-concepts/middleware#global-middleware).
:::

## Organizing APIs

Groups compose naturally with nesting. A common pattern is a public API alongside a protected admin section:

```go
mux := http.NewServeMux()

// Public routes
kori.GET(mux, "/health", healthCheck)

// Authenticated API
api := kori.Group(mux, "/api", authMiddleware)

kori.GET(api, "/todos", listTodos)
kori.POST(api, "/todos", createTodo)
kori.GET(api, "/todos/{id}", getTodo)
kori.PUT(api, "/todos/{id}", updateTodo)
kori.DELETE(api, "/todos/{id}", deleteTodo)

// Admin sub-group with additional middleware
admin := kori.Group(api, "/admin", adminOnlyMiddleware)

kori.GET(admin, "/stats", statsHandler)
kori.DELETE(admin, "/users/{id}", deleteUser)
```

This produces:

```
GET  /api/todos           → authMiddleware
POST /api/todos           → authMiddleware
GET  /api/todos/{id}      → authMiddleware
PUT  /api/todos/{id}      → authMiddleware
DELETE /api/todos/{id}    → authMiddleware
GET  /api/admin/stats     → authMiddleware + adminOnlyMiddleware
DELETE /api/admin/users/{id} → authMiddleware + adminOnlyMiddleware
```

## Default options

`kori.With` returns a router that applies [options](/core-concepts/options) to every route registered on it. It keeps the prefix of the router it wraps, so it adds behavior without adding a path segment:

```go
func With(r Router, opts ...Option) *RouteGroup
```

```go
api    := kori.Group(mux, "/api")
authed := kori.With(api, kori.Use(authMiddleware))

kori.GET(api, "/health", healthCheck)  // GET /api/health, public
kori.GET(authed, "/me", me)            // GET /api/me, authMiddleware applies
```

The group's options run first and the route's own options run after them, so a route can always override a default. Groups created inside `authed` inherit its options, and calling `With` again adds to them without changing the parent:

```go
admin := kori.With(authed, kori.Use(adminOnlyMiddleware))

kori.GET(admin, "/stats", statsHandler) // authMiddleware + adminOnlyMiddleware
kori.GET(authed, "/todos", listTodos)   // authMiddleware only
```

Because any option can be a default, `With` also carries route metadata. The [`openapi`](/openapi/routes#shared-responses) module uses it to document a 401 on every authenticated route, declared once next to the middleware that produces it.

## Per-route middleware

Middleware can also be attached to individual routes using `kori.Use`. See [Middleware](/core-concepts/middleware) for details.
