---
title: Kori v0.2
description: The OpenAPI module arrives, and options see the full path of grouped routes.
release:
  module: kori
  versions:
    - version: 0.2.0
      date: 2026-06-01
      summary: Released together with the new kori/openapi module.
    - version: 0.2.1
      date: 2026-06-02
      summary: Options receive the full path of routes inside groups.
---

## OpenAPI support

This version marks the launch of `kori/openapi`, a separate module that generates an OpenAPI 3.1 spec from the structs you already use for binding. The core package did not change. See [OpenAPI v0.2](/release-notes/openapi-0-2) for what the module does.

## v0.2.1

An option on a grouped route used to receive only the last part of the path. `RouteInfo.Pattern` now includes the prefix of every parent group:

```go
api := kori.Group(r, "/api/v1")
admin := kori.Group(api, "/admin")

kori.GET(admin, "/users", listUsers, logRoute)
// v0.2.0: ri.Pattern == "/users"
// v0.2.1: ri.Pattern == "/api/v1/admin/users"
```

To carry the prefix, `kori.Group` now returns `*kori.Router` instead of `chi.Router`. It embeds `chi.Router`, so Chi methods keep working on it.

## Upgrading

```bash
go get github.com/douglasmai4/kori@v0.2.1
```

If you use `kori/openapi` with groups, upgrade both modules. Without this fix, the spec lists paths without their prefix.
