---
title: Envelopes de Resposta
description: Envolva toda resposta documentada em um formato comum, declarado uma única vez com um template genérico.
---

Muitas APIs envolvem todo corpo no mesmo envelope, para que os clientes leiam sucesso e erro do mesmo jeito em qualquer endpoint:

```json
{ "success": true, "data": { "id": 1, "title": "Ship it" } }
{ "success": false, "error": { "message": "todo not found" } }
```

Em Go, esse envelope é um tipo genérico. Sem ajuda, toda rota o repete duas vezes: uma no handler e outra em `Responses`. O Kori divide o trabalho: um pequeno helper escreve o envelope em tempo de execução, e a especificação o aplica na documentação.

## Os tipos do envelope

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

## Escrevendo em tempo de execução

O Kori não envolve as respostas por você; continua sendo uma chamada simples a `kori.JSON`. Um helper genérico cobre o sucesso, e um [tratador de erros](/pt-br/guides/custom-errors) customizado cobre todo erro que um handler retorna:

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

Os handlers ficam focados no conteúdo:

```go
func getTodo(w http.ResponseWriter, r *http.Request) error {
    todo, ok := store.Get(id)
    if !ok {
        return kori.NotFound("todo not found") // escrito como ErrorResponse
    }
    return OK(w, http.StatusOK, todo)       // escrito como SuccessResponse[Todo]
}
```

## Documentando

Go não consegue montar `SuccessResponse[Todo]` a partir de um tipo que só conhece em tempo de execução, então a especificação recebe um **template**: seu envelope instanciado com o placeholder `kopenapi.Data`. Onde o template tem `Data`, a especificação coloca o tipo de resposta da rota:

```go
spec.SetSuccessEnvelope(SuccessResponse[kopenapi.Data]{})
spec.SetErrorEnvelope(ErrorResponse{})
```

As rotas continuam declarando só o conteúdo:

```go
kori.GET(mux, "/todos/{id}", getTodo, spec.Route(kopenapi.RouteConfig{
    Params: TodoIDParams{},
    Responses: map[int]any{
        200: Todo{}, // documentada como SuccessResponse_Todo
        404: nil,    // documentada como ErrorResponse
    },
}))
```

| Resposta declarada | Corpo documentado |
| --- | --- |
| 2xx com um tipo | O envelope de sucesso em volta desse tipo |
| 4xx / 5xx com `nil` | O envelope de erro |
| 4xx / 5xx com um tipo | Esse tipo, sem envelope |
| Qualquer status com `nil` e nenhum envelope aplicável | Sem corpo |

O schema envolvido recebe o nome do envelope e do conteúdo, igual ao nome que a instanciação genérica receberia: `Todo` vira `SuccessResponse_Todo` e `[]Todo` vira `SuccessResponse_ListTodo`. Declarar `SuccessResponse[Todo]{}` explicitamente em outro lugar resolve para o mesmo componente, não para uma duplicata.

O placeholder pode estar atrás de um ponteiro ou dentro de um slice. Um envelope paginado funciona do mesmo jeito:

```go
type Page[T any] struct {
    Success bool `json:"success"`
    Items   []T  `json:"items"`
    Total   int  `json:"total"`
}

spec.SetSuccessEnvelope(Page[kopenapi.Data]{})
```

## Ficando de fora

Envolva um corpo em `kopenapi.Raw` para respostas que não usam o envelope, como um health check:

```go
Responses: map[int]any{200: kopenapi.Raw(HealthStatus{})}
```

`kopenapi.Raw(nil)` documenta uma resposta sem corpo, como um `404` que não passa pelo seu tratador de erros. Um `nil` sozinho receberia o envelope de erro.

## Outros tipos de conteúdo

Os corpos são documentados como `application/json`. Envolva-os em `kopenapi.ContentType` quando a API envia outra coisa, como erros em `application/problem+json`:

```go
spec.SetErrorEnvelope(kopenapi.ContentType("application/problem+json", Problem{}))
```

Também funciona em respostas compartilhadas e em uma única rota, onde tem prioridade sobre o tipo do envelope:

```go
Responses: map[int]any{
    200: kopenapi.ContentType("text/csv", ""),
    206: kopenapi.ContentType("application/pdf", nil), // sem schema
    409: kopenapi.ContentType("application/problem+json", ConflictProblem{}),
}
```

Os envelopes valem só para tipos JSON, inclusive os que terminam em `+json`. Um corpo explícito em uma rota não herda o tipo do envelope de erro, então envolva-o também, como o `409` acima.

## Com padrões de grupo

O envelope de erro combina bem com [respostas compartilhadas](/pt-br/openapi/routes#respostas-compartilhadas). Um corpo `nil` basta, já que o envelope o preenche:

```go
spec.SetErrorEnvelope(ErrorResponse{})
spec.SetDefaultResponses(map[int]any{500: nil})

authed := kori.With(api,
    kori.Use(authMiddleware),
    spec.Security(kopenapi.Require("bearer")),
    spec.Responses(map[int]any{401: nil}),
)
```

Agora toda rota documentada mostra seu `500`, e toda rota em `authed` seu `401`, ambos com o corpo `ErrorResponse` que seu tratador de erros realmente escreve.
