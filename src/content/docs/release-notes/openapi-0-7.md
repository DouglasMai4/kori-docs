---
title: OpenAPI v0.7
description: Forms and file uploads are documented correctly, types with the same name no longer collide, and the module works with Kori v1.
release:
  module: openapi
  versions:
    - version: 0.7.0
      date: 2026-12-25
      summary: Support for Kori v1, tests that check the documentation, form and file upload bodies.
---

## Forms and file uploads

Every body used to be documented as JSON. Wrap it in `Form` or `Multipart` to match `kori.BindForm` or `kori.BindMultipart`:

```go
kori.POST(mux, "/avatar", uploadAvatar, spec.Route(kopenapi.RouteConfig{
    Body: kopenapi.Multipart(AvatarUpload{}),
}))
```

File fields become binary content, so the API reference page can offer a file picker. More in [forms and file uploads](/openapi/routes#forms-and-file-uploads).

## Tests that check the documentation

The new `openapitest` package compares what a handler reads and answers with its `RouteConfig`, using the requests your tests already make:

```go
api := openapitest.Check(t, spec, mux)
api.ServeHTTP(rec, req) // fails the test if the handler and its documentation disagree
```

See [Checking in Tests](/openapi/testing) for what it compares and what it cannot see.

## More accurate schemas

- Types with the same name in different packages get separate schemas, such as `User` and `admin_User`. Before, the first one was used for both.
- Maps document the type of their values, and `int` is documented as `int64`.
- `[]byte` and types with `MarshalText` are documented as strings, as they are sent.
- The fields that a response always sends are [`required`](/openapi/schemas#in-responses), so generated clients do not see them as optional.
- A pointer to a struct is documented as [nullable](/openapi/schemas#required-and-nullable), and `null` is part of the `enum` of a nullable field.
- `min`, `max` and `unique` on a slice become `minItems`, `maxItems` and `uniqueItems`, and rules after `dive` apply to its items.
- `datetime` follows its layout: `2006-01-02` is documented as `date`.

## Fixes

- A route with `NoSecurity` is documented as public when there is global security.
- `Raw(nil)` documents a `4xx` or `5xx` without a body, instead of adding the [error envelope](/openapi/envelopes#opting-out).
- Chi regular expressions and `/*` no longer leak into the documented [paths](/openapi/routes#paths).

## Upgrading

```bash
go get github.com/douglasmai4/kori/openapi@v0.7.0
```

This version requires `kori` v1, so follow [Migrating to v1](/guides/migrating-to-v1) first. The generated spec changes even if your code does not: compare it with the previous one and regenerate the clients built from it.
