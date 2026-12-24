---
title: Kori v0.4
description: HTML forms and file uploads, bound and validated like any other input.
release:
  module: kori
  versions:
    - version: 0.4.0
      date: 2026-06-04
      summary: BindForm and BindMultipart read HTML forms and file uploads.
    - version: 0.4.1
      date: 2026-07-10
      summary: An empty path works as the index route of a group.
---

## Forms with `BindForm`

`kori.BindForm` decodes a URL-encoded form into a struct with `form` tags and validates it:

```go
type ContactInput struct {
    Name      string `form:"name"    validate:"required,min=2"`
    Email     string `form:"email"   validate:"required,email"`
    Subscribe bool   `form:"subscribe"`
}

func contact(w http.ResponseWriter, r *http.Request) error {
    var in ContactInput
    if err := kori.BindForm(r, &in); err != nil {
        return err
    }
    return kori.NoContent(w)
}
```

## File uploads with `BindMultipart`

`kori.BindMultipart` reads values and files from the same form. Use `*multipart.FileHeader` for one file and a slice for several:

```go
type GalleryInput struct {
    Title  string                  `form:"title"  validate:"required"`
    Cover  *multipart.FileHeader   `form:"cover"  validate:"required"`
    Photos []*multipart.FileHeader `form:"photos"`
}
```

Up to 32 MB of the form stays in memory while it is parsed. Change that with `kori.SetMaxMultipartMemory`. The [file uploads guide](/guides/file-uploads) has a complete handler.

## v0.4.1

- Registering a group's index route with `""` no longer panics. `""` and `"/"` now mean the same thing.
- That route's `RouteInfo.Pattern` no longer ends in a slash: `/api/users`, not `/api/users/`. Requests are still served on both.
- Two typos in binding error messages were fixed.

```go
users := kori.Group(r, "/users")
kori.GET(users, "", listUsers) // same as "/"
```

## Upgrading

```bash
go get github.com/douglasmai4/kori@v0.4.1
```

If you have an option that compares `RouteInfo.Pattern`, remove the trailing slash from group index routes.
