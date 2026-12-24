---
title: Comparação
---

Esta página ajuda você a entender onde o Kori se encaixa em relação às ferramentas que você já pode conhecer.

## Comparação de features

| Feature                                                 | net/http | Chi |           Kori           |
| ------------------------------------------------------- | :------: | :-: | :----------------------: |
| Roteamento                                              |    ✓     |  ✓  |            ✓             |
| Middleware                                              |    ✓     |  ✓  |            ✓             |
| Middleware por rota                                     |          |  ✓  |            ✓             |
| Handlers com retorno de erro                            |          |     |            ✓             |
| Binding de requisição (JSON, query, path, header, form) |          |     |            ✓             |
| Validação automática de entrada                         |          |     |            ✓             |
| Respostas de erro estruturadas                          |          |     |            ✓             |
| Helpers de resposta                                     |          |     |            ✓             |
| Geração de spec OpenAPI 3.1                             |          |     | ✓ _(via `kori/openapi`)_ |
| Suporte a SSE                                           |          |     |            ✓             |

O Kori não roteia requisições por conta própria: ele registra seus handlers no `http.ServeMux` ou no [Chi](/pt-br/guides/chi) e adiciona a camada acima: grupos, binding, validação, tratamento de erros e escrita de respostas.

## Kori vs. frameworks full-stack

Muitos frameworks HTTP em Go substituem a assinatura de handler do `net/http`. O Kori a mantém e adiciona um valor de retorno.

| Solução                                 | O handler recebe                       | Tipo `Context` próprio |
| --------------------------------------- | -------------------------------------- | :--------------------: |
| [Gin](https://github.com/gin-gonic/gin) | `*gin.Context`                         |          Sim           |
| [Echo](https://echo.labstack.com)       | O `Context` do Echo                    |          Sim           |
| [Fiber](https://gofiber.io)             | O `Ctx` do Fiber                       |          Sim           |
| [Chi](https://github.com/go-chi/chi)    | `http.ResponseWriter`, `*http.Request` |          Não           |
| **Kori**                                | `http.ResponseWriter`, `*http.Request` |        **Não**         |

Gin, Echo e Fiber fornecem seus próprios tipos `Context`, suas próprias assinaturas de handler e seus próprios ecossistemas de middleware. Migrar para eles significa reescrever handlers e migrar middlewares.

Handlers Kori são handlers `net/http` padrão com um valor de retorno a mais. Qualquer middleware, test helper ou ferramenta que funciona com `http.Handler` continua funcionando sem alterações.

## Quando escolher o Kori

**O Kori é uma boa escolha se você:**

- Já usa `net/http` ou Chi e quer reduzir o boilerplate dos handlers
- Quer handlers com retorno de erro sem adotar um framework completo
- Precisa de binding e validação de requisição sem um tipo de contexto customizado
- Quer geração de spec OpenAPI que vive ao lado das suas rotas
- Prefere manter compatibilidade com `net/http` em toda a stack

**O Kori pode não ser a escolha certa se você:**

- Precisa de recursos como templating embutido, gerenciamento de sessão ou suporte a WebSocket (use outros pacotes diretamente)
- Está começando do zero e prefere um framework full-stack opinativo
- Trabalha em uma codebase onde Gin, Echo ou Fiber já é o padrão

## Adote um handler por vez

Handlers Kori e `http.Handler`s comuns dividem o mesmo router, então você pode converter um handler, manter os outros e nunca migrar a aplicação inteira de uma vez.
