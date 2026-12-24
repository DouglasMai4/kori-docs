---
title: Kori v0.5
description: Choose the maximum size of a JSON body, and get the right status when it is exceeded.
release:
  module: kori
  versions:
    - version: 0.5.0
      date: 2026-07-13
      summary: The JSON body limit is configurable, and larger bodies return 413.
---

## A configurable body limit

`BindJSON` always stopped reading at 4 MB. That is still the default, and `kori.SetMaxBodyBytes` now changes it. The limit is global, so set it once at startup:

```go
func main() {
    kori.SetMaxBodyBytes(10 << 20) // 10 MB
    // ...
}
```

It mirrors `kori.SetMaxMultipartMemory`, which controls the memory used to parse multipart forms.

## `413` instead of a misleading `400`

A body over the limit used to be cut in the middle and then fail to parse, so the client was told its JSON was invalid. It now gets the real reason:

| Body over the limit | v0.4 | v0.5 |
| --- | --- | --- |
| Status | `400` | `413` |
| Message | "invalid JSON body" | "request body too large" |

## Upgrading

```bash
go get github.com/douglasmai4/kori@v0.5.0
```

If a client or a test expects `400` for bodies that are too large, change it to `413`.
