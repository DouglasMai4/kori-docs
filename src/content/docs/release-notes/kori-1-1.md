---
title: Kori v1.1
description: Validation errors say where a nested field is in the request body.
release:
  module: kori
  versions:
    - version: 1.1.0
      date: 2026-12-29
      summary: Validation errors locate nested fields with a JSON Pointer.
---

## Nested fields in validation errors

An error inside a list or a nested struct used to report only the name of the field, so clients could not tell which item failed. `ValidationDetail` now has a `Pointer`, a JSON Pointer to the field in the request body:

```json
{ "field": "quantity", "pointer": "/items/1/quantity", "tag": "min", "param": "1", "message": "quantity must be at least 1" }
```

`field` stays the same. `BindJSON` sets the pointer, and other sources such as query and forms leave it out. More in [locating nested fields](/core-concepts/validation#locating-nested-fields).

## Upgrading

```bash
go get github.com/douglasmai4/kori@v1.1.0
```

Validation errors of JSON bodies get the new `pointer` field. Tests that compare the whole response body need to include it.
