---
title: kori package
description: Every exported function, type and variable in github.com/douglasmai4/kori.
tableOfContents:
  maxHeadingLevel: 3
---

```go
import "github.com/douglasmai4/kori"
```

Requires Go 1.26+ and has no dependencies.

## Routing

### Method functions

```go
func GET(r Router, pattern string, h Handler, opts ...Option)
func POST(r Router, pattern string, h Handler, opts ...Option)
func PUT(r Router, pattern string, h Handler, opts ...Option)
func PATCH(r Router, pattern string, h Handler, opts ...Option)
func DELETE(r Router, pattern string, h Handler, opts ...Option)
func HEAD(r Router, pattern string, h Handler, opts ...Option)
func OPTIONS(r Router, pattern string, h Handler, opts ...Option)
```

Register `h` on `r` for the given HTTP method. `r` can be an `*http.ServeMux`, a group, or any other [`Router`](#router). The pattern follows the rules of that router. Errors returned by `h` are passed to [`HandleError`](#handleerror).

```go
kori.GET(mux, "/users", listUsers)
kori.GET(mux, "/users/{id}", getUser, kori.Use(adminOnly))
```

### Group

```go
func Group(r Router, prefix string, middlewares ...Middleware) *RouteGroup
```

Returns a router that adds `prefix` and the given middlewares to every route registered on it. Groups nest, and options like OpenAPI see the complete path. Options and middlewares of `r` run first. The middlewares run only for the group's routes, not for unmatched paths under the prefix.

```go
users := kori.Group(mux, "/users", authMiddleware)
kori.GET(users, "/", listUsers) // GET /users
kori.GET(users, "/{id}", getUser)
```

### With

```go
func With(r Router, opts ...Option) *RouteGroup
```

Returns a router with the same prefix as `r` that applies `opts` to every route registered on it, before the route's own options. Options of `r` are inherited, and groups created from the result inherit them too.

```go
authed := kori.With(mux, kori.Use(authMiddleware))
kori.GET(authed, "/me", me)
```

### Router

```go
type Router interface {
    Handle(pattern string, h http.Handler)
}
```

Where routes are registered. `*http.ServeMux` and `*RouteGroup` implement it, and so does any router that accepts `"METHOD /path"` patterns and fills `http.Request.PathValue`, such as `chi.Router`.

### RouteGroup

```go
type RouteGroup struct {
    // unexported fields
}

func (g *RouteGroup) Handle(pattern string, h http.Handler)
```

Returned by `Group` and `With`. `Handle` registers a standard `http.Handler` with the prefix and options of the group. The pattern may start with a method, as in `http.ServeMux`:

```go
api.Handle("GET /files/{path...}", fileServer)
```

### MuxErrors

```go
func MuxErrors(mux *http.ServeMux, onError ErrorHandler) http.Handler
```

Serves `mux`, sending its own `404` and `405` responses to `onError`, or to the default error handler if it is `nil`. Responses written by your handlers are not affected.

```go
http.ListenAndServe(":8080", kori.MuxErrors(mux, nil))
```

### Use

```go
func Use(middlewares ...Middleware) Option
```

Attaches middlewares, in order, to a single route or, through `With`, to every route of a router.

```go
kori.GET(mux, "/admin", adminHandler, kori.Use(authMiddleware, auditMiddleware))
```

## Handlers and options

### Handler

```go
type Handler func(w http.ResponseWriter, r *http.Request) error
```

A standard handler signature that returns an `error`. Return `nil` after writing a response, or return an error and let the error handler write it.

### Middleware

```go
type Middleware = func(http.Handler) http.Handler
```

An alias for the standard middleware shape. Any `net/http` middleware works unchanged.

### Option

```go
type Option func(*RouteInfo)
```

Configures a route at registration time. `Use`, `OnError`, `MaxBodyBytes` and `openapi.Spec.Route` are options; you can write your own to build route loggers or registries.

### RouteInfo

```go
type RouteInfo struct {
    Method  string
    Pattern string
    // unexported fields
}
```

The route being registered, as seen by an `Option`. `Pattern` includes the group prefix.

```go
func (ri *RouteInfo) Set(key, val any)
func (ri *RouteInfo) Value(key any) any
```

Store and read values shared between options during registration, such as group defaults read by a route option. `Value` returns `nil` for unknown keys. Use an unexported key type, as with `context`.

## Binding

All binders decode into `dst` — a non-nil pointer to a struct — and then validate it with its [`validate` tags](/core-concepts/validation#rules). Decode errors, including numbers that overflow their field, return **400**; validation errors return **422** with `[]ValidationDetail` as details. Any other `dst` returns [`ErrInvalidBindTarget`](#errinvalidbindtarget).

Fields can be any scalar type, any type implementing `encoding.TextUnmarshaler` (`time.Time`, `netip.Addr`, UUID types) or a pointer to one of them. Fields of embedded structs are bound as well.

| Function | Source | Struct tag |
| --- | --- | --- |
| `BindJSON(r, dst)` | Request body (JSON) | `json` |
| `BindQuery(r, dst)` | URL query string | `query` |
| `BindPath(r, dst)` | Path params (`r.PathValue`) | `path` |
| `BindHeader(r, dst)` | Request headers | `header` |
| `BindForm(r, dst)` | `application/x-www-form-urlencoded` | `form` |
| `BindMultipart(r, dst)` | `multipart/form-data` values and files | `form` |
| `Bind(r, dst)` | Path, then query, then headers | `path`, `query`, `header` |

### BindJSON

```go
func BindJSON(r *http.Request, dst any) error
```

Decodes the body as JSON. An empty body skips decoding and only validates. Bodies over the limit (4 MB by default) return **413** `request body too large`; malformed JSON returns **400** `invalid JSON body`.

### BindQuery

```go
func BindQuery(r *http.Request, dst any) error
```

Slice fields collect repeated keys: `?tag=a&tag=b` fills `[]string{"a", "b"}`.

### BindPath

```go
func BindPath(r *http.Request, dst any) error
```

Reads values with `r.PathValue`, which the router fills.

### BindHeader

```go
func BindHeader(r *http.Request, dst any) error
```

Reads values with `r.Header.Get`, so names are case-insensitive.

### BindForm

```go
func BindForm(r *http.Request, dst any) error
```

Parses and decodes `r.PostForm`. Returns **400** `cannot parse form body` when parsing fails and **413** when the body exceeds `MaxBodyBytes`.

### BindMultipart

```go
func BindMultipart(r *http.Request, dst any) error
```

Decodes values and files. File fields must be `*multipart.FileHeader` or `[]*multipart.FileHeader`. Returns **400** `cannot parse multipart form` when parsing fails and **413** when the body exceeds `MaxBodyBytes`.

### Bind

```go
func Bind(r *http.Request, dst any) error
```

Runs path, query and header decoding into the same struct, then validates once. It does **not** read the body.

### Limits

```go
func MaxBodyBytes(n int64) Option       // JSON, forms and multipart, files included
func MaxMultipartMemory(n int64) Option // multipart bytes kept in memory
```

Options for a router, group or route. A body over `MaxBodyBytes` returns **413**. Without it, JSON bodies are limited to 4 MB, URL-encoded forms to 10 MB, and multipart bodies are not limited.

```go
func SetMaxBodyBytes(n int64)       // JSON only, default 4 MB
func SetMaxMultipartMemory(n int64) // default 32 MB
```

Defaults for the whole process. Call them during startup.

### SetValidator

```go
func SetValidator(fn func(v any) error)
```

Replaces the built-in validator in every `Bind*` function. `fn` receives the bind destination, and its error is returned as is. A `nil` `fn` restores the built-in validator. See [Using another validator](/core-concepts/validation#using-another-validator).

### ValidationDetail

```go
type ValidationDetail struct {
    Field   string `json:"field"`
    Pointer string `json:"pointer,omitempty"`
    Tag     string `json:"tag"`
    Param   string `json:"param,omitempty"`
    Message string `json:"message"`
}
```

One failed rule. `Field` uses the struct tag name (`json`, `query`, `path`, `header` or `form`), not the Go field name, so it matches what the client sent. `Pointer` [locates it in a JSON body](/core-concepts/validation#locating-nested-fields), such as `/items/1/quantity`.

## Responses

```go
func JSON(w http.ResponseWriter, status int, v any) error
func RawJSON(w http.ResponseWriter, status int, data []byte) error
func Text(w http.ResponseWriter, status int, s string) error
func NoContent(w http.ResponseWriter) error
func Redirect(w http.ResponseWriter, r *http.Request, status int, url string) error
```

| Function | Writes |
| --- | --- |
| `JSON` | `v` encoded as JSON with `Content-Type: application/json` |
| `RawJSON` | Pre-encoded JSON bytes, unchanged |
| `Text` | A `text/plain` body |
| `NoContent` | `204 No Content` with no body |
| `Redirect` | A redirect to `url`; `status` is `301`, `302`, `303`, `307` or `308` |

`JSON` encodes `v` before writing anything, so a value that cannot be encoded becomes a `500` instead of a broken response. Each function returns its error, so `return kori.JSON(...)` is the idiomatic last line of a handler.

## Errors

### HTTPError

```go
type HTTPError struct {
    Status  int    `json:"-"`
    Message string `json:"message"`
    Details any    `json:"details,omitempty"`
}

func (e *HTTPError) Error() string
```

A structured error with a status code. Return it from a handler and the error handler writes `Status` with `{"message", "details"}` as the body.

### Constructors

```go
func NewError(status int, message string, details ...any) *HTTPError

func BadRequest(msg string, details ...any) *HTTPError          // 400
func Unauthorized(msg string, details ...any) *HTTPError        // 401
func Forbidden(msg string, details ...any) *HTTPError           // 403
func NotFound(msg string, details ...any) *HTTPError            // 404
func Conflict(msg string, details ...any) *HTTPError            // 409
func UnprocessableEntity(msg string, details ...any) *HTTPError // 422
func InternalServerError(msg string, details ...any) *HTTPError // 500
```

Only the first `details` value is used.

```go
return kori.Conflict("email already in use", map[string]string{"email": in.Email})
```

### ErrInvalidBindTarget

```go
var ErrInvalidBindTarget = errors.New("kori: bind target must be a non-nil pointer to a struct")
```

Returned by every `Bind*` function when `dst` is not a non-nil pointer to a struct. It signals a programming error, not a bad request, so it is not an `*HTTPError` and the default error handler answers **500**.

### ErrorHandler

```go
type ErrorHandler func(w http.ResponseWriter, r *http.Request, err error)
```

Writes the response for an error returned by a handler. The default writes `*HTTPError` values as JSON and turns any other error into `500 {"message":"internal server error"}`. See [Custom error responses](/guides/custom-errors).

### OnError

```go
func OnError(h ErrorHandler) Option
```

Sets the error handler of a router, group or route. The most specific one wins.

```go
api := kori.With(mux, kori.OnError(writeAPIError))
```

### SetErrorHandler

```go
func SetErrorHandler(h ErrorHandler)
```

Replaces the default error handler, used by every route without an `OnError`. It is safe for concurrent use.

### HandleError

```go
func HandleError(w http.ResponseWriter, r *http.Request, err error)
```

Writes `err` with the error handler of the current route, or with the default one. Use it in middlewares, not inside an error handler, which would call itself.

```go
kori.HandleError(w, r, kori.Unauthorized("missing token"))
```

## Server-Sent Events

### NewSSEWriter

```go
func NewSSEWriter(w http.ResponseWriter) (*SSEWriter, error)
```

Sets the SSE headers, flushes them, and returns a writer. Returns `ErrStreamingNotSupported` when neither `w` nor any writer it wraps (through `Unwrap`) can flush, and no other error. A `Cache-Control` that is already set is kept.

### SSEWriter methods

```go
func (s *SSEWriter) Send(event SSEEvent) error
func (s *SSEWriter) SendData(data string) error
func (s *SSEWriter) SendJSON(v any) error
func (s *SSEWriter) Ping() error
```

| Method | Sends |
| --- | --- |
| `Send` | A full event and flushes immediately |
| `SendData` | A data-only event, shorthand for `Send(SSEEvent{Data: data})` |
| `SendJSON` | `v` encoded as JSON in a data-only event |
| `Ping` | A comment line that keeps idle connections alive |

A write error usually means the client disconnected; treat it as the end of the stream.

### SSEEvent

```go
type SSEEvent struct {
    ID    string
    Event string
    Data  string
    Retry int
}
```

Empty fields are omitted. Multi-line `Data` is split into several `data:` lines. A line break in `ID` or `Event` makes `Send` return [`ErrInvalidSSEEvent`](#errinvalidsseevent).

### ErrStreamingNotSupported

```go
var ErrStreamingNotSupported = errors.New("kori: response writer does not support streaming (does not implement http.Flusher)")
```

### ErrInvalidSSEEvent

```go
var ErrInvalidSSEEvent = errors.New("kori: SSE event ID and name must not contain line breaks")
```

Returned by `Send` before writing anything.
