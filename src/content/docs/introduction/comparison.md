---
title: Comparison
---

This page helps you understand where Kori fits relative to the tools you may already know.

## Feature comparison

| Feature                                           | net/http | Chi |           Kori           |
| ------------------------------------------------- | :------: | :-: | :----------------------: |
| Routing                                           |    ✓     |  ✓  |            ✓             |
| Middleware                                        |    ✓     |  ✓  |            ✓             |
| Per-route middleware                              |          |  ✓  |            ✓             |
| Error-returning handlers                          |          |     |            ✓             |
| Request binding (JSON, query, path, header, form) |          |     |            ✓             |
| Automatic input validation                        |          |     |            ✓             |
| Structured error responses                        |          |     |            ✓             |
| Response helpers                                  |          |     |            ✓             |
| OpenAPI 3.1 spec generation                       |          |     | ✓ _(via `kori/openapi`)_ |
| SSE support                                       |          |     |            ✓             |

Kori does not route requests itself: it registers your handlers on `http.ServeMux` or on [Chi](/guides/chi), and adds the layer above: groups, binding, validation, error handling, and response writing.

## Kori vs. full-stack frameworks

Many Go HTTP frameworks replace the `net/http` handler signature. Kori keeps it and adds a return value.

| Solution                                | Handler receives                       | Own `Context` type |
| --------------------------------------- | -------------------------------------- | :----------------: |
| [Gin](https://github.com/gin-gonic/gin) | `*gin.Context`                         |        Yes         |
| [Echo](https://echo.labstack.com)       | Echo's `Context`                       |        Yes         |
| [Fiber](https://gofiber.io)             | Fiber's `Ctx`                          |        Yes         |
| [Chi](https://github.com/go-chi/chi)    | `http.ResponseWriter`, `*http.Request` |         No         |
| **Kori**                                | `http.ResponseWriter`, `*http.Request` |       **No**       |

Gin, Echo, and Fiber provide their own `Context` types, their own handler signatures, and their own middleware ecosystems. Switching to them means rewriting handlers and migrating middleware.

Kori handlers are standard `net/http` handlers with one extra return value. Any middleware, test helper, or tooling that works with `http.Handler` continues to work unchanged.

## When to choose Kori

**Kori is a good fit if you:**

- Already use `net/http` or Chi and want to reduce handler boilerplate
- Want error-returning handlers without adopting a full framework
- Need request binding and validation without a custom context type
- Want OpenAPI spec generation that lives next to your routes
- Prefer to keep `net/http` compatibility across your stack

**Kori may not be the right choice if you:**

- Need features like built-in templating, session management, or WebSocket support (use other packages directly)
- Are starting from scratch and prefer an opinionated full-stack framework
- Work in a codebase where Gin, Echo, or Fiber is already the standard

## Adopt it one handler at a time

Kori handlers and plain `http.Handler`s share the same router, so you can convert one handler, keep the rest, and never migrate the whole application at once.
