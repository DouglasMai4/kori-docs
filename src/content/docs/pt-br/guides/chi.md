---
title: Usando o Chi
description: Registre rotas do Kori em um router Chi, com os padrões, middlewares e sub-routers dele.
---

O Kori usa o `http.ServeMux` por padrão, mas também funciona em um router [Chi](https://github.com/go-chi/chi) v5. Passe-o onde os exemplos usam `mux`:

```bash
go get github.com/go-chi/chi/v5
```

```go
r := chi.NewRouter()
r.Use(middleware.Logger, middleware.Recoverer)

// rotas Chi comuns, sem alterações
r.Get("/health", healthHandler)

// rotas Kori no mesmo router
api := kori.Group(r, "/api", authMiddleware)
kori.GET(api, "/users/{id:[0-9]+}", getUser)
```

O Chi preenche `r.PathValue`, então handlers e `kori.BindPath` funcionam igual nos dois routers.

## Quando escolher o Chi

O `http.ServeMux` atende a maioria das APIs e não adiciona dependências. O Chi vale a pena quando você precisa de expressões regulares nos padrões, de sub-routers com `Mount`, ou já tem uma aplicação construída sobre ele.

O Kori repassa os padrões sem alterá-los, então a correspondência segue as regras do router:

| | `http.ServeMux` | Chi |
| --- | --- | --- |
| Restante do caminho | `/files/{path...}` | `/files/*`, lido com `r.PathValue("*")` |
| Expressões regulares | Não | `/{id:[0-9]+}` |
| `/` | Todo caminho sem rota | Apenas `/` |
| `HEAD` em uma rota `GET` | Respondido | `405` |

## Grupos

Os sub-routers do próprio Chi aceitam rotas do Kori:

```go
r.Route("/admin", func(r chi.Router) {
    r.Use(middleware.NoCache)
    kori.GET(r, "/users/{id}", getUser)
})
```

Um grupo do Kori não é um router Chi. Ele tem o prefixo, os middlewares e as options de `kori.Group` e `kori.With`, mas não métodos como `Use`, `Get` ou `Route`. Escreva as funções que registram rotas com a interface `kori.Router`, que aceita os dois.

O módulo OpenAPI enxerga o prefixo dos grupos do Kori, não o de `r.Route` ou `r.Mount`. Para rotas documentadas, prefira `kori.Group`.

## Respostas 404 e 405

`kori.MuxErrors` serve só para o `http.ServeMux`. No Chi, use os hooks dele para escrever essas respostas no formato dos outros erros:

```go
r.NotFound(func(w http.ResponseWriter, r *http.Request) {
    kori.HandleError(w, r, kori.NotFound("not found"))
})
r.MethodNotAllowed(func(w http.ResponseWriter, r *http.Request) {
    kori.HandleError(w, r, kori.NewError(http.StatusMethodNotAllowed, "method not allowed"))
})
```

## Middlewares do Chi no `http.ServeMux`

O pacote [`middleware`](https://pkg.go.dev/github.com/go-chi/chi/v5/middleware) do Chi é feito de middlewares `net/http` padrão. A maioria funciona sem o router do Chi:

```go
mux := http.NewServeMux()
kori.GET(mux, "/users", listUsers)

http.ListenAndServe(":8080", middleware.Logger(middleware.Recoverer(mux)))
```
