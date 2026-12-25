---
title: Roteamento
---

O Kori não possui um router próprio. Ele registra rotas no que você fornecer: o `http.ServeMux` padrão, ou outro, como o Chi.

## Registrando rotas

Todo registro de rota segue a mesma assinatura:

```go
kori.MÉTODO(router, padrão, handler, ...opções)
```

O router é sempre passado explicitamente. O Kori não mantém estado global de router.

```go
mux := http.NewServeMux()

kori.GET(mux, "/users", listUsers)
kori.POST(mux, "/users", createUser)
```

## Métodos HTTP

O Kori exporta uma função para cada método HTTP:

```go
kori.GET(mux, "/users", listUsers)
kori.POST(mux, "/users", createUser)
kori.PUT(mux, "/users/{id}", replaceUser)
kori.PATCH(mux, "/users/{id}", updateUser)
kori.DELETE(mux, "/users/{id}", deleteUser)
kori.HEAD(mux, "/users/{id}", headUser)
kori.OPTIONS(mux, "/users", optionsUsers)
```

## Parâmetros de rota

Dê nome aos parâmetros com `{param}` no padrão. Leia um único parâmetro com `r.PathValue`:

```go
func getUser(w http.ResponseWriter, r *http.Request) error {
    id := r.PathValue("id")
    // use id...
    return kori.JSON(w, http.StatusOK, user)
}
```

Quando há múltiplos parâmetros ou você precisa de conversão de tipo e validação, use `kori.BindPath`:

```go
type PostParams struct {
    UserID string `path:"user_id" validate:"required,uuid4"`
    PostID string `path:"post_id" validate:"required,uuid4"`
}

func getPost(w http.ResponseWriter, r *http.Request) error {
    var p PostParams
    if err := kori.BindPath(r, &p); err != nil {
        return err
    }
    // p.UserID e p.PostID estão decodificados e validados
    return kori.JSON(w, http.StatusOK, post)
}
```

## Rotas aninhadas

Os padrões podem ser aninhados com `kori.Group`. Veja [Grupos](/pt-br/core-concepts/groups) para mais detalhes.

```go
api := kori.Group(mux, "/api/v1")
kori.GET(api, "/users", listUsers)       // GET /api/v1/users
kori.GET(api, "/users/{id}", getUser)    // GET /api/v1/users/{id}
```

## Padrões

O Kori repassa os padrões sem alterá-los, então eles seguem as regras do router. Estas são as do [`http.ServeMux`](https://pkg.go.dev/net/http#hdr-Patterns-ServeMux) que mais surpreendem:

| Padrão | Corresponde a |
| --- | --- |
| `/users/{id}` | Um segmento: `/users/42`, não `/users/42/posts` |
| `/files/{path...}` | O restante do caminho: `/files/a/b.txt` |
| `/{$}` | Apenas `/` |
| `/` | Todo caminho que nenhuma outra rota atende |
| `/users/` | `/users/` e tudo abaixo dele |

- Uma rota `GET` também responde a `HEAD`.
- Quando dois padrões correspondem, o mais específico vence, seja qual for a ordem de registro. Se nenhum é mais específico, como em `/users/{id}` e `/{kind}/me`, o registro entra em pânico.
- Não há expressões regulares nem segmentos parciais, como `/{id}.json`. Valide o parâmetro com `BindPath`.

## Handlers comuns

Tudo o que for registrado direto no mux funciona ao lado das rotas do Kori:

```go
mux := http.NewServeMux()

mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
    w.Write([]byte("ok"))
})
mux.Handle("GET /static/", http.StripPrefix("/static/", http.FileServer(http.Dir("static"))))

kori.GET(mux, "/users", listUsers)
```

Grupos também têm um método `Handle`, que adiciona o prefixo e as options do grupo:

```go
api := kori.Group(mux, "/api", authMiddleware)
api.Handle("GET /export", exportHandler) // GET /api/export, authMiddleware aplicado
```

## O router

`kori.Router` é uma interface de um método só:

```go
type Router interface {
    Handle(pattern string, h http.Handler)
}
```

O `*http.ServeMux` e os grupos retornados por `kori.Group` e `kori.With` a implementam. Também serve qualquer router que aceite padrões `"MÉTODO /caminho"` e preencha `r.PathValue`, como o [Chi](/pt-br/guides/chi).

Use-a para dividir o registro entre pacotes sem prendê-los a um router:

```go
func Routes(r kori.Router, h *UserHandler) {
    kori.GET(r, "/users", h.List)
    kori.POST(r, "/users", h.Create)
}
```
