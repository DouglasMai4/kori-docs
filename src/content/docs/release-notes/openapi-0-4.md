---
title: OpenAPI v0.4
description: Dates, URLs, IPs and UUIDs are documented the way they appear in JSON.
release:
  module: openapi
  versions:
    - version: 0.4.0
      date: 2026-06-09
      summary: Correct schemas for dates, URLs, IPs, UUIDs and raw JSON.
    - version: 0.4.1
      date: 2026-07-13
      summary: Group index routes are documented without a trailing slash.
    - version: 0.4.2
      date: 2026-07-19
      summary: Fields from unexported embedded structs appear in the spec.
    - version: 0.4.3
      date: 2026-07-22
      summary: Generic types with slices no longer produce invalid references.
    - version: 0.4.4
      date: 2026-10-21
      summary: Lists and single objects in generic types get separate schemas.
---

## Schemas that match the JSON

Some Go types are structs or byte slices in memory and plain strings in JSON. The spec now describes what the client actually receives:

| Go type | Schema |
| --- | --- |
| `time.Time` | `string`, `date-time` |
| `*time.Time` | `string` or `null`, `date-time` |
| `url.URL` | `string`, `uri` |
| `net.IP` | `string`, `ipv4` |
| `uuid.UUID` (`github.com/google/uuid`) | `string`, `uuid` |
| `json.RawMessage` | Any value |

See [types](/openapi/schemas#types) for the complete mapping.

## v0.4.1

The index route of a group is documented as `/api/users`, not `/api/users/`. This version requires `kori` v0.4.1 or later.

## v0.4.2

Exported fields that come from an unexported embedded struct now appear in parameters and schemas. They used to be missing from the spec:

```go
type pagination struct {
    Limit int `query:"limit"`
}

type ListParams struct {
    pagination // "limit" is now documented
}
```

## v0.4.3

A generic type with a slice argument, such as `Paginated[[]user.Response]`, could produce a reference with `/` in its name. Scalar then showed the response body as `null`. The name no longer includes the package path.

## v0.4.4

`Wrap[Item]` and `Wrap[[]Item]` shared one schema name, so a list could be documented as a single object. The names now keep the shape of the type:

| Type | v0.4.3 | v0.4.4 |
| --- | --- | --- |
| `Wrap[Item]` | `Wrap_Item` | `Wrap_Item` |
| `Wrap[[]Item]` | `Wrap_Item` | `Wrap_ListItem` |

Fixed-size arrays (`[3]int`) are also documented as arrays instead of strings.

## Upgrading

```bash
go get github.com/douglasmai4/kori/openapi@v0.4.4
```

If you generate clients from the spec, generate them again: schema names for generic types with slices changed in v0.4.4.
