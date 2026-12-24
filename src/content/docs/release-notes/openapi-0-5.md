---
title: OpenAPI v0.5
description: The API reference page gets its own Kori look, in light and dark mode.
release:
  module: openapi
  versions:
    - version: 0.5.0
      date: 2026-11-22
      summary: The Scalar page uses the new Kori theme by default.
---

## The Kori theme

`ScalarHandler` now serves a page styled like this site: the same blue palette in light and dark mode, Geist for text, Geist Mono for code, and examples always in dark code windows. There is nothing to configure:

```go
r.Get("/docs", spec.ScalarHandler("/openapi.json"))
```

## Your own adjustments

`CustomCSS` is now applied after the theme, so it can override any `--scalar-*` variable:

```go
r.Get("/docs", spec.ScalarHandler("/openapi.json", kopenapi.ScalarOptions{
    CustomCSS: ":root { --scalar-radius: 4px; }",
}))
```

All the options are in [Scalar UI](/openapi#scalar-ui).

## Upgrading

```bash
go get github.com/douglasmai4/kori/openapi@v0.5.0
```

The look of your docs page changes if you never set a `Theme`. To keep the previous one, ask for it by name:

```go
r.Get("/docs", spec.ScalarHandler("/openapi.json", kopenapi.ScalarOptions{
    Theme: "default",
}))
```
