---
title: Kori v0.1
description: 'A primeira versão: handlers que retornam erros, binding de requisições e helpers de resposta para o Chi.'
release:
  module: kori
  versions:
    - version: 0.1.0
      date: 2026-05-31
      summary: 'Primeira versão: handlers que retornam erros, binding e helpers de resposta.'
---

## Handlers que retornam erros

Um handler do Kori é um handler Go comum que também pode retornar um `error`. `http.ResponseWriter` e `*http.Request` continuam nas suas mãos, e as rotas ficam em um router normal do Chi:

```go
type CreateUserInput struct {
    Name  string `json:"name"  validate:"required,min=2"`
    Email string `json:"email" validate:"required,email"`
}

func createUser(w http.ResponseWriter, r *http.Request) error {
    var in CreateUserInput
    if err := kori.BindJSON(r, &in); err != nil {
        return err // 400 ou 422
    }

    user, err := db.Create(in.Name, in.Email)
    if err != nil {
        return kori.Conflict("email already in use")
    }
    return kori.JSON(w, http.StatusCreated, user)
}
```

## O que está incluído

- **Rotas:** `kori.GET`, `kori.POST` e os demais métodos, `kori.Group` para prefixos e `kori.Use` para middleware em uma rota.
- **Binding:** `BindJSON`, `BindQuery`, `BindPath`, `BindHeader` e `Bind`, todos com validação. Erros de validação retornam `422` com detalhes por campo.
- **Respostas:** `JSON`, `RawJSON`, `Text`, `NoContent` e `Redirect`.
- **Erros:** construtores como `kori.NotFound`, e `kori.SetErrorHandler` para mudar como os erros são escritos. Erros inesperados viram um `500` sem expor detalhes internos.

## Instalando

```bash
go get github.com/douglasmai4/kori@v0.1.0
```

Para começar um projeto novo, use a versão mais recente e siga a página de [instalação](/pt-br/getting-started/installation).
