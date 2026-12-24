---
title: OpenAPI v0.3
description: Document how clients authenticate, for the whole API or route by route.
release:
  module: openapi
  versions:
    - version: 0.3.0
      date: 2026-06-02
      summary: Security schemes for bearer tokens, API keys, OAuth2 and more.
    - version: 0.3.1
      date: 2026-06-09
      summary: Generic response types get valid schema names.
---

## Security schemes

Register how clients authenticate, then say where it applies. The API reference page shows it on each route:

```go
spec.AddSecurityScheme("bearer", kopenapi.BearerAuth("JWT"))
spec.SetGlobalSecurity(kopenapi.Require("bearer"))

kori.POST(r, "/login", login, spec.Route(kopenapi.RouteConfig{
    Summary:    "Log in",
    NoSecurity: true, // public route
}))
```

There are constructors for `BearerAuth`, `BasicAuth`, `APIKeyAuth`, `OAuth2` and `OpenIDConnect`. Set `Security` on a route to replace the global requirement. This only documents the API; the check itself is still the job of your middleware. See [Security](/openapi/security).

## v0.3.1

A generic response such as `SuccessResponse[HomeResponse]` had brackets in its schema name, which OpenAPI does not allow. Scalar and Swagger UI showed the body as `null`. The name is now `SuccessResponse_HomeResponse`.

## Upgrading

```bash
go get github.com/douglasmai4/kori/openapi@v0.3.1
```

If you generate clients from the spec, generate them again: schema names for generic types changed in v0.3.1.
