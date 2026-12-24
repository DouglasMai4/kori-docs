---
title: Middleware
---

O Kori usa a assinatura de middleware padrão do `net/http`:

```go
type Middleware = func(http.Handler) http.Handler
```

Este é um alias de tipo, não um novo tipo. Qualquer middleware `net/http` existente funciona com o Kori sem adaptação, inclusive os do pacote [`middleware`](https://pkg.go.dev/github.com/go-chi/chi/v5/middleware) do Chi.

## Escrevendo um middleware

Um middleware recebe o próximo handler e retorna um novo. Para rejeitar uma requisição, escreva o erro com `kori.HandleError`, e ele sai igual aos erros retornados pelos handlers:

```go
func requireToken(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        if r.Header.Get("Authorization") == "" {
            kori.HandleError(w, r, kori.Unauthorized("missing token"))
            return
        }
        next.ServeHTTP(w, r)
    })
}
```

## Onde o middleware roda

Um middleware pode envolver um grupo, uma única rota ou o router inteiro.

## Middleware por grupo

Middlewares passados para `kori.Group` se aplicam a todas as rotas registradas naquele grupo:

```go
api := kori.Group(mux, "/api", authMiddleware)

kori.GET(api, "/users", listUsers)   // authMiddleware aplicado
kori.POST(api, "/users", createUser) // authMiddleware aplicado
```

Múltiplos middlewares são passados em ordem:

```go
admin := kori.Group(mux, "/admin", authMiddleware, auditMiddleware)

kori.GET(admin, "/stats", statsHandler)
kori.DELETE(admin, "/users/{id}", deleteUser)
```

## Middleware por rota

`kori.Use` anexa middleware a uma única rota. Ele retorna uma [Option](/pt-br/core-concepts/options) passada no momento do registro:

```go
kori.DELETE(mux, "/admin/users/{id}", deleteUser,
    kori.Use(authMiddleware, auditMiddleware),
)
```

Múltiplas chamadas a `kori.Use` na mesma rota se compõem em ordem:

```go
kori.POST(mux, "/payments", createPayment,
    kori.Use(authMiddleware),
    kori.Use(idempotencyMiddleware),
)
```

## Middleware global

Para middleware que deve executar em todas as requisições, envolva o router ao iniciar o servidor. O mais externo executa primeiro:

```go
http.ListenAndServe(":8080", logging(recoverer(mux)))
```

Isso cobre também as requisições que não correspondem a nenhuma rota: respostas `404` e `405` e requisições de preflight de CORS. Middlewares de grupo e de rota nunca as veem.

## Precedência de middlewares

Os middlewares executam do mais externo para o mais interno. A ordem é:

1. Global (em volta do router)
2. Nível de grupo (passado para `kori.Group` ou `kori.With`), do pai para o grupo aninhado
3. Nível de rota (`kori.Use`)

```go
mux := http.NewServeMux()

api := kori.Group(mux, "/api", authMiddleware) // 2. executa segundo

kori.DELETE(api, "/users/{id}", deleteUser,
    kori.Use(auditMiddleware), // 3. executa terceiro
)

http.ListenAndServe(":8080", logging(mux)) // 1. executa primeiro
```
