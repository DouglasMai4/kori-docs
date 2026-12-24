---
title: Kori v0.6
description: Declare options once and apply them to every route on a router.
release:
  module: kori
  versions:
    - version: 0.6.0
      date: 2026-12-08
      summary: kori.With applies the same options to every route on a router.
---

## Default options with `kori.With`

Options such as `kori.Use` had to be repeated on every route. `kori.With` attaches them to a router instead, without adding a prefix:

```go
// Before
kori.GET(r, "/me", me, kori.Use(auth))
kori.GET(r, "/users", listUsers, kori.Use(auth))

// After
authed := kori.With(r, kori.Use(auth))
kori.GET(authed, "/me", me)
kori.GET(authed, "/users", listUsers)
```

The original router is unchanged, so public and protected routes can sit side by side. Groups created from `authed` inherit its options, and options passed to a route run after the inherited ones, so they can override them. More in [default options](/core-concepts/groups#default-options).

## Options that share data

`RouteInfo.Set` and `RouteInfo.Value` let one option leave a value for the options that run after it. This matters if you write your own options: a default set on the router can be read by each route.

```go
type tagKey struct{}

func Tag(name string) kori.Option {
    return func(ri *kori.RouteInfo) { ri.Set(tagKey{}, name) }
}
```

[OpenAPI v0.6](/release-notes/openapi-0-6) uses it for responses and security shared by a group. See [sharing data between options](/core-concepts/options#sharing-data-between-options).

## Upgrading

```bash
go get github.com/douglasmai4/kori@v0.6.0
```

This version only adds to the API. Existing code keeps working as it is.
