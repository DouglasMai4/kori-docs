---
title: openapi package
description: Every exported function and type in github.com/douglasmai4/kori/openapi.
tableOfContents:
  maxHeadingLevel: 3
---

```go
import "github.com/douglasmai4/kori/openapi"
```

Builds an OpenAPI 3.1 document from routes registered with Kori. The package is optional and lives in its own module.

## Spec

### NewSpec

```go
func NewSpec(cfg Config) *Spec
```

Creates the spec builder.

```go
spec := openapi.NewSpec(openapi.Config{
    Title:   "Todos API",
    Version: "1.0.0",
})
```

### Config

```go
type Config struct {
    Title       string
    Version     string
    Description string
    Servers     []Server
}

type Server struct {
    URL         string `json:"url"`
    Description string `json:"description,omitempty"`
}
```

### Spec.Route

```go
func (s *Spec) Route(cfg RouteConfig) kori.Option
```

Returns a `kori.Option` that adds the route to the document. Pass it as the last argument to any method function.

```go
kori.GET(mux, "/todos", listTodos, spec.Route(openapi.RouteConfig{
    Summary:   "List all todos",
    Params:    &ListParams{},
    Responses: map[int]any{200: &TodoList{}},
}))
```

### RouteConfig

```go
type RouteConfig struct {
    OperationID string
    Summary     string
    Description string
    Tags        []string
    Deprecated  bool
    Params      any
    Body        any
    Responses   map[int]any
    Security    []SecurityRequirement
    NoSecurity  bool
}
```

