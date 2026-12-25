---
title: Migrating to v1
description: What to change in a project on Kori v0.7, whether it stays on Chi or moves to net/http.
---

Kori v1 registers routes on `http.ServeMux` or on any router with a `Handle(pattern, handler)` method. Chi still works, but Kori no longer depends on it. Handlers, binding calls, responses and error constructors stay the same, so most of the work is in the code that sets up routes.

```bash
go get github.com/douglasmai4/kori@v1
```

Update `kori/openapi` in the same step, if you use it. Its older versions write `net/http` patterns such as `/{$}` to the spec as they are, and still bring Chi and go-playground/validator into your module graph.

## Staying on Chi

Keep `chi.NewRouter()` and every `kori.GET(r, ...)` call. Only code that used a Kori group as a Chi router changes:

| Before | After |
| --- | --- |
| `func routes(r *kori.Router)` | `func routes(r kori.Router)` |
| `func routes(r chi.Router)` called with a group | `func routes(r kori.Router)` |
| `api.Use(mw)` | `kori.Group(r, "/api", mw)` or `kori.With(api, kori.Use(mw))` |
| `api.Get("/x", h)` | `api.Handle("GET /x", http.HandlerFunc(h))` |
| `api.Route("/x", func(r chi.Router) {...})` | `x := kori.Group(api, "/x")` |

Then run `go get github.com/go-chi/chi/v5`, so that Chi is a direct dependency of your project. See [Using Chi](/guides/chi).

## Moving to net/http

| Chi | `net/http` |
| --- | --- |
| `chi.NewRouter()` | `http.NewServeMux()` |
| `chi.URLParam(r, "id")` | `r.PathValue("id")` |
| `r.Get("/x", h)` | `mux.HandleFunc("GET /x", h)` |
| `r.Use(a, b)` | `a(b(mux))` when starting the server |
| `/files/*` | `/files/{path...}` |
| `kori.GET(r, "/", home)` | `kori.GET(mux, "/{$}", home)` |

The two routers also match differently. Check these before you switch:

- **Regular expressions and partial segments**, such as `/{id:[0-9]+}` and `/{id}.json`, do not exist in `http.ServeMux`. Validate with `BindPath`, or stay on Chi.
- **A trailing slash** matches everything under it: `/users/` also answers `/users/42`.
- **`HEAD`** is answered by `GET` routes. Chi returns `405`.
- **Overlapping patterns** for the same method panic at startup when neither is more specific. `GET /x/logos/{id}` and `GET /x/{id}/members` work on Chi, but both match `/x/logos/members`, so `http.ServeMux` refuses the pair. Move one of them, for example to `GET /logos/{id}`, or stay on Chi.

## Groups and middleware

These apply to both routers:

- **Group middleware runs only on matched routes.** It used to run on `404` and `405` responses and on CORS preflight requests under the prefix. [Wrap the router](/guides/cors) for those.
- **The root of a group**, `/`, serves the prefix without a trailing slash. Chi also served `/users/`.
- **Order:** everything attached to a parent, including `kori.With` options, runs before the middleware of a nested group.
- **`kori.GetErrorHandler` is gone.** In middleware, replace `kori.GetErrorHandler()(w, r, err)` with `kori.HandleError(w, r, err)`, which respects `kori.OnError`. If you wrapped the default handler, write the response with [`kori.JSON(w, he.Status, he)`](/guides/custom-errors#logging-unexpected-errors).

## Validation

The built-in validator reads the same `validate` tags and returns the same `422` response as go-playground/validator, and its results are tested against it. List the rules your project uses and compare them with the [supported rules](/core-concepts/validation#rules):

```bash
grep -rhoE 'validate:"[^"]*"' --include='*.go' --exclude-dir=vendor . | sort | uniq -c | sort -rn
```

What changes:

- **Invalid tags** still panic, but on the first bind of the struct, even if the field is empty.
- **Messages** are readable for every rule. Rules such as `alpha` used to return the raw validator error.
- **`email`** rejects quoted local parts (`"a b"@example.com`) and domain labels that start or end with a hyphen.
- **`field`** in the error skips a `json:"-"` tag and uses the `path`, `query`, `header` or `form` name.
- **Not supported:** `required` rules that point to nested fields (`Inner.Field`) and `unique=Field`.

If you need a rule Kori does not have, keep go-playground/validator with [`kori.SetValidator`](/core-concepts/validation#using-another-validator).

## Binding, responses and SSE

- **Numbers that overflow their field** return `400`. Before, `?n=300` in an `int8` reached the handler as `44`.
- **`BindMultipart`** fills file fields of embedded structs, which it used to ignore.
- **`kori.JSON`** encodes the value before writing. If that fails, the client gets a `500` instead of a `200` with a broken body.
- **`SSEWriter.Send`** returns `kori.ErrInvalidSSEEvent` if `ID` or `Event` has a line break.
- **`NewSSEWriter`** no longer sends the `Connection` header, which HTTP/2 forbids. It keeps a `Cache-Control` you set before calling it, and its only error is `kori.ErrStreamingNotSupported`: if the client is already gone, the first `Send` or `Ping` returns the error.

## OpenAPI

Compare the spec before and after the upgrade, and regenerate clients built from it:

- **Forms** need `Body: openapi.Form(x)` or `Body: openapi.Multipart(x)`. Unwrapped bodies are documented as JSON.
- **`int`** is documented as `int64`, and maps document the type of their values.
- **`[]byte` and types with `MarshalText`** are documented as strings, as they are sent. Types with `MarshalJSON` and no exported fields accept any value.
- **Pointers to structs** are documented as nullable, with `anyOf`, and a nullable field with `oneof` includes `null` in its `enum`. Generated clients now see that these fields can be `null`.
- **Fields of a response** are `required` when they are always sent, that is, without `omitempty` or `omitzero`. Generated clients no longer see them as optional. A struct that is also used in a request [keeps following `validate`](/openapi/schemas#in-responses).
- **Types with the same name** in different packages get separate schemas, such as `User` and `admin_User`. Before, the first one was used for both.
- **`openapi.Raw(nil)`** documents a response without a body. Before, a `4xx` or `5xx` still got the error envelope.
- **`NoSecurity`** routes are documented as public when there is global security.
- **Chi regular expressions and `/*`** no longer appear in the paths.
