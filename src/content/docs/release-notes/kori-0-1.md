---
title: Kori v0.1
description: 'The first release: handlers that return errors, request binding and response helpers for Chi.'
release:
  module: kori
  versions:
    - version: 0.1.0
      date: 2026-05-31
      summary: 'First release: handlers that return errors, binding and response helpers.'
---

## Handlers that return errors

A Kori handler is a standard Go handler that can also return an `error`. `http.ResponseWriter` and `*http.Request` stay in your hands, and the routes live on a normal Chi router:

```go
type CreateUserInput struct {
    Name  string `json:"name"  validate:"required,min=2"`
    Email string `json:"email" validate:"required,email"`
}

func createUser(w http.ResponseWriter, r *http.Request) error {
    var in CreateUserInput
    if err := kori.BindJSON(r, &in); err != nil {
        return err // 400 or 422
    }

    user, err := db.Create(in.Name, in.Email)
    if err != nil {
        return kori.Conflict("email already in use")
    }
    return kori.JSON(w, http.StatusCreated, user)
}
```

## What is included

- **Routing:** `kori.GET`, `kori.POST` and the other methods, `kori.Group` for prefixes and `kori.Use` for middleware on one route.
- **Binding:** `BindJSON`, `BindQuery`, `BindPath`, `BindHeader` and `Bind`, all with validation. Validation errors return `422` with details per field.
- **Responses:** `JSON`, `RawJSON`, `Text`, `NoContent` and `Redirect`.
- **Errors:** constructors such as `kori.NotFound`, and `kori.SetErrorHandler` to change how errors are written. Unexpected errors become a `500` without exposing internal details.

## Installing

```bash
go get github.com/douglasmai4/kori@v0.1.0
```

To start a new project, use the latest version and follow the [installation](/getting-started/installation) page.
