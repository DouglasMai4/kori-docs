---
title: Kori v1.0
description: O Kori roda sobre o net/http sem dependências, valida por conta própria e deixa cada router ter seu formato de erro e seus limites.
release:
  module: kori
  versions:
    - version: 1.0.0
      date: 2026-12-25
      summary: Rotas no http.ServeMux, validador embutido, nenhuma dependência, e erros e limites por router.
---

## Rotas no net/http

O Kori agora registra rotas no `http.ServeMux` padrão. Os parâmetros de path vêm de `r.PathValue`:

```go
mux := http.NewServeMux()

api := kori.Group(mux, "/api")
kori.GET(api, "/users/{id}", getUser)

http.ListenAndServe(":8080", mux)
```

O Chi continua funcionando: passe um router Chi no mesmo lugar. O que mudou é que o Kori não depende mais dele, e que um [grupo do Kori não é mais um router Chi](/pt-br/guides/chi#grupos).

## Um validador embutido

As mesmas tags `validate` agora são lidas pelo validador do próprio Kori, testado contra o go-playground/validator. Sem o Chi e o validator, o módulo principal não tem **nenhuma dependência**.

Uma regra escrita errada causa um panic no primeiro binding da struct, mesmo com o campo vazio, e toda regra tem uma mensagem legível. Para uma regra que o Kori não tem, conecte outro validador com [`kori.SetValidator`](/pt-br/core-concepts/validation#usando-outro-validador).

## Erros e limites por router

O formato de erro e os limites de corpo eram globais. Agora cada router, grupo ou rota pode ter os seus:

```go
api := kori.With(mux, kori.OnError(writeAPIError), kori.MaxBodyBytes(1<<20))
web := kori.With(mux, kori.OnError(renderErrorPage))

kori.POST(api, "/avatar", uploadAvatar, kori.MaxBodyBytes(20<<20)) // 20 MB aqui
```

- `kori.OnError` e `kori.MaxBodyBytes` são descritos em [Respostas de erro customizadas](/pt-br/guides/custom-errors#um-formato-por-router) e [Limites de corpo](/pt-br/getting-started/request-binding#limites-de-corpo). `MaxBodyBytes` cobre também formulários e upload de arquivos.
- `kori.HandleError` escreve um erro de um middleware no formato da rota atual. Ele substitui `kori.GetErrorHandler`, que foi removido.
- `kori.MuxErrors` dá às respostas `404` e `405` do próprio router [o mesmo formato](/pt-br/getting-started/error-handling#rotas-não-encontradas).

## Correções

- Um número que não cabe no campo retorna `400`. Antes, `?n=300` em um `int8` chegava ao handler como `44`.
- `BindMultipart` preenche campos de arquivo em structs embutidas.
- `kori.JSON` retorna um `500` quando o valor não pode ser codificado, em vez de um `200` com corpo quebrado.
- `NewSSEWriter` funciona atrás de middlewares que envolvem o response writer, e um evento com quebra de linha no `ID` ou no nome é rejeitado. Ele mantém o `Cache-Control` que você definir, e um cliente que sai cedo não chega mais ao tratador de erros.

## Atualizando

```bash
go get github.com/douglasmai4/kori@v1.0.0
```

Esta versão tem mudanças incompatíveis. [Migrando para a v1](/pt-br/guides/migrating-to-v1) lista cada uma com o que usar no lugar. Se você usa o módulo OpenAPI, atualize-o [no mesmo passo](/pt-br/release-notes/openapi-0-7).
