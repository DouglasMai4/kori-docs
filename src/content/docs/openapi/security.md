---
title: Security
---

Security in `kori/openapi` has two parts: **schemes**, which define *how* a client authenticates, and **requirements**, which declare *which* schemes an operation needs. You register schemes once on the spec, then apply requirements globally or per route.

Documenting security describes your API in the spec it doesn't enforce anything. The actual check still lives in [middleware](/core-concepts/middleware); the spec just tells clients and the UI what to send.

## Registering schemes

`AddSecurityScheme` registers a named scheme under `#/components/securitySchemes/`. The name is how you reference it in requirements later:

```go
spec := kopenapi.NewSpec(kopenapi.Config{Title: "My API", Version: "1.0.0"})

spec.AddSecurityScheme("bearer", kopenapi.BearerAuth("JWT"))
spec.AddSecurityScheme("apiKey", kopenapi.APIKeyAuth("X-Api-Key", kopenapi.InHeader))
```

### Scheme constructors

| Constructor | Sends | OpenAPI `type` |
| --- | --- | --- |
| `BearerAuth(format...)` | `Authorization: Bearer <token>` | `http` / `bearer` |
| `BasicAuth()` | `Authorization: Basic <base64>` | `http` / `basic` |
| `APIKeyAuth(name, in)` | A key in a header, query param, or cookie | `apiKey` |
| `OAuth2(flows)` | OAuth 2.0 flows | `oauth2` |
| `OpenIDConnect(discoveryURL)` | OpenID Connect discovery | `openIdConnect` |

`BearerAuth` takes an optional format hint (`"JWT"`) that surfaces in the UI. `APIKeyAuth` takes the key name and a location `kopenapi.InHeader`, `kopenapi.InQuery`, or `kopenapi.InCookie`.

## Requirements

A `SecurityRequirement` lists the schemes a request must satisfy. Build one with `Require` or `RequireScopes`:

```go
kopenapi.Require("bearer")               // bearer, no scopes
kopenapi.Require("bearer", "apiKey")     // both schemes at once (AND)
kopenapi.RequireScopes("oauth", "read")  // OAuth2 with required scopes
```

A single `Require` with several names means the client must send *all* of those schemes. To accept *any one* of them (OR), pass separate requirements:

```go
// bearer or API key
Security: []kopenapi.SecurityRequirement{
    kopenapi.Require("bearer"),
    kopenapi.Require("apiKey"),
}
```

## Global security

`SetGlobalSecurity` applies one or more requirements to every documented operation by default:

```go
spec.SetGlobalSecurity(kopenapi.Require("bearer"))
```

From here on, each operation inherits `bearer` unless it opts out or overrides so you declare the common case once instead of repeating it on every route.

## Per-route overrides

Two `RouteConfig` fields adjust security for a single operation:

- **`Security`** replaces the global requirement for that operation.
- **`NoSecurity`** marks the operation as public, emitting an empty `security: []` that overrides the global default.

```go
// Override: this endpoint uses the API key instead of the global bearer
kori.DELETE(api, "/projects/{id}", deleteProject,
    kori.Use(apiKeyAuth),
    spec.Route(kopenapi.RouteConfig{
        Summary:  "Delete project",
        Security: []kopenapi.SecurityRequirement{kopenapi.Require("apiKey")},
        // ...
    }),
)

// Public: no auth, even though the global default is bearer
kori.GET(api, "/projects", listProjects,
    spec.Route(kopenapi.RouteConfig{
        Summary:    "List projects",
        NoSecurity: true,
        // ...
    }),
)
```

`NoSecurity` and `Security` describe the operation in the spec; pair them with the matching middleware so the documentation and the enforcement agree.

## Group security

`spec.Security` returns a `kori.Option` that sets the requirement for every route on a router. Combined with [`kori.With`](/core-concepts/groups#default-options), the middleware that enforces auth and the documentation that describes it are declared together, once:

```go
authed := kori.With(api,
    kori.Use(bearerAuth),
    spec.Security(kopenapi.Require("bearer")),
    spec.Responses(map[int]any{401: kori.HTTPError{}}),
)

kori.GET(authed, "/projects/{id}", getProject(store), spec.Route(kopenapi.RouteConfig{
    Summary:   "Get project by ID",
    Params:    ProjectIDParams{},
    Responses: map[int]any{200: Project{}, 404: kori.HTTPError{}},
}))
```

This is the alternative to `SetGlobalSecurity` when only part of the API is protected: public routes stay on `api` and need no `NoSecurity`. `RouteConfig.Security` and `NoSecurity` still take precedence over the group.

## Full example

A Projects API with a global bearer default, one public endpoint, and a per-route API-key override:

```go
spec := kopenapi.NewSpec(kopenapi.Config{Title: "Projects API", Version: "1.0.0"})

spec.AddSecurityScheme("bearer", kopenapi.BearerAuth("JWT"))
spec.AddSecurityScheme("apiKey", kopenapi.APIKeyAuth("X-Api-Key", kopenapi.InHeader))
spec.SetGlobalSecurity(kopenapi.Require("bearer"))

api := kori.Group(mux, "/api")

// Public clears the global bearer requirement
kori.GET(api, "/projects", listProjects(store),
    spec.Route(kopenapi.RouteConfig{
        Summary:    "List projects",
        Tags:       []string{"projects"},
        Responses:  map[int]any{200: []*Project{}},
        NoSecurity: true,
    }),
)

// Inherits global bearer
kori.POST(api, "/projects", createProject(store),
    kori.Use(bearerAuth),
    spec.Route(kopenapi.RouteConfig{
        Summary:   "Create project",
        Tags:      []string{"projects"},
        Body:      CreateProjectBody{},
        Responses: map[int]any{201: Project{}, 422: kori.HTTPError{}},
    }),
)

// Overrides global bearer with the API key
kori.DELETE(api, "/projects/{id}", deleteProject(store),
    kori.Use(apiKeyAuth),
    spec.Route(kopenapi.RouteConfig{
        Summary:  "Delete project",
        Tags:     []string{"projects"},
        Params:   ProjectIDParams{},
        Security: []kopenapi.SecurityRequirement{kopenapi.Require("apiKey")},
        Responses: map[int]any{
            204: nil,
            401: kori.HTTPError{},
            404: kori.HTTPError{},
        },
    }),
)
```

The generated spec carries the two schemes under `components.securitySchemes`, a top-level `security` requiring `bearer`, and per-operation `security` for the public and API-key routes.
