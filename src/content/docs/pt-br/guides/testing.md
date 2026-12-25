---
title: Testando handlers
description: Teste handlers Kori com net/http/httptest, pelo router ou isoladamente.
---

Handlers Kori são funções comuns sobre `http.ResponseWriter` e `*http.Request`, então a biblioteca padrão basta.

## Pelo router

Testar pelo router exercita roteamento, path params, middleware e error handler juntos. É o teste que pega mais bugs:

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

## Falhas de validação

Decodifique `details` em `[]kori.ValidationDetail` para verificar campos individuais:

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

## Chamando um handler diretamente

Como o handler retorna o erro, você pode verificar o próprio erro sem passar pelo HTTP:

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
Chamado diretamente, o handler não passou pelo router, então `BindPath` e `r.PathValue` veem valores vazios, a menos que você os defina com `req.SetPathValue`. Middlewares e options de rota e de grupo, como `OnError`, também não rodam.
:::

## Testando SSE

`httptest.ResponseRecorder` implementa `http.Flusher`, então `NewSSEWriter` funciona em testes. Leia `rec.Body.String()` depois que o handler retornar e verifique as linhas `data:`.

## Testando a documentação

Se você documenta rotas com o `kori/openapi`, os mesmos testes podem conferir se cada handler corresponde ao seu `RouteConfig`. Veja [Conferindo nos Testes](/pt-br/openapi/testing).
