---
title: Respostas de erro customizadas
description: Substitua o formato de erro padrão, registre erros inesperados e mapeie erros de domínio para status HTTP.
---

Todo erro retornado por um handler Kori passa por uma função: o error handler. Substitua-o uma vez e a API inteira muda de formato, ou defina um por router.

## O padrão

Por padrão, valores `*HTTPError` são escritos como JSON com seu status, e qualquer outro erro vira um 500 genérico para que detalhes internos nunca vazem:

```json
{ "message": "user not found" }
{ "message": "validation failed", "details": [{ "field": "email", "pointer": "/email", "tag": "email", "message": "email must be a valid email address" }] }
{ "message": "internal server error" }
```

## Registrando erros inesperados

A customização mais comum mantém o formato e adiciona log para tudo que não é `HTTPError`. `HTTPError` já é codificado no corpo padrão, então `kori.JSON` o escreve como está:

```go
func main() {
    kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
        var he *kori.HTTPError
        if !errors.As(err, &he) {
            slog.ErrorContext(r.Context(), "unhandled error",
                "method", r.Method,
                "path", r.URL.Path,
                "err", err,
            )
            he = kori.InternalServerError("internal server error")
        }
        kori.JSON(w, he.Status, he)
    })
}
```

## Mapeando erros de domínio

Mantenha a camada de serviço livre de HTTP e traduza na borda:

```go
// package store
var (
    ErrNotFound  = errors.New("not found")
    ErrDuplicate = errors.New("duplicate")
)
```

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    switch {
    case errors.Is(err, store.ErrNotFound):
        err = kori.NotFound("resource not found")
    case errors.Is(err, store.ErrDuplicate):
        err = kori.Conflict("resource already exists")
    }

    var he *kori.HTTPError
    if !errors.As(err, &he) {
        he = kori.InternalServerError("internal server error")
    }
    kori.JSON(w, he.Status, he)
})
```

Os handlers agora podem simplesmente fazer `return err` da chamada ao repositório.

## Problem Details (RFC 9457)

Para responder em `application/problem+json`, escreva a resposta você mesmo:

```go
kori.SetErrorHandler(func(w http.ResponseWriter, r *http.Request, err error) {
    he := kori.InternalServerError("internal server error")
    errors.As(err, &he)

    w.Header().Set("Content-Type", "application/problem+json")
    w.WriteHeader(he.Status)
    json.NewEncoder(w).Encode(map[string]any{
        "type":     "about:blank",
        "title":    http.StatusText(he.Status),
        "status":   he.Status,
        "detail":   he.Message,
        "instance": r.URL.Path,
        "errors":   he.Details,
    })
})
```

Cada erro de validação em `errors` tem um [`pointer`](/pt-br/core-concepts/validation#localizando-campos-aninhados) para o campo no corpo JSON. Para documentar essas respostas, veja [Outros tipos de conteúdo](/pt-br/openapi/envelopes#outros-tipos-de-conteúdo).

## Um formato por router

`SetErrorHandler` muda o padrão do processo inteiro. Quando um binário atende dois públicos, dê a cada router o seu próprio handler com `kori.OnError`:

```go
api := kori.With(kori.Group(mux, "/api"), kori.OnError(writeProblem))
web := kori.With(mux, kori.OnError(renderErrorPage))

kori.GET(api, "/users/{id}", getUser) // application/problem+json
kori.GET(web, "/users/{id}", userPage) // HTML
```

Uma rota pode sobrescrever o seu router, e grupos aninhados o herdam. Middlewares seguem a mesma escolha quando informam erros com `kori.HandleError`.

## 404 e 405 do router

O `http.ServeMux` responde em texto puro às requisições que não correspondem a nenhuma rota. `kori.MuxErrors` envia também essas respostas para um error handler:

```go
http.ListenAndServe(":8080", kori.MuxErrors(mux, nil))          // handler padrão
http.ListenAndServe(":8080", kori.MuxErrors(mux, writeProblem)) // ou o seu
```

Um `404` ou `405` retornado pelos seus próprios handlers não é afetado. Se o mux tem uma rota `/`, ela corresponde a tudo e não sobra nada para o `MuxErrors` fazer.

:::caution
`SetErrorHandler` é global. Chame uma vez na inicialização, antes do servidor aceitar requisições.
:::
