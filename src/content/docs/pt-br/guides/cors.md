---
title: CORS
description: Permita que uma aplicação web em outra origem chame a sua API, com o rs/cors em volta do router inteiro.
---

Quando uma página em `https://app.example.com` chama uma API em outra origem, o navegador pede permissão antes. O Kori não tem um helper de CORS, porque middlewares padrão já fazem isso bem. Este guia usa o [`rs/cors`](https://github.com/rs/cors):

```bash
go get github.com/rs/cors
```

```go
package main

import (
    "net/http"

    "github.com/douglasmai4/kori"
    "github.com/rs/cors"
)

func main() {
    mux := http.NewServeMux()
    kori.POST(mux, "/users", createUser)

    c := cors.New(cors.Options{
        AllowedOrigins: []string{"https://app.example.com"},
        AllowedMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE"},
        AllowedHeaders: []string{"Authorization", "Content-Type"},
    })

    http.ListenAndServe(":8080", c.Handler(mux))
}
```

## Envolva o router, não um grupo

Antes de uma requisição como um `POST` de JSON, o navegador envia um *preflight*: uma requisição `OPTIONS` para o mesmo caminho. Nenhuma rota corresponde a ela, e o [middleware de grupo](/pt-br/core-concepts/groups#middlewares-compartilhados) só roda em rotas encontradas. Passado para `kori.Group`, o middleware de CORS nunca veria o preflight e o navegador bloquearia a chamada.

Em volta do router, ele vê toda requisição:

```bash
curl -i -X OPTIONS http://localhost:8080/users \
  -H "Origin: https://app.example.com" \
  -H "Access-Control-Request-Method: POST"
# HTTP/1.1 204 No Content
# Access-Control-Allow-Origin: https://app.example.com
```

:::caution
CORS não é controle de acesso. Ele só diz aos navegadores quais páginas podem ler uma resposta. Outros clientes o ignoram, então proteja rotas privadas com [autenticação](/pt-br/guides/authentication).
:::
