---
title: OpenAPI v0.3
description: Documente como os clientes se autenticam, para a API inteira ou rota por rota.
release:
  module: openapi
  versions:
    - version: 0.3.0
      date: 2026-06-02
      summary: Esquemas de segurança para bearer token, API key, OAuth2 e outros.
    - version: 0.3.1
      date: 2026-06-09
      summary: Tipos de resposta genéricos ganham nomes de schema válidos.
---

## Esquemas de segurança

Registre como os clientes se autenticam e diga onde isso se aplica. A página de referência da API mostra a informação em cada rota:

```go
spec.AddSecurityScheme("bearer", kopenapi.BearerAuth("JWT"))
spec.SetGlobalSecurity(kopenapi.Require("bearer"))

kori.POST(r, "/login", login, spec.Route(kopenapi.RouteConfig{
    Summary:    "Log in",
    NoSecurity: true, // rota pública
}))
```

Há construtores para `BearerAuth`, `BasicAuth`, `APIKeyAuth`, `OAuth2` e `OpenIDConnect`. Defina `Security` em uma rota para substituir o requisito global. Isso só documenta a API; a verificação em si continua sendo trabalho do seu middleware. Veja [Segurança](/pt-br/openapi/security).

## v0.3.1

Uma resposta genérica como `SuccessResponse[HomeResponse]` tinha colchetes no nome do schema, o que o OpenAPI não permite. Scalar e Swagger UI mostravam o corpo como `null`. O nome agora é `SuccessResponse_HomeResponse`.

## Atualizando

```bash
go get github.com/douglasmai4/kori/openapi@v0.3.1
```

Se você gera clientes a partir da especificação, gere-os de novo: os nomes de schema de tipos genéricos mudaram na v0.3.1.
