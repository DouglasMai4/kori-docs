---
title: Response Envelopes
description: Wrap every documented response in a common shape, declared once with a generic template.
---

Many APIs wrap every body in the same envelope, so clients can read success and errors the same way on any endpoint:

```json
{ "success": true, "data": { "id": 1, "title": "Ship it" } }
{ "success": false, "error": { "message": "todo not found" } }
```

In Go, that envelope is a generic type. Without help, every route repeats it twice: once in the handler and once in `Responses`. Kori splits the job: a small helper writes the envelope at runtime, and the spec applies it to the documentation.

## The envelope types

```go
type SuccessResponse[T any] struct {
    Success bool `json:"success"`
    Data    T    `json:"data"`
}

type ErrorResponse struct {
    Success bool `json:"success"`
    Error   struct {
        Message string `json:"message"`
        Details any    `json:"details,omitempty"`
    } `json:"error"`
}
```

## Writing them at runtime

Kori does not wrap responses for you; it stays a plain call to `kori.JSON`. A generic helper covers success, and a custom [error handler](/guides/custom-errors) covers every error a handler returns:

```go
func OK[T any](w http.ResponseWriter, status int, v T) error {
    return kori.JSON(w, status, SuccessResponse[T]{Success: true, Data: v})
}

kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    var he *kori.HTTPError
    if !errors.As(err, &he) {
        he = kori.InternalServerError("internal server error")
    }

    var body ErrorResponse
    body.Error.Message, body.Error.Details = he.Message, he.Details
    _ = kori.JSON(w, he.Status, body)
})
```

Handlers stay focused on the payload:

```go
func getTodo(w http.ResponseWriter, r *http.Request) error {
    todo, ok := store.Get(id)
    if !ok {
        return kori.NotFound("todo not found") // written as ErrorResponse
    }
    return OK(w, http.StatusOK, todo)       // written as SuccessResponse[Todo]
}
```

## Documenting them

Go cannot build `SuccessResponse[Todo]` from a type it only learns at runtime, so the spec takes a **template**: your envelope instantiated with the `kopenapi.Data` placeholder. Wherever the template holds `Data`, the spec puts the route's response type:

```go
spec.SetSuccessEnvelope(SuccessResponse[kopenapi.Data]{})
spec.SetErrorEnvelope(ErrorResponse{})
```

Routes keep declaring only the payload:

```go
kori.GET(mux, "/todos/{id}", getTodo, spec.Route(kopenapi.RouteConfig{
    Params: TodoIDParams{},
    Responses: map[int]any{
        200: Todo{}, // documented as SuccessResponse_Todo
        404: nil,    // documented as ErrorResponse
    },
}))
```

| Declared response | Documented body |
| --- | --- |
| 2xx with a type | The success envelope around that type |
| 4xx / 5xx with `nil` | The error envelope |
| 4xx / 5xx with a type | That type, unwrapped |
| Any status with `nil` and no envelope that applies | No body |

The wrapped schema is named after the envelope and the payload, matching the name the generic instantiation would get: `Todo` becomes `SuccessResponse_Todo` and `[]Todo` becomes `SuccessResponse_ListTodo`. Declaring `SuccessResponse[Todo]{}` explicitly somewhere else resolves to the same component, not a duplicate.

The placeholder can sit behind a pointer or inside a slice. A paginated envelope works the same way:

```go
type Page[T any] struct {
    Success bool `json:"success"`
    Items   []T  `json:"items"`
    Total   int  `json:"total"`
}

spec.SetSuccessEnvelope(Page[kopenapi.Data]{})
```

## Opting out

Wrap a body in `kopenapi.Raw` for responses that do not use the envelope, such as a health check:

```go
Responses: map[int]any{200: kopenapi.Raw(HealthStatus{})}
```

`kopenapi.Raw(nil)` documents a response without a body, such as a `404` that skips your error handler. A plain `nil` would get the error envelope.

## Other content types

Bodies are documented as `application/json`. Wrap them in `kopenapi.ContentType` when the API sends something else, such as errors in `application/problem+json`:

```go
spec.SetErrorEnvelope(kopenapi.ContentType("application/problem+json", Problem{}))
```

It also works in shared responses and in a single route, where it takes precedence over the type of the envelope:

```go
Responses: map[int]any{
    200: kopenapi.ContentType("text/csv", ""),
    206: kopenapi.ContentType("application/pdf", nil), // no schema
    409: kopenapi.ContentType("application/problem+json", ConflictProblem{}),
}
```

Envelopes apply only to JSON types, including the ones that end in `+json`. An explicit body in a route does not take the type of the error envelope, so wrap it too, like the `409` above.

## With group defaults

The error envelope pairs well with [shared responses](/openapi/routes#shared-responses). A `nil` body is enough, since the envelope fills it in:

```go
spec.SetErrorEnvelope(ErrorResponse{})
spec.SetDefaultResponses(map[int]any{500: nil})

authed := kori.With(api,
    kori.Use(authMiddleware),
    spec.Security(kopenapi.Require("bearer")),
    spec.Responses(map[int]any{401: nil}),
)
```

Every documented route now shows its `500`, every route on `authed` its `401`, both with the `ErrorResponse` body your error handler actually writes.
