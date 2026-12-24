---
title: O que é o Kori?
---

O Kori é um toolkit para `net/http` que reduz o boilerplate comum em serviços HTTP em Go — sem substituir nada em que você já depende.

As rotas ficam em um `http.ServeMux` comum, ou em um router [Chi](/pt-br/guides/chi), se você usa um. Handlers e middlewares padrão continuam funcionando exatamente como antes, e o módulo principal não tem dependências.

## Quais problemas ele resolve?

Escrever handlers HTTP em Go é direto, mas os mesmos padrões se repetem em todo projeto:

- Decodificar o corpo da requisição e tratar o erro de decodificação
- Validar a struct, formatar e retornar os erros de validação
- Escrever a resposta com o `Content-Type` e o status code corretos
- Retornar o erro HTTP adequado em cada caso de borda

Nada disso é difícil, mas adiciona ruído a cada handler. O Kori remove esse ruído mantendo a estrutura familiar.

## O que o Kori adiciona

| Feature                          | Descrição                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Handlers com retorno de erro** | `Handler` é `func(w, r) error`. Retorne um erro; o Kori cuida da resposta.                                                                  |
| **Helpers de binding**           | `BindJSON`, `BindQuery`, `BindPath`, `BindHeader`, `BindForm`, `BindMultipart`                                                              |
| **Validação automática**         | Embutida, com tags `validate`. Entradas inválidas retornam respostas `422` estruturadas.                                                    |
| **Helpers de resposta**          | `JSON`, `Text`, `NoContent`, `Redirect`, `RawJSON`                                                                                          |
| **Erros HTTP tipados**           | `NotFound`, `BadRequest`, `Conflict`, `Unauthorized`, e mais                                                                                |
| **Groups**                       | `kori.Group` para prefixo e middleware em comum, `kori.With` para options em comum                                                          |
| **Middleware por rota**          | `kori.Use(...)` anexa middleware a uma única rota                                                                                           |
| **SSE**                          | `SSEWriter` para Server-Sent Events                                                                                                         |
| **OpenAPI**                      | Módulo opcional `kori/openapi` gera specs OpenAPI 3.1 a partir das suas rotas                                                               |

## O que o Kori não substitui

O Kori não é um framework. Ele não substitui:

- **`net/http`** — `http.ResponseWriter` e `*http.Request` permanecem a assinatura da função
- **O seu router** — correspondência, precedência e parâmetros de path são os do `http.ServeMux`, ou os do Chi
- **Middlewares padrão** — qualquer `func(http.Handler) http.Handler` funciona sem alterações

O mesmo router pode servir handlers padrão e handlers Kori lado a lado:

```go
mux := http.NewServeMux()

// handler padrão — sem alterações
mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
    w.Write([]byte("ok"))
})

// handler Kori no mesmo router
kori.GET(mux, "/users", listUsers)
kori.POST(mux, "/users", createUser)
```

## Exemplo

Uma API pequena mas completa usando os recursos principais do Kori:

```go
package main

import (
    "net/http"

    "github.com/douglasmai4/kori"
)

type CreateUserBody struct {
    Name  string `json:"name"  validate:"required,min=2"`
    Email string `json:"email" validate:"required,email"`
}

type UserParams struct {
    ID string `path:"id" validate:"required,uuid4"`
}

func main() {
    mux := http.NewServeMux()

    kori.GET(mux, "/users/{id}", getUser)
    kori.POST(mux, "/users", createUser)

    http.ListenAndServe(":8080", mux)
}

func getUser(w http.ResponseWriter, r *http.Request) error {
    var p UserParams
    if err := kori.BindPath(r, &p); err != nil {
        return err // 422 com detalhes por campo
    }

    user, err := db.Find(p.ID)
    if err != nil {
        return kori.NotFound("user not found")
    }

    return kori.JSON(w, http.StatusOK, user)
}

func createUser(w http.ResponseWriter, r *http.Request) error {
    var body CreateUserBody
    if err := kori.BindJSON(r, &body); err != nil {
        return err // 400 para JSON inválido, 422 para erros de validação
    }

    user, err := db.Create(body.Name, body.Email)
    if err != nil {
        return kori.Conflict("email already in use")
    }

    return kori.JSON(w, http.StatusCreated, user)
}
```

A assinatura do handler é `func(w http.ResponseWriter, r *http.Request) error` — um valor de retorno a mais, nada mais mudou.
