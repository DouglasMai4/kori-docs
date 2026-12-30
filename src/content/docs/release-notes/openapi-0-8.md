---
title: OpenAPI v0.8
description: Document errors as application/problem+json, and any other content type.
release:
  module: openapi
  versions:
    - version: 0.8.0
      date: 2026-12-29
      summary: Content types other than application/json in responses.
    - version: 0.8.1
      date: 2026-12-30
      summary: Examples of lists and maps match their schema.
---

## Content types of responses

Every response used to be documented as `application/json`. Wrap a body or an envelope in `ContentType` to document what the API really sends:

```go
spec.SetErrorEnvelope(kopenapi.ContentType("application/problem+json", Problem{}))
```

It works in every place that takes a response, also for text and files. More in [other content types](/openapi/envelopes#other-content-types).

## Content types in openapitest

[`openapitest`](/openapi/testing) now compares the content type of a response with the documented one. Before, it accepted any JSON type, such as `application/problem+json` in a response documented as `application/json`.

## v0.8.1

The `example` tag of a list was documented as plain text, so `example:"student"` on a `[]string` appeared as a string. It is now `["student"]`, and commas separate the values. Maps and lists of structs take JSON. More in [examples of lists and maps](/openapi/schemas#examples-of-lists-and-maps).

Numeric types with a `MarshalText` method, which are documented as strings, now keep their example as text.

## Upgrading

```bash
go get github.com/douglasmai4/kori/openapi@v0.8.1
```

Specs stay the same until you use `ContentType`. If a test starts to fail because of the content type, the spec was wrong: wrap that response, or the envelope, in `ContentType`.
