---
title: OpenAPI v0.6
description: Declare respostas, segurança e envelopes compartilhados uma vez, em vez de em cada rota.
release:
  module: openapi
  versions:
    - version: 0.6.0
      date: 2026-12-08
      summary: Respostas e segurança padrão por grupo, e envelopes de resposta.
---

## Padrões para um grupo ou para toda a especificação

Respostas como `401` e `500` não precisam mais ser repetidas em cada `RouteConfig`. Declare-as na especificação, ou em um router com [`kori.With`](/pt-br/release-notes/kori-0-6):

```go
spec.SetDefaultResponses(map[int]any{500: nil})

authed := kori.With(r,
    kori.Use(auth),
    spec.Security(kopenapi.Require("bearer")),
    spec.Responses(map[int]any{401: nil}),
)

kori.GET(authed, "/me", me, spec.Route(kopenapi.RouteConfig{
    Responses: map[int]any{200: User{}}, // 401 e 500 são adicionadas
}))
```

A declaração mais específica vence: a rota, depois o grupo, depois a especificação. Veja mais em [respostas compartilhadas](/pt-br/openapi/routes#respostas-compartilhadas).

## Envelopes de resposta

Se a sua API envolve todo corpo no mesmo formato, descreva esse formato uma vez. As rotas continuam declarando só o conteúdo:

```go
type SuccessResponse[T any] struct {
    Success bool `json:"success"`
    Data    T    `json:"data"`
}

spec.SetSuccessEnvelope(SuccessResponse[kopenapi.Data]{})
spec.SetErrorEnvelope(ErrorResponse{})
```

Com isso, `200: Todo{}` é documentado como `SuccessResponse_Todo`, e um `404: nil` recebe o corpo `ErrorResponse`. Use `kopenapi.Raw` para uma resposta que dispensa o envelope. Isso muda só a documentação; [Envelopes de Resposta](/pt-br/openapi/envelopes) mostra como escrever o mesmo formato em tempo de execução.

## Atualizando

```bash
go get github.com/douglasmai4/kori/openapi@v0.6.0
```

Esta versão exige `kori` v0.6.0 ou mais recente, e o `go get` o atualiza para você. As especificações continuam iguais até você usar as novas funções.
