---
title: Tratamento de Erros
---

A diferença mais visível entre um handler Kori e um handler `net/http` puro é o tipo de retorno.

```go
// net/http puro
func handler(w http.ResponseWriter, r *http.Request) { ... }

// Kori
func handler(w http.ResponseWriter, r *http.Request) error { ... }
```

## Retornando erros

Retorne qualquer `error` de um handler. O Kori o intercepta e escreve a resposta.

```go
func getUser(w http.ResponseWriter, r *http.Request) error {
    user, err := db.Find(r.PathValue("id"))
    if err != nil {
        return kori.NotFound("user not found")
    }
    return kori.JSON(w, http.StatusOK, user)
}
```

As regras são:

| Valor retornado | Comportamento |
|---|---|
| `nil` | Nada — você já escreveu a resposta |
| `*kori.HTTPError` | Resposta JSON com o status code do erro |
| Qualquer outro `error` | `500 Internal Server Error` |

## Erros HTTP

O Kori fornece construtores para os status codes mais comuns:

```go
return kori.BadRequest("invalid input")           // 400
return kori.Unauthorized("missing token")         // 401
return kori.Forbidden("insufficient permissions") // 403
return kori.NotFound("user not found")            // 404
return kori.Conflict("email already in use")      // 409
return kori.UnprocessableEntity("invalid data")   // 422
return kori.InternalServerError("unexpected err") // 500
```

Todos aceitam um segundo argumento opcional para detalhes estruturados:

```go
return kori.NotFound("user not found", map[string]string{
    "id": r.PathValue("id"),
})

return kori.NewError(http.StatusTooManyRequests, "rate limit exceeded", map[string]int{
    "retry_after": 60,
})
```

## Respostas de erro automáticas

Quando um handler retorna um `*kori.HTTPError`, o handler de erro padrão escreve:

```json
{
  "message": "user not found"
}
```

Com detalhes:

```json
{
  "message": "rate limit exceeded",
  "details": { "retry_after": 60 }
}
```

Erros desconhecidos (qualquer coisa que não seja `*kori.HTTPError`) produzem:

```json
{
  "message": "internal server error"
}
```

## Handler de erro customizado

Substitua o handler padrão com `kori.SetErrorHandler`. Chame uma vez na inicialização, antes de qualquer requisição ser tratada.

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    var he *kori.HTTPError
    if !errors.As(err, &he) {
        slog.Error("unhandled error", "err", err, "path", r.URL.Path)
        he = kori.InternalServerError("internal server error")
    }

    w.Header().Set("Content-Type", "application/json; charset=utf-8")
    w.WriteHeader(he.Status)
    json.NewEncoder(w).Encode(he)
})
```

Um caso de uso comum é o RFC 7807 Problem Details:

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    var he *kori.HTTPError
    if !errors.As(err, &he) {
        he = kori.InternalServerError("internal server error")
    }

    w.Header().Set("Content-Type", "application/problem+json")
    w.WriteHeader(he.Status)
    json.NewEncoder(w).Encode(map[string]any{
        "type":   "https://api.example.com/errors",
        "status": he.Status,
        "detail": he.Message,
    })
})
```

## Formatos diferentes por router

`SetErrorHandler` é o padrão do processo inteiro. `kori.OnError` define o handler de erro de um router, grupo ou rota, para que uma API e um site possam dividir o mesmo binário:

```go
api := kori.With(mux, kori.OnError(writeAPIError))
web := kori.With(mux, kori.OnError(renderErrorPage))

kori.GET(api, "/api/users/{id}", getUser)
kori.GET(web, "/users/{id}", userPage)
```

O mais específico vence: a rota, depois o grupo, depois o padrão. Em um middleware, informe erros com `kori.HandleError(w, r, err)`, que usa o handler da rota atual.

## Rotas não encontradas

Requisições que não correspondem a nenhuma rota nunca chegam a um handler Kori, então o `http.ServeMux` responde `404` e `405` em texto puro. Envolva o mux com `kori.MuxErrors` para escrevê-los no mesmo formato dos outros erros:

```go
http.ListenAndServe(":8080", kori.MuxErrors(mux))
```

Ele usa o handler de erro padrão, ou o que você passar como segundo argumento. No Chi, use [os hooks do próprio Chi](/pt-br/guides/chi#respostas-404-e-405).

## Envolvendo o handler padrão

`kori.GetErrorHandler` retorna o handler padrão. Use-o para adicionar comportamento ao redor do existente — logging, métricas, tracing — em vez de reimplementar o formato da resposta:

```go
base := kori.GetErrorHandler()

kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    slog.Error("request failed", "err", err, "path", r.URL.Path)
    base(w, r, err)
})
```

Capture `base` antes de chamar `SetErrorHandler`, não dentro do novo handler — caso contrário ele chamaria a si mesmo.

## Tipo HTTPError

```go
type HTTPError struct {
    Status  int    `json:"-"`
    Message string `json:"message"`
    Details any    `json:"details,omitempty"`
}
```

Você pode construir um diretamente para status codes customizados:

```go
return kori.NewError(http.StatusPaymentRequired, "payment required")
return kori.NewError(http.StatusServiceUnavailable, "service unavailable", map[string]string{
    "reason": "database unreachable",
})
```
