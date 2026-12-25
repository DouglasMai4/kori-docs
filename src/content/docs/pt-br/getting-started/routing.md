---
title: Roteamento
---

O Kori registra rotas em um `http.ServeMux`, ou em qualquer outro [router](/pt-br/core-concepts/routing#o-router), como o Chi. Toda função de registro segue o mesmo formato:

```go
kori.METHOD(router, pattern, handler, ...options)
```

O router é sempre explícito — o Kori nunca guarda uma referência global a ele.

## Métodos HTTP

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

Dê nome aos parâmetros com `{param}` no padrão e leia-os com `r.PathValue`:

```go
func getUser(w http.ResponseWriter, r *http.Request) error {
    id := r.PathValue("id")
    // use id...
    return kori.JSON(w, http.StatusOK, user)
}
```

Quando há múltiplos parâmetros ou você precisa de validação, use `kori.BindPath`:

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
    // p.UserID, p.PostID
    return kori.JSON(w, http.StatusOK, post)
}
```

## Grupos de rotas

`kori.Group` retorna um router com um prefixo compartilhado. Middlewares passados ao `Group` se aplicam a todas as rotas do grupo.

```go
// Apenas prefixo
api := kori.Group(mux, "/api/v1")
kori.GET(api, "/users", listUsers)
kori.POST(api, "/users", createUser)

// Prefixo + middleware
admin := kori.Group(mux, "/admin", authMiddleware, auditMiddleware)
kori.GET(admin, "/stats", statsHandler)
kori.DELETE(admin, "/users/{id}", deleteUser)
```

Grupos aninhados:

```go
api := kori.Group(mux, "/api")
v2  := kori.Group(api, "/v2")   // prefixo: /api/v2
kori.GET(v2, "/users", listUsersV2)
```

## Middleware por rota

Use `kori.Use(...)` para anexar middleware a uma única rota:

```go
kori.DELETE(mux, "/admin/users/{id}", deleteUser,
    kori.Use(authMiddleware, auditMiddleware),
)
```

Múltiplas options se compõem naturalmente:

```go
kori.POST(mux, "/payments", createPayment,
    kori.Use(authMiddleware),
    kori.Use(idempotencyMiddleware),
)
```

## Coexistência com handlers comuns

Handlers padrão e handlers Kori coexistem no mesmo router:

```go
mux := http.NewServeMux()

// net/http puro — sem retorno de erro
mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
    w.Write([]byte("ok"))
})

// handlers Kori
kori.GET(mux, "/users", listUsers)
kori.POST(mux, "/users", createUser)
```

:::caution
No `http.ServeMux`, `/` corresponde a todo caminho que nenhuma outra rota atende. Use `kori.GET(mux, "/{$}", home)` só para a página inicial. Veja [Padrões](/pt-br/core-concepts/routing#padrões).
:::
