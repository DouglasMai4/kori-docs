---
title: Instalação
---

## Requisitos

- Go 1.26 ou superior. Veja [quais versões do Go são suportadas](/pt-br/introduction/compatibility#versões-do-go).

## Instalar

O Kori não traz outras dependências:

```bash
go get github.com/douglasmai4/kori
```

## Criar um projeto

```bash
mkdir minha-api && cd minha-api
go mod init minha-api
go get github.com/douglasmai4/kori
```

Crie o `main.go`:

```go
package main

import (
    "net/http"

    "github.com/douglasmai4/kori"
)

func main() {
    mux := http.NewServeMux()

    kori.GET(mux, "/health", func(w http.ResponseWriter, r *http.Request) error {
        return kori.Text(w, http.StatusOK, "ok")
    })

    http.ListenAndServe(":8080", mux)
}
```

Execute:

```bash
go run .
```

```bash
curl http://localhost:8080/health
# ok
```

Já usa um router Chi? Continue com ele e veja [Usando o Chi](/pt-br/guides/chi). Vem do Kori v0? Veja [Migrando para a v1](/pt-br/guides/migrating-to-v1).
