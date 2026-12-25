---
title: Installation
---

## Requirements

- Go 1.26 or later. See [which Go versions are supported](/introduction/compatibility#go-versions).

## Install

Kori has no other dependencies:

```bash
go get github.com/douglasmai4/kori
```

## Create a project

```bash
mkdir my-api && cd my-api
go mod init my-api
go get github.com/douglasmai4/kori
```

Create `main.go`:

```go
package main

import (
    "net/http"

    "github.com/douglasmai4/kori"
)

func main() {
    mux := http.NewServeMux()

    kori.GET(mux, "/health", func(w http.ResponseWriter, r *http.Request) error {
        return kori.Text(w, http.StatusOK, "ok")
    })

    http.ListenAndServe(":8080", mux)
}
```

Run it:

```bash
go run .
```

```bash
curl http://localhost:8080/health
# ok
```

Already on a Chi router? Keep it and see [Using Chi](/guides/chi). Coming from Kori v0? See [Migrating to v1](/guides/migrating-to-v1).
