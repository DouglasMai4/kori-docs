---
title: OpenAPI v0.6
description: Declare shared responses, security and envelopes once instead of on every route.
release:
  module: openapi
  versions:
    - version: 0.6.0
      date: 2026-12-08
      summary: Default responses and security per group, and response envelopes.
---

## Defaults for a group or the whole spec

Responses such as `401` and `500` no longer need to be repeated in each `RouteConfig`. Declare them on the spec, or on a router with [`kori.With`](/release-notes/kori-0-6):

```go
spec.SetDefaultResponses(map[int]any{500: nil})

authed := kori.With(r,
    kori.Use(auth),
    spec.Security(kopenapi.Require("bearer")),
    spec.Responses(map[int]any{401: nil}),
)

kori.GET(authed, "/me", me, spec.Route(kopenapi.RouteConfig{
    Responses: map[int]any{200: User{}}, // 401 and 500 are added
}))
```

The most specific declaration wins: the route, then the group, then the spec. More in [shared responses](/openapi/routes#shared-responses).

## Response envelopes

If your API wraps every body in the same shape, describe that shape once. Routes keep declaring only their payload:

```go
type SuccessResponse[T any] struct {
    Success bool `json:"success"`
    Data    T    `json:"data"`
}

spec.SetSuccessEnvelope(SuccessResponse[kopenapi.Data]{})
spec.SetErrorEnvelope(ErrorResponse{})
```

With that, `200: Todo{}` is documented as `SuccessResponse_Todo`, and a `404: nil` gets the `ErrorResponse` body. Use `kopenapi.Raw` for a response that skips the envelope. This changes only the documentation; [Response Envelopes](/openapi/envelopes) shows how to write the same shape at runtime.

## Upgrading

```bash
go get github.com/douglasmai4/kori/openapi@v0.6.0
```

This version requires `kori` v0.6.0 or later, and `go get` updates it for you. Specs stay the same until you use the new functions.
