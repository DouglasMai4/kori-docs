---
title: Migrando para a v1
description: O que mudar em um projeto no Kori v0.7, seja para continuar no Chi ou ir para o net/http.
---

O Kori v1 registra rotas no `http.ServeMux` ou em qualquer router com um método `Handle(pattern, handler)`. O Chi continua funcionando, mas o Kori não depende mais dele. Handlers, chamadas de binding, respostas e construtores de erro continuam iguais, então a maior parte do trabalho está no código que monta as rotas.

```bash
go get github.com/douglasmai4/kori@v1
```

Atualize o `kori/openapi` no mesmo passo, se você o usa. As versões antigas dele escrevem padrões do `net/http`, como `/{$}`, na especificação sem converter, e ainda trazem o Chi e o go-playground/validator para o seu grafo de módulos.

## Continuando no Chi

Mantenha `chi.NewRouter()` e todas as chamadas `kori.GET(r, ...)`. Só muda o código que usava um grupo do Kori como router Chi:

| Antes | Depois |
| --- | --- |
| `func routes(r *kori.Router)` | `func routes(r kori.Router)` |
| `func routes(r chi.Router)` chamada com um grupo | `func routes(r kori.Router)` |
| `api.Use(mw)` | `kori.Group(r, "/api", mw)` ou `kori.With(api, kori.Use(mw))` |
| `api.Get("/x", h)` | `api.Handle("GET /x", http.HandlerFunc(h))` |
| `api.Route("/x", func(r chi.Router) {...})` | `x := kori.Group(api, "/x")` |

Depois rode `go get github.com/go-chi/chi/v5`, para que o Chi seja uma dependência direta do seu projeto. Veja [Usando o Chi](/pt-br/guides/chi).

## Indo para o net/http

| Chi | `net/http` |
| --- | --- |
| `chi.NewRouter()` | `http.NewServeMux()` |
| `chi.URLParam(r, "id")` | `r.PathValue("id")` |
| `r.Get("/x", h)` | `mux.HandleFunc("GET /x", h)` |
| `r.Use(a, b)` | `a(b(mux))` ao iniciar o servidor |
| `/files/*` | `/files/{path...}` |
| `kori.GET(r, "/", home)` | `kori.GET(mux, "/{$}", home)` |

Os dois routers também reconhecem caminhos de formas diferentes. Confira estes pontos antes de trocar:

- **Expressões regulares e segmentos parciais**, como `/{id:[0-9]+}` e `/{id}.json`, não existem no `http.ServeMux`. Valide com `BindPath` ou continue no Chi.
- **Uma barra no final** corresponde a tudo abaixo dela: `/users/` também responde a `/users/42`.
- **`HEAD`** é respondido pelas rotas `GET`. O Chi retorna `405`.
- **Padrões sobrepostos** do mesmo método causam um panic na inicialização quando nenhum é mais específico. `GET /x/logos/{id}` e `GET /x/{id}/members` funcionam no Chi, mas os dois casam com `/x/logos/members`, então o `http.ServeMux` recusa o par. Mude um deles, por exemplo para `GET /logos/{id}`, ou continue no Chi.

## Grupos e middleware

Valem para os dois routers:

- **O middleware de grupo roda só em rotas encontradas.** Antes ele rodava também em respostas `404` e `405` e em requisições de preflight de CORS sob o prefixo. Para esses casos, [envolva o router](/pt-br/guides/cors).
- **A raiz de um grupo**, `/`, atende o prefixo sem barra no final. O Chi também atendia `/users/`.
- **Ordem:** tudo o que está no grupo pai, incluindo options de `kori.With`, roda antes dos middlewares de um grupo aninhado.
- **`kori.GetErrorHandler` não existe mais.** Em middlewares, troque `kori.GetErrorHandler()(w, r, err)` por `kori.HandleError(w, r, err)`, que respeita `kori.OnError`. Se você envolvia o handler padrão, escreva a resposta com [`kori.JSON(w, he.Status, he)`](/pt-br/guides/custom-errors#registrando-erros-inesperados).

## Validação

O validador embutido lê as mesmas tags `validate` e retorna a mesma resposta `422` do go-playground/validator, e seus resultados são testados contra ele. Liste as regras que o seu projeto usa e compare com as [regras suportadas](/pt-br/core-concepts/validation#regras):

```bash
grep -rhoE 'validate:"[^"]*"' --include='*.go' --exclude-dir=vendor . | sort | uniq -c | sort -rn
```

O que muda:

- **Tags inválidas** continuam causando um panic, mas no primeiro binding da struct, mesmo que o campo esteja vazio.
- **Mensagens** são legíveis em todas as regras. Regras como `alpha` retornavam o erro cru do validator.
- **`email`** rejeita partes locais entre aspas (`"a b"@example.com`) e partes do domínio que começam ou terminam com hífen.
- **`field`** no erro ignora uma tag `json:"-"` e usa o nome de `path`, `query`, `header` ou `form`.
- **Sem suporte:** regras `required` que apontam para campos aninhados (`Inner.Field`) e `unique=Field`.

Se você precisa de uma regra que o Kori não tem, continue com o go-playground/validator usando [`kori.SetValidator`](/pt-br/core-concepts/validation#usando-outro-validador).

## Binding, respostas e SSE

- **Números que não cabem no campo** retornam `400`. Antes, `?n=300` em um `int8` chegava ao handler como `44`.
- **`BindMultipart`** preenche campos de arquivo em structs embutidas, que antes eram ignorados.
- **`kori.JSON`** codifica o valor antes de escrever. Se isso falhar, o cliente recebe um `500` em vez de um `200` com corpo quebrado.
- **`SSEWriter.Send`** retorna `kori.ErrInvalidSSEEvent` se `ID` ou `Event` tiver uma quebra de linha.
- **`NewSSEWriter`** não envia mais o header `Connection`, proibido no HTTP/2. Ele mantém um `Cache-Control` definido antes da chamada, e seu único erro é `kori.ErrStreamingNotSupported`: se o cliente já saiu, o primeiro `Send` ou `Ping` retorna o erro.

## OpenAPI

Compare a especificação antes e depois da atualização e gere de novo os clientes criados a partir dela:

- **Formulários** precisam de `Body: openapi.Form(x)` ou `Body: openapi.Multipart(x)`. Sem isso, o corpo é documentado como JSON.
- **`int`** é documentado como `int64`, e maps documentam o tipo dos seus valores.
- **`[]byte` e tipos com `MarshalText`** são documentados como strings, como são enviados. Tipos com `MarshalJSON` e sem campos exportados aceitam qualquer valor.
- **Ponteiros para struct** são documentados como nullable, com `anyOf`, e um campo nullable com `oneof` inclui `null` no `enum`. Os clientes gerados agora veem que esses campos podem ser `null`.
- **Campos de uma resposta** são `required` quando são sempre enviados, ou seja, sem `omitempty` nem `omitzero`. Os clientes gerados deixam de vê-los como opcionais. Uma struct também usada em uma requisição [continua seguindo o `validate`](/pt-br/openapi/schemas#em-respostas).
- **Tipos com o mesmo nome** em pacotes diferentes ganham schemas separados, como `User` e `admin_User`. Antes, o primeiro era usado para os dois.
- **`openapi.Raw(nil)`** documenta uma resposta sem corpo. Antes, um `4xx` ou `5xx` ainda recebia o envelope de erro.
- **Rotas com `NoSecurity`** são documentadas como públicas quando há segurança global.
- **Expressões regulares do Chi e `/*`** não aparecem mais nos caminhos.
