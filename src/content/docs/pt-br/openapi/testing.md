---
title: Conferindo nos Testes
description: Faça seus testes falharem quando um handler e a documentação OpenAPI dele discordam.
---

Um `RouteConfig` repete o que o handler já faz, então os dois podem se desencontrar: um campo novo que ninguém documentou, um `409` que falta nas respostas. O pacote `openapitest` faz seus testes falharem quando isso acontece.

## Envolva o router

`openapitest.Check` retorna um handler que serve o seu router e compara cada requisição com a documentação da rota. Envie a ele as requisições que seus testes já fazem:

```go
import "github.com/douglasmai4/kori/openapi/openapitest"

func TestCreateTodo(t *testing.T) {
    mux, spec := newAPI() // sua função que registra as rotas
    api := openapitest.Check(t, spec, mux)

    req := httptest.NewRequest(http.MethodPost, "/todos", strings.NewReader(`{"title":"Buy milk"}`))
    rec := httptest.NewRecorder()
    api.ServeHTTP(rec, req)

    if rec.Code != http.StatusCreated {
        t.Fatalf("status = %d, want 201", rec.Code)
    }
}
```

Quando algo não corresponde, o teste falha mostrando a rota e a diferença:

```text
POST /todos does not match its documentation:
  request body: documented as api.CreateTodo, handler binds api.NewTodo
    priority: read but not documented
  response 409: not documented, only 201, 422
```

Também funciona com um servidor real: `httptest.NewServer(openapitest.Check(t, spec, mux))`.

## O que ele compara

| `RouteConfig` | Comparado com |
| --- | --- |
| `Params` | Nomes, tipos e limites das structs passadas para `Bind`, `BindPath`, `BindQuery` e `BindHeader` |
| `Body` | Campos, tipos e limites da struct passada para `BindJSON`, `BindForm` ou `BindMultipart` |
| `Responses` | O status, o tipo de conteúdo, e os campos e tipos do JSON enviado, incluindo erros e [envelopes](/pt-br/openapi/envelopes) |

Os tipos Go podem ter nomes diferentes, desde que descrevam a mesma coisa. As respostas são comparadas como foram enviadas, então `kori.RawJSON` e escritas diretas em `w` também contam.

## O que ele não enxerga

- Rotas que não recebem nenhuma requisição nos seus testes, e rotas sem `spec.Route`.
- Valores lidos direto da requisição, como `r.PathValue` ou `r.URL.Query()`. Se um handler faz o binding de parte da query e lê o resto diretamente, o resto é apontado como não lido.
- Os itens de uma lista que estava vazia na resposta.

:::note
Um slice nil é enviado como `null`, que não corresponde a um array documentado, então ele é apontado. Retorne um slice vazio. O mesmo vale para um ponteiro nil dentro de uma lista.
:::
