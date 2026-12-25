---
title: OpenAPI v0.7
description: Formulários e upload de arquivos são documentados corretamente, tipos com o mesmo nome não colidem mais, e o módulo funciona com o Kori v1.
release:
  module: openapi
  versions:
    - version: 0.7.0
      date: 2026-12-25
      summary: Suporte ao Kori v1, testes que conferem a documentação, corpos de formulário e upload de arquivos.
---

## Formulários e upload de arquivos

Todo corpo era documentado como JSON. Envolva-o em `Form` ou `Multipart` de acordo com `kori.BindForm` ou `kori.BindMultipart`:

```go
kori.POST(mux, "/avatar", uploadAvatar, spec.Route(kopenapi.RouteConfig{
    Body: kopenapi.Multipart(AvatarUpload{}),
}))
```

Campos de arquivo viram conteúdo binário, então a página de referência da API pode oferecer um seletor de arquivos. Mais em [formulários e upload de arquivos](/pt-br/openapi/routes#formulários-e-upload-de-arquivos).

## Testes que conferem a documentação

O novo pacote `openapitest` compara o que um handler lê e responde com o `RouteConfig` dele, usando as requisições que seus testes já fazem:

```go
api := openapitest.Check(t, spec, mux)
api.ServeHTTP(rec, req) // o teste falha se o handler e a documentação discordam
```

Veja em [Conferindo nos Testes](/pt-br/openapi/testing) o que ele compara e o que não enxerga.

## Schemas mais precisos

- Tipos com o mesmo nome em pacotes diferentes ganham schemas separados, como `User` e `admin_User`. Antes, o primeiro era usado para os dois.
- Maps documentam o tipo dos seus valores, e `int` é documentado como `int64`.
- `[]byte` e tipos com `MarshalText` são documentados como strings, como são enviados.
- Os campos que uma resposta sempre envia são [`required`](/pt-br/openapi/schemas#em-respostas), então os clientes gerados não os veem como opcionais.
- Um ponteiro para struct é documentado como [nullable](/pt-br/openapi/schemas#obrigatório-e-nullable), e `null` faz parte do `enum` de um campo nullable.
- `min`, `max` e `unique` em um slice viram `minItems`, `maxItems` e `uniqueItems`, e as regras depois de `dive` se aplicam aos itens.
- `datetime` segue o seu layout: `2006-01-02` é documentado como `date`.

## Correções

- Uma rota com `NoSecurity` é documentada como pública quando há segurança global.
- `Raw(nil)` documenta um `4xx` ou `5xx` sem corpo, em vez de adicionar o [envelope de erro](/pt-br/openapi/envelopes#ficando-de-fora).
- Expressões regulares do Chi e `/*` não vazam mais para os [caminhos](/pt-br/openapi/routes#caminhos) documentados.

## Atualizando

```bash
go get github.com/douglasmai4/kori/openapi@v0.7.0
```

Esta versão requer o `kori` v1, então siga antes [Migrando para a v1](/pt-br/guides/migrating-to-v1). A especificação gerada muda mesmo que o seu código não mude: compare com a anterior e gere de novo os clientes criados a partir dela.
