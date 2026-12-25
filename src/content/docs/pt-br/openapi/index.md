---
title: OpenAPI
---

O `kori/openapi` gera uma especificação OpenAPI 3.1 a partir das mesmas structs Go que você já usa para binding e validação. Ele se conecta ao sistema de [Options](/pt-br/core-concepts/options) do Kori, então documentar uma rota acontece bem ao lado de registrá-la, sem etapa de CLI, sem arquivos YAML mantidos em sincronia à mão, sem schema duplicado entre código e documentação.

Como é construído inteiramente sobre a API pública de `Option`, o módulo vive em seu próprio pacote e o núcleo do Kori não sabe nada sobre ele. A adesão é opcional por rota: rotas sem uma option `spec.Route(...)` simplesmente ficam de fora da especificação.

## Instalação

```bash
go get github.com/douglasmai4/kori/openapi
```

Requer `github.com/douglasmai4/kori` v1 e Go 1.26+. O módulo ainda está na v0: veja [o que pode mudar entre versões](/pt-br/introduction/compatibility#o-módulo-openapi).

## Início rápido

Crie um `Spec`, anexe uma option `spec.Route(...)` a cada rota que quiser documentar e sirva o resultado:

```go
package main

import (
    "net/http"

    "github.com/douglasmai4/kori"
    kopenapi "github.com/douglasmai4/kori/openapi"
)

type Todo struct {
    ID    int    `json:"id"`
    Title string `json:"title"`
    Done  bool   `json:"done"`
}

func main() {
    spec := kopenapi.NewSpec(kopenapi.Config{
        Title:   "Todo API",
        Version: "1.0.0",
    })

    mux := http.NewServeMux()

    kori.GET(mux, "/todos", listTodos,
        spec.Route(kopenapi.RouteConfig{
            Summary: "List todos",
            Tags:    []string{"todos"},
            Responses: map[int]any{
                200: []Todo{},
            },
        }),
    )

    // Sirva a especificação e uma UI interativa
    mux.Handle("GET /openapi.json", spec.JSONHandler())
    mux.Handle("GET /docs", spec.ScalarHandler("/openapi.json"))

    http.ListenAndServe(":8080", mux)
}
```

`spec.Route` retorna uma `kori.Option`, então vai no mesmo slot variádico que `kori.Use`, como último argumento de qualquer `kori.GET`, `kori.POST`, e assim por diante. No momento do registro, ele lê o método e o padrão resolvidos da rota (incluindo qualquer prefixo de [grupo](/pt-br/core-concepts/groups)) e registra uma operação na especificação.

As partes a seguir cobrem o resto do módulo:

- [Documentando Rotas](/pt-br/openapi/routes) - os campos do `RouteConfig` e como params, bodies e respostas se tornam operações.
- [Geração de Schemas](/pt-br/openapi/schemas) - como structs Go e suas tags viram JSON schemas.
- [Segurança](/pt-br/openapi/security) - declarando esquemas de autenticação e aplicando-os globalmente ou por rota.
- [Conferindo nos Testes](/pt-br/openapi/testing) - fazendo seus testes falharem quando um handler e a documentação dele discordam.

## Config

`NewSpec` recebe os metadados do documento no nível superior:

```go
spec := kopenapi.NewSpec(kopenapi.Config{
    Title:       "Todo API",
    Version:     "1.0.0",
    Description: "Uma API de todos simples.",
    Servers: []kopenapi.Server{
        {URL: "https://api.example.com", Description: "Produção"},
        {URL: "http://localhost:8080", Description: "Local"},
    },
})
```

Apenas `Title` e `Version` são exigidos pela especificação OpenAPI; `Description` e `Servers` são opcionais.

## Servindo a especificação

O `Spec` constrói o documento de forma preguiçosa a cada requisição, então qualquer rota registrada, mesmo depois dos handlers estarem conectados, é refletida. Dois handlers o serializam:

```go
mux.Handle("GET /openapi.json", spec.JSONHandler())
mux.Handle("GET /openapi.yaml", spec.YAMLHandler())
```

Ambos são valores `http.HandlerFunc` comuns, então são montados direto no router, sem passar por `kori.GET`: eles não fazem parte da sua API documentada. No Chi, use `r.Get("/openapi.json", spec.JSONHandler())`.

## UI do Scalar

O [Scalar](https://scalar.com) é uma UI de referência de API, como o Swagger UI mas mais rápida e limpa. `ScalarHandler` serve uma página pronta que carrega sua especificação a partir da URL que você passa:

```go
mux.Handle("GET /docs", spec.ScalarHandler("/openapi.json"))
```

O argumento é a URL onde a especificação JSON é servida, não a especificação em si, o Scalar a busca a partir do navegador. Passe um `ScalarOptions` para personalizar a página:

```go
mux.Handle("GET /docs", spec.ScalarHandler("/openapi.json", kopenapi.ScalarOptions{
    Theme:              "purple",
    DarkMode:           true,
    HideModels:         false,
    HideDownloadButton: false,
    DefaultOpenAllTags: true,
    CustomCSS:          "body { background: #111; }",
}))
```

| Opção | Efeito |
| --- | --- |
| `Theme` | `"kori"` por padrão (o tema da marca kori, claro e escuro). Qualquer tema do Scalar (ex.: `"default"`, `"purple"`) substitui o padrão |
| `DarkMode` | Inicia no modo escuro |
| `HideModels` | Oculta a seção de modelos de schema |
| `HideDownloadButton` | Oculta o botão de download da especificação |
| `DefaultOpenAllTags` | Expande todos os grupos de tags por padrão |
| `CustomCSS` | CSS extra injetado na página |

## Rotas não documentadas

O módulo nunca assume o roteamento: ele observa os registros através do ponto de extensão `Option`, em qualquer router que o Kori suporte. Uma rota registrada sem `spec.Route(...)`, ou registrada diretamente no mux, é invisível para a especificação:

```go
mux.HandleFunc("GET /health", healthHandler)        // não documentada
kori.GET(mux, "/todos", listTodos, spec.Route(cfg)) // documentada
```

Isso permite documentar a superfície pública da sua API deixando de fora health checks, endpoints internos e os próprios handlers da especificação.
