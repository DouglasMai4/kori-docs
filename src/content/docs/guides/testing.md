---
title: Testing handlers
description: Test Kori handlers with net/http/httptest — through the router or in isolation.
---

Kori handlers are plain functions over `http.ResponseWriter` and `*http.Request`, so the standard library is all you need.

## Through the router

Testing through the router exercises routing, path params, middleware and the error handler together. This is the test that catches the most bugs:

```go
func newRouter() http.Handler {
    mux := http.NewServeMux()
    kori.GET(mux, "/users/{id}", getUser)
    kori.POST(mux, "/users", createUser)
    return mux
}

func TestGetUser_NotFound(t *testing.T) {
    req := httptest.NewRequest(http.MethodGet, "/users/missing", nil)
    rec := httptest.NewRecorder()

    newRouter().ServeHTTP(rec, req)

    if rec.Code != http.StatusNotFound {
        t.Fatalf("status = %d, want 404", rec.Code)
    }

    var body kori.HTTPError
    json.NewDecoder(rec.Body).Decode(&body)
    if body.Message != "user not found" {
        t.Errorf("message = %q", body.Message)
    }
}
```

## Validation failures

Decode `details` into `[]kori.ValidationDetail` to assert on individual fields:

```go
func TestCreateUser_InvalidEmail(t *testing.T) {
    req := httptest.NewRequest(http.MethodPost, "/users",
        strings.NewReader(`{"name":"Ana","email":"nope"}`))
    rec := httptest.NewRecorder()

    newRouter().ServeHTTP(rec, req)

    if rec.Code != http.StatusUnprocessableEntity {
        t.Fatalf("status = %d, want 422", rec.Code)
    }

    var body struct {
        Message string                  `json:"message"`
        Details []kori.ValidationDetail `json:"details"`
    }
    json.NewDecoder(rec.Body).Decode(&body)

    if len(body.Details) != 1 || body.Details[0].Field != "email" {
        t.Errorf("details = %+v", body.Details)
    }
}
```

## Calling a handler directly

Because a handler returns its error, you can assert on the error itself without going through HTTP:

```go
func TestGetUser_ReturnsHTTPError(t *testing.T) {
    req := httptest.NewRequest(http.MethodGet, "/users/missing", nil)
    req.SetPathValue("id", "missing")
    rec := httptest.NewRecorder()

    err := getUser(rec, req)

    var he *kori.HTTPError
    if !errors.As(err, &he) || he.Status != http.StatusNotFound {
        t.Fatalf("err = %v, want 404 HTTPError", err)
    }
}
```

:::note
Called directly, a handler was not routed, so `BindPath` and `r.PathValue` see empty values unless you set them with `req.SetPathValue`. Route and group middleware and options, such as `OnError`, do not run either.
:::

## Testing SSE

`httptest.ResponseRecorder` implements `http.Flusher`, so `NewSSEWriter` works in tests. Read `rec.Body.String()` after the handler returns and assert on the `data:` lines.

## Testing the documentation

If you document routes with `kori/openapi`, the same tests can check that each handler matches its `RouteConfig`. See [Checking in Tests](/openapi/testing).
