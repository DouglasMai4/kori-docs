---
title: Kori v0.7
description: Binding now reads dates, IPs, UUIDs and any other type that can parse itself from text.
release:
  module: kori
  versions:
    - version: 0.7.0
      date: 2026-12-12
      summary: Binding reads dates, IPs, UUIDs and embedded structs, and reports an invalid destination.
---

## Dates, IPs and UUIDs in binding

Every `Bind*` function that reads text values now accepts types that implement `encoding.TextUnmarshaler`. That covers `time.Time` (RFC 3339), `netip.Addr`, `net.IP`, the common UUID packages and your own types. Pointers work too, and so do slices in queries and forms.

```go
type ListEventsParams struct {
    From   time.Time    `query:"from"   validate:"required"`
    Until  *time.Time   `query:"until"`
    Source []netip.Addr `query:"source"`
}

func listEvents(w http.ResponseWriter, r *http.Request) error {
    var p ListEventsParams
    if err := kori.BindQuery(r, &p); err != nil {
        return err
    }
    return kori.JSON(w, http.StatusOK, p)
}
```

This also fixes a confusing bug. A `time.Time` query parameter used to be ignored, so `validate:"required"` failed even when the client sent it:

| `GET /events?from=...` | v0.6 | v0.7 |
| --- | --- | --- |
| `2026-12-01T00:00:00Z` | `422`, "from is required" | `200` |
| `yesterday` | `422`, "from is required" | `400`, "invalid query param: from" |

See [supported types](/getting-started/request-binding#supported-types) for the full list.

## Embedded structs

Fields of embedded structs are now filled, so shared parameters can live in one place. The OpenAPI module already documented them this way.

```go
type Pagination struct {
    Page  int `query:"page"  validate:"omitempty,min=1"`
    Limit int `query:"limit" validate:"omitempty,max=100"`
}

type ListUsersParams struct {
    Pagination
    Search string `query:"q"`
}
```

## A clear error for an invalid destination

Passing anything other than a non-nil pointer to a struct now returns `kori.ErrInvalidBindTarget`. Forgetting the `&` used to look like a client mistake, with a `400` or a `422`.

```go
kori.BindJSON(r, input)  // kori.ErrInvalidBindTarget
kori.BindJSON(r, &input) // correct
```

## Upgrading

```bash
go get github.com/douglasmai4/kori@v0.7.0
```

- A `Bind*` call with an invalid destination now ends in a `500` with the default error handler, because the bug is in the server code.
- Date, IP and UUID fields that were ignored are now read, so a malformed value returns `400`.
- Tagged fields in embedded structs are now filled from the request.
