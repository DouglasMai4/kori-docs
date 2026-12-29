---
title: OpenAPI v0.8
description: Document errors as application/problem+json, and any other content type.
release:
  module: openapi
  versions:
    - version: 0.8.0
      date: 2026-12-29
      summary: Content types other than application/json in responses.
---

## Content types of responses

Every response used to be documented as `application/json`. Wrap a body or an envelope in `ContentType` to document what the API really sends:

```go
spec.SetErrorEnvelope(kopenapi.ContentType("application/problem+json", Problem{}))
```

It works in every place that takes a response, also for text and files. More in [other content types](/openapi/envelopes#other-content-types).

## Content types in openapitest

[`openapitest`](/openapi/testing) now compares the content type of a response with the documented one. Before, it accepted any JSON type, such as `application/problem+json` in a response documented as `application/json`.

## Upgrading

```bash
go get github.com/douglasmai4/kori/openapi@v0.8.0
```

Specs stay the same until you use `ContentType`. If a test starts to fail because of the content type, the spec was wrong: wrap that response, or the envelope, in `ContentType`.
