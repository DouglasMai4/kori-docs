---
title: Compatibility
description: What stays the same during Kori v1, what can still change, and which versions get fixes.
---

Code that builds and works with one Kori v1 version keeps building and working with every later v1 version. This is the same idea as the [Go 1 compatibility promise](https://go.dev/doc/go1compat).

An incompatible change needs a v2, which has a different import path (`github.com/douglasmai4/kori/v2`). You never get it from a `go get -u`.

| Module | Version | Incompatible changes |
| --- | --- | --- |
| `kori` | v1 | Only in v2 |
| `kori/openapi` | v0 | Only in a new minor version, such as v0.8.0, and listed in its [release notes](/release-notes) |

## What the v1 promise covers

- **The Go API.** Every exported name in `github.com/douglasmai4/kori`, with its signature. `Router` never gets another method, so any router that works today keeps working.
- **Struct tags.** The binding tags, the [validation rules](/core-concepts/validation#rules) and what each one accepts.
- **Error responses.** The status codes that Kori chooses and the JSON fields of `HTTPError` and `ValidationDetail`, which your API clients may depend on.
- **Defaults.** The [body limits](/getting-started/request-binding#body-limits) and what the default error handler does.

New features arrive in minor versions, such as v1.1.0. Patch versions, such as v1.0.1, only have fixes.

If something needs to be replaced, it is marked `Deprecated` in the Go documentation, with what to use instead, and keeps working until v2.

## What can still change

- **Bugs.** Behavior that contradicts the documentation can be fixed in any version. The release notes describe fixes that can affect working code.
- **Security.** A security fix may have to break compatibility. This is the only reason to break something that is documented.
- **Message text.** The `message` of the errors that Kori creates can be reworded. In code, use the status, `field`, `tag` and `param`.
- **New fields and methods.** Structs can get new fields and types can get new methods. Write struct literals with field names, as in `kori.SSEEvent{Data: "hi"}`.
- **Code outside the public API.** This includes `internal` packages and the repository's examples.

Routing rules, such as which pattern wins, belong to the router you use: `http.ServeMux` or Chi.

## The OpenAPI module

`kori/openapi` is a separate module, still on v0 because the spec it generates is still being refined. It will move to v1 once that settles.

- **Minor versions** can change its Go API and the generated spec. The release notes say what to adjust.
- **Patch versions** do not break its Go API. They change the spec only to correct something documented wrong.

A change in the spec can affect generated clients even if your code is the same. Compare the new spec with the previous one before you publish it. A new version of [`openapitest`](/openapi/testing) can also find mismatches that it did not see before, and fail a test that used to pass.

To get only patches of every dependency, `kori/openapi` included:

```bash
go get -u=patch ./...
```

You can update `kori` within v1 without updating `kori/openapi`: versions from v0.7.0 on work with every later `kori` v1. A new `kori/openapi` may need a newer `kori`, which `go get` updates for you.

## Go versions

Kori supports the two most recent major versions of Go, the same ones the [Go team supports](https://go.dev/doc/devel/release#policy). Today they are Go 1.26 and 1.27.

The minimum version goes up only in a minor version of Kori, never in a patch, and only to a version of Go that is still supported. It is not treated as an incompatible change.

## Which versions get fixes

Fixes go into a new version on top of the latest one. Older minor versions do not get their own patches: since v1 versions are compatible, updating is how you get the fix. Kori v0 no longer gets fixes, so see [Migrating to v1](/guides/migrating-to-v1).

If there is ever a v2, v1 will keep getting security fixes for at least six months after its release.

If an update within v1 breaks your code, [open an issue](https://github.com/douglasmai4/kori/issues). Unless it is one of the cases above, it is a bug in Kori.
