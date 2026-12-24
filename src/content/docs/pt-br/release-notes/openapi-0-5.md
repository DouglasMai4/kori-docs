---
title: OpenAPI v0.5
description: A página de referência da API ganha um visual próprio do Kori, nos modos claro e escuro.
release:
  module: openapi
  versions:
    - version: 0.5.0
      date: 2026-11-22
      summary: A página do Scalar usa o novo tema Kori por padrão.
---

## O tema Kori

`ScalarHandler` agora serve uma página com o estilo deste site: a mesma paleta azul nos modos claro e escuro, Geist para texto, Geist Mono para código, e exemplos sempre em janelas de código escuras. Não há nada para configurar:

```go
r.Get("/docs", spec.ScalarHandler("/openapi.json"))
```

## Seus próprios ajustes

`CustomCSS` agora é aplicado depois do tema, então pode sobrescrever qualquer variável `--scalar-*`:

```go
r.Get("/docs", spec.ScalarHandler("/openapi.json", kopenapi.ScalarOptions{
    CustomCSS: ":root { --scalar-radius: 4px; }",
}))
```

Todas as opções estão em [UI do Scalar](/pt-br/openapi#ui-do-scalar).

## Atualizando

```bash
go get github.com/douglasmai4/kori/openapi@v0.5.0
```

O visual da sua página de documentação muda se você nunca definiu um `Theme`. Para manter o anterior, peça-o pelo nome:

```go
r.Get("/docs", spec.ScalarHandler("/openapi.json", kopenapi.ScalarOptions{
    Theme: "default",
}))
```
