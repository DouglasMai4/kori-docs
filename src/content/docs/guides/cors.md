---
title: CORS
description: Let a browser app on another origin call your API, with rs/cors around the whole router.
---

When a page on `https://app.example.com` calls an API on another origin, the browser asks for permission first. Kori has no CORS helper, because standard middleware already does this well. This guide uses [`rs/cors`](https://github.com/rs/cors):

```bash
go get github.com/rs/cors
```

```go
package main

import (
    "net/http"

    "github.com/douglasmai4/kori"
    "github.com/rs/cors"
)

func main() {
    mux := http.NewServeMux()
    kori.POST(mux, "/users", createUser)

    c := cors.New(cors.Options{
        AllowedOrigins: []string{"https://app.example.com"},
        AllowedMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE"},
        AllowedHeaders: []string{"Authorization", "Content-Type"},
    })

    http.ListenAndServe(":8080", c.Handler(mux))
}
```

## Wrap the router, not a group

Before a request such as a JSON `POST`, the browser sends a *preflight*: an `OPTIONS` request to the same path. No route matches it, and [group middleware](/core-concepts/groups#shared-middleware) runs only on matched routes. Passed to `kori.Group`, the CORS middleware would never see the preflight and the browser would block the call.

Around the router, it sees every request:

```bash
curl -i -X OPTIONS http://localhost:8080/users \
  -H "Origin: https://app.example.com" \
  -H "Access-Control-Request-Method: POST"
# HTTP/1.1 204 No Content
# Access-Control-Allow-Origin: https://app.example.com
```

:::caution
CORS is not access control. It only tells browsers which pages may read a response. Other clients ignore it, so protect private routes with [authentication](/guides/authentication).
:::
