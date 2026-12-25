---
title: Grupos
---

`kori.Group` retorna um router com um prefixo de URL compartilhado e middlewares opcionais.

## Criando grupos

```go
func Group(r Router, prefix string, middlewares ...Middleware) *RouteGroup
```

Passe um [router](/pt-br/core-concepts/routing#o-router) e um prefixo. O `*kori.RouteGroup` retornado também é um router, então você pode registrar rotas e aninhar grupos nele. Ele não adiciona nada ao mux por si só: cada rota é registrada com o caminho completo.

```go
api := kori.Group(mux, "/api")

kori.GET(api, "/users", listUsers)    // GET /api/users
kori.POST(api, "/users", createUser)  // POST /api/users
```

## Prefixos compartilhados

Rotas registradas em um grupo herdam seu prefixo automaticamente:

```go
mux := http.NewServeMux()

api      := kori.Group(mux, "/api")
users    := kori.Group(api, "/users")
products := kori.Group(api, "/products")

kori.GET(users, "/", listUsers)         // GET /api/users
kori.GET(users, "/{id}", getUser)       // GET /api/users/{id}
kori.POST(users, "/", createUser)       // POST /api/users

kori.GET(products, "/", listProducts)   // GET /api/products
kori.GET(products, "/{id}", getProduct) // GET /api/products/{id}
```

A raiz de um grupo, `/`, é o prefixo sem barra no final: `/api/users/` é outro caminho e retorna `404`.

## Middlewares compartilhados

Middlewares passados para `Group` se aplicam a todas as rotas registradas naquele grupo, e são herdados por qualquer grupo aninhado:

```go
api := kori.Group(mux, "/api", authMiddleware, logMiddleware)

kori.GET(api, "/users", listUsers)   // authMiddleware + logMiddleware aplicados
kori.POST(api, "/users", createUser) // authMiddleware + logMiddleware aplicados
```

Middlewares e options do grupo pai rodam antes dos do grupo aninhado.

:::note
O middleware de grupo roda só nas rotas do grupo, não em caminhos desconhecidos sob o prefixo. O que precisa ver toda requisição, como [CORS](/pt-br/guides/cors) ou logs de acesso, fica [em volta do router](/pt-br/core-concepts/middleware#middleware-global).
:::

## Organizando APIs

Grupos se compõem naturalmente com aninhamento. Um padrão comum é uma API pública ao lado de uma seção administrativa protegida:

```go
mux := http.NewServeMux()

// Rotas públicas
kori.GET(mux, "/health", healthCheck)

// API autenticada
api := kori.Group(mux, "/api", authMiddleware)

kori.GET(api, "/todos", listTodos)
kori.POST(api, "/todos", createTodo)
kori.GET(api, "/todos/{id}", getTodo)
kori.PUT(api, "/todos/{id}", updateTodo)
kori.DELETE(api, "/todos/{id}", deleteTodo)

// Sub-grupo admin com middleware adicional
admin := kori.Group(api, "/admin", adminOnlyMiddleware)

kori.GET(admin, "/stats", statsHandler)
kori.DELETE(admin, "/users/{id}", deleteUser)
```

Resultado:

```
GET  /api/todos           → authMiddleware
POST /api/todos           → authMiddleware
GET  /api/todos/{id}      → authMiddleware
PUT  /api/todos/{id}      → authMiddleware
DELETE /api/todos/{id}    → authMiddleware
GET  /api/admin/stats     → authMiddleware + adminOnlyMiddleware
DELETE /api/admin/users/{id} → authMiddleware + adminOnlyMiddleware
```

## Options padrão

`kori.With` retorna um router que aplica [options](/pt-br/core-concepts/options) a toda rota registrada nele. Ele mantém o prefixo do router que envolve, então adiciona comportamento sem adicionar um segmento ao caminho:

```go
func With(r Router, opts ...Option) *RouteGroup
```

```go
api    := kori.Group(mux, "/api")
authed := kori.With(api, kori.Use(authMiddleware))

kori.GET(api, "/health", healthCheck)  // GET /api/health, público
kori.GET(authed, "/me", me)            // GET /api/me, authMiddleware se aplica
```

As options do grupo rodam primeiro e as options da própria rota rodam depois, então uma rota sempre pode sobrescrever um padrão. Grupos criados dentro de `authed` herdam suas options, e chamar `With` de novo adiciona a elas sem alterar o pai:

```go
admin := kori.With(authed, kori.Use(adminOnlyMiddleware))

kori.GET(admin, "/stats", statsHandler) // authMiddleware + adminOnlyMiddleware
kori.GET(authed, "/todos", listTodos)   // só authMiddleware
```

Como qualquer option pode ser um padrão, `With` também carrega metadados de rota. O módulo [`openapi`](/pt-br/openapi/routes#respostas-compartilhadas) usa isso para documentar um 401 em toda rota autenticada, declarado uma única vez ao lado do middleware que o produz.

## Middleware por rota

Middlewares também podem ser anexados a rotas individuais com `kori.Use`. Veja [Middleware](/pt-br/core-concepts/middleware) para mais detalhes.
