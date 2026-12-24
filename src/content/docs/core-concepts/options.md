---
title: Options
---

Options are Kori's extension mechanism. They run at route registration time and can read or modify route metadata before the handler is registered on the router.

## What are Options?

An `Option` is a function that receives a `*RouteInfo`:

```go
type Option func(*RouteInfo)
```

`RouteInfo` contains the resolved metadata for the route being registered:

```go
type RouteInfo struct {
    Method  string
    Pattern string
}
```

Every call to `kori.GET`, `kori.POST`, and similar functions accepts a variadic `...Option` as its last argument. Before registering the handler, Kori calls each option in order:

```go
kori.GET(mux, "/users", listUsers, optionA, optionB, optionC)
//                                   ↑ called with RouteInfo{Method: "GET", Pattern: "/users"}
```

## Why Options exist

Options decouple route registration from route metadata. The handler itself knows nothing about OpenAPI, authorization policies, or audit requirements. Those concerns are expressed as options at the call site.

This design avoids two common alternatives:

- **Struct-based configuration** — requires instantiating a config object per route and makes the API verbose.
- **Global registries** — require maintaining a separate list of routes parallel to the routing table.

With Options, the declaration of a route and all its associated metadata live in one place.

## Built-in options

| Option | Effect |
| --- | --- |
| `kori.Use(middlewares...)` | Attaches [middleware](/core-concepts/middleware) |
| `kori.OnError(handler)` | Sets the [error handler](/getting-started/error-handling#different-formats-per-router) |
| `kori.MaxBodyBytes(n)` | Limits the [request body](/getting-started/request-binding#body-limits) read by the `Bind*` functions |
| `kori.MaxMultipartMemory(n)` | Sets how much of a multipart body stays in memory |

They all work on a single route, or on every route of a router with `kori.With`:

```go
api := kori.With(mux, kori.OnError(writeAPIError), kori.MaxBodyBytes(1<<20))

kori.GET(api, "/admin/stats", statsHandler, kori.Use(authMiddleware))
kori.POST(api, "/avatar", uploadAvatar, kori.MaxBodyBytes(20<<20)) // overrides the 1 MB
```

## Extending Kori

Any package can define its own `kori.Option` by returning `func(*kori.RouteInfo)`. The function receives `Method` and `Pattern` and can perform arbitrary logic at registration time: populate external registries, validate naming conventions, generate documentation.

A custom option that logs every registered route:

```go
func LogRoute(logger *slog.Logger) kori.Option {
    return func(ri *kori.RouteInfo) {
        logger.Info("route registered", "method", ri.Method, "pattern", ri.Pattern)
    }
}

kori.GET(mux, "/users", listUsers, LogRoute(logger))
```

Because `Option` is a plain function type, options compose without any framework support:

```go
func Secure(mw ...kori.Middleware) kori.Option {
    return func(ri *kori.RouteInfo) {
        kori.Use(mw...)(ri)
        LogRoute(logger)(ri)
    }
}
```

## Beyond the core

`Option` is the seam Kori extends through. Anything that needs to know about a route at registration time can be an option, without the core knowing about it.

The [`openapi`](https://github.com/douglasmai4/kori/tree/main/openapi) module is built entirely this way. It exposes a `Route` option that captures each route's method and pattern to build an OpenAPI 3.1 specification. In essence:

```go
func (s *Spec) Route(cfg RouteConfig) kori.Option {
    return func(ri *kori.RouteInfo) {
        op := s.buildOperation(ri.Method, ri.Pattern, cfg)
        // store op in the spec's internal path table
    }
}
```

`ri.Method` and `ri.Pattern` are the fully-resolved values Kori computed before calling the option — including the accumulated group prefix — so an option always sees the correct, fully-qualified path.

Schema generation, parameter extraction, and security requirements all live outside Kori's core, using nothing but the public `Option` API. See the [`openapi` module](https://github.com/douglasmai4/kori/tree/main/openapi) for its own API and usage.

## Options compose

Multiple options on a single route are independent and all execute, in order:

```go
kori.POST(mux, "/users", createUser,
    kori.Use(authMiddleware),
    LogRoute(logger),
)
```

`kori.Use` attaches middleware to the route; `LogRoute` records it. Neither option is aware of the other.

## Options for a whole router

Pass options to `kori.With` and every route registered on the returned router receives them, before its own options. See [Groups](/core-concepts/groups#default-options).

```go
authed := kori.With(mux, kori.Use(authMiddleware), LogRoute(logger))

kori.GET(authed, "/me", me)           // both options apply
kori.GET(authed, "/users", listUsers) // both options apply
```

## Sharing data between options

Options that run earlier can leave data for options that run later. `RouteInfo.Set` stores a value under a key and `RouteInfo.Value` reads it back, `nil` when nothing was set. As with `context` keys, use an unexported type for the key so packages never collide:

```go
func (ri *RouteInfo) Set(key, val any)
func (ri *RouteInfo) Value(key any) any
```

This is how a group default reaches a route option. A tag set on the router is picked up by every route option that reads it:

```go
type tagKey struct{}

func Tag(name string) kori.Option {
    return func(ri *kori.RouteInfo) { ri.Set(tagKey{}, name) }
}

func LogRoute(logger *slog.Logger) kori.Option {
    return func(ri *kori.RouteInfo) {
        logger.Info("route registered", "pattern", ri.Pattern, "tag", ri.Value(tagKey{}))
    }
}

billing := kori.With(mux, Tag("billing"))
kori.GET(billing, "/invoices", listInvoices, LogRoute(logger)) // tag=billing
```

Values live only while the route is being registered; they are not visible to handlers at request time.