| Field | Purpose |
| --- | --- |
| `OperationID` | Explicit operation id. Generated from method and path when empty. |
| `Params` | Pointer to a struct with `path`, `query` and `header` tags. Each field becomes a parameter. |
| `Body` | Pointer to the request body type. Documented as JSON unless wrapped in [`Form` or `Multipart`](#form-and-multipart). |
| `Responses` | Status code → response type. `nil` documents a response with no body. |
| `Security` | Overrides the global security for this route. |
| `NoSecurity` | Marks the route as public even when global security is set. |

### Form and Multipart

```go
func Form(body any) any
func Multipart(body any) any
```

Mark a `Body` read with `kori.BindForm` or `kori.BindMultipart`, so it is documented as `application/x-www-form-urlencoded` or `multipart/form-data`. Only fields with a `form` tag count, and `*multipart.FileHeader` fields become binary content.

```go
kori.POST(mux, "/avatar", uploadAvatar, spec.Route(openapi.RouteConfig{
    Body: openapi.Multipart(&AvatarUpload{}),
}))
```

### Defaults and envelopes

```go
func (s *Spec) Responses(m map[int]any) kori.Option
func (s *Spec) Security(reqs ...SecurityRequirement) kori.Option
func (s *Spec) SetDefaultResponses(m map[int]any)

func (s *Spec) SetSuccessEnvelope(template any)
func (s *Spec) SetErrorEnvelope(body any)

type Data struct{}
func Raw(body any) any
func ContentType(mediaType string, body any) any
```

`Responses` and `Security` are options for [`kori.With`](/reference/kori#with): they set default responses and security for every documented route on a router. `SetDefaultResponses` applies to the whole spec. Precedence is spec < router < `RouteConfig`; `RouteConfig.Security` and `NoSecurity` override router security.

`SetSuccessEnvelope` wraps every 2xx body in a template that uses `Data` as the payload placeholder. `SetErrorEnvelope` documents 4xx/5xx responses declared with a `nil` body. `Raw` opts one response out of the envelopes, and `Raw(nil)` documents a response without a body. `ContentType` documents a body, or an envelope, in a [content type other than `application/json`](/openapi/envelopes#other-content-types).

```go
spec.SetSuccessEnvelope(SuccessResponse[openapi.Data]{})
spec.SetErrorEnvelope(ErrorResponse{})

authed := kori.With(mux,
    kori.Use(authMiddleware),
    spec.Security(openapi.Require("bearer")),
    spec.Responses(map[int]any{401: nil}),
)
```

See [Shared responses](/openapi/routes#shared-responses) and [Response Envelopes](/openapi/envelopes).

### Serving the document

```go
func (s *Spec) JSONHandler() http.HandlerFunc
func (s *Spec) YAMLHandler() http.HandlerFunc
func (s *Spec) ScalarHandler(specURL string, opts ...ScalarOptions) http.HandlerFunc
```

```go
mux.Handle("GET /openapi.json", spec.JSONHandler())
mux.Handle("GET /openapi.yaml", spec.YAMLHandler())
mux.Handle("GET /docs", spec.ScalarHandler("/openapi.json"))
```

`ScalarHandler` serves an HTML page that loads [Scalar](https://scalar.com) from jsDelivr and points it at `specURL`. It uses the kori theme by default; `CustomCSS` is applied after the theme.

### ScalarOptions

```go
type ScalarOptions struct {
    Theme              string // defaults to "kori"
    DarkMode           bool
    HideModels         bool
    HideDownloadButton bool
    DefaultOpenAllTags bool
    CustomCSS          string
}
```

## Schema tags

Struct types are converted by reflection and registered once under `#/components/schemas`.

| Tag | Effect |
| --- | --- |
| `json` | Property name; `json:"-"` omits the field |
| `path`, `query`, `header` | Parameter name and location inside `Params` |
| `form` | Property name inside `Form` and `Multipart` bodies |
| `validate` | Adds `required`, length, range, item count, `format` and `enum` constraints |
| `doc` | Sets `description` |
| `example` | Sets `example`, typed to the field |

See [Schema generation](/openapi/schemas) for the full `validate` mapping.

## Security

### Schemes

```go
func BearerAuth(bearerFormat ...string) SecurityScheme
func BasicAuth() SecurityScheme
func APIKeyAuth(name string, in APIKeyLocation) SecurityScheme
func OAuth2(flows OAuthFlows) SecurityScheme
func OpenIDConnect(discoveryURL string) SecurityScheme
```

```go
type APIKeyLocation string

const (
    InHeader APIKeyLocation = "header"
    InQuery  APIKeyLocation = "query"
    InCookie APIKeyLocation = "cookie"
)
```

### Registering and requiring

```go
func (s *Spec) AddSecurityScheme(name string, scheme SecurityScheme)
func (s *Spec) SetGlobalSecurity(reqs ...SecurityRequirement)

func Require(schemes ...string) SecurityRequirement
func RequireScopes(scheme string, scopes ...string) SecurityRequirement
```

```go
spec.AddSecurityScheme("bearer", openapi.BearerAuth("JWT"))
spec.AddSecurityScheme("apiKey", openapi.APIKeyAuth("X-API-Key", openapi.InHeader))
spec.SetGlobalSecurity(openapi.Require("bearer"))
```

Several requirements in one slice mean *any of* them; several schemes inside one `Require` mean *all of* them.

### OAuth types

```go
type OAuthFlows struct {
    Implicit          *OAuthFlow
    Password          *OAuthFlow
    ClientCredentials *OAuthFlow
    AuthorizationCode *OAuthFlow
}

type OAuthFlow struct {
    AuthorizationURL string
    TokenURL         string
    RefreshURL       string
    Scopes           map[string]string
}
```

## openapitest

```go
import "github.com/douglasmai4/kori/openapi/openapitest"

func Check(t testing.TB, doc *openapi.Spec, h http.Handler) http.Handler
```

Returns a handler that serves requests with `h` and fails `t` when a documented route reads or answers something its `RouteConfig` does not declare. See [Checking in Tests](/openapi/testing).

## Document types

These mirror the OpenAPI 3.1 objects and are exported for inspection and tooling. You rarely build them by hand.

| Type | OpenAPI object |
| --- | --- |
| `Operation` | Operation |
| `Parameter` | Parameter (`in`: path, query, header) |
| `RequestBody` | Request Body |
| `Response`, `Responses` | Response, Responses |
| `MediaType` | Media Type |
| `Schema` | Schema (3.1, `type` may be a list for nullable, and `anyOf` a reference or null) |
| `SecurityScheme` | Security Scheme |
| `SecurityRequirement` | Security Requirement |
