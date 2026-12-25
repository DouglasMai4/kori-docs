---
title: Compatibilidade
description: O que não muda durante o Kori v1, o que ainda pode mudar e quais versões recebem correções.
---

O código que compila e funciona com uma versão v1 do Kori continua compilando e funcionando com todas as versões v1 seguintes. É a mesma ideia da [promessa de compatibilidade do Go 1](https://go.dev/doc/go1compat).

Uma mudança incompatível exige uma v2, que tem outro caminho de import (`github.com/douglasmai4/kori/v2`). Ela nunca chega por um `go get -u`.

| Módulo | Versão | Mudanças incompatíveis |
| --- | --- | --- |
| `kori` | v1 | Só na v2 |
| `kori/openapi` | v0 | Só em uma nova versão minor, como a v0.8.0, e listadas nas [notas de versão](/pt-br/release-notes) |

## O que a promessa da v1 cobre

- **A API Go.** Todo nome exportado em `github.com/douglasmai4/kori`, com a sua assinatura. `Router` nunca ganha outro método, então qualquer router que funciona hoje continua funcionando.
- **Tags de struct.** As tags de binding, as [regras de validação](/pt-br/core-concepts/validation#regras) e o que cada uma aceita.
- **Respostas de erro.** Os status que o Kori escolhe e os campos JSON de `HTTPError` e `ValidationDetail`, dos quais os clientes da sua API podem depender.
- **Padrões.** Os [limites de corpo](/pt-br/getting-started/request-binding#limites-de-corpo) e o que o error handler padrão faz.

Recursos novos chegam em versões minor, como a v1.1.0. Versões patch, como a v1.0.1, só trazem correções.

Se algo precisar ser substituído, será marcado como `Deprecated` na documentação Go, com o que usar no lugar, e continuará funcionando até a v2.

## O que ainda pode mudar

- **Bugs.** Um comportamento que contradiz a documentação pode ser corrigido em qualquer versão. As notas de versão descrevem as correções que podem afetar código que funciona.
- **Segurança.** Uma correção de segurança pode precisar quebrar a compatibilidade. É o único motivo para quebrar algo que está documentado.
- **Texto das mensagens.** O `message` dos erros criados pelo Kori pode ser reescrito. No código, use o status, `field`, `tag` e `param`.
- **Campos e métodos novos.** Structs podem ganhar campos e tipos podem ganhar métodos. Escreva literais de struct com o nome dos campos, como em `kori.SSEEvent{Data: "oi"}`.
- **Código fora da API pública.** Isso inclui os pacotes `internal` e os exemplos do repositório.

As regras de roteamento, como qual padrão vence, são do router que você usa: `http.ServeMux` ou Chi.

## O módulo OpenAPI

O `kori/openapi` é um módulo separado, ainda na v0 porque a especificação que ele gera continua sendo refinada. Ele passa para a v1 quando ela se estabilizar.

- **Versões minor** podem mudar a API Go dele e a especificação gerada. As notas de versão dizem o que ajustar.
- **Versões patch** não quebram a API Go dele. Elas só mudam a especificação para corrigir algo documentado errado.

Uma mudança na especificação pode afetar clientes gerados mesmo que o seu código seja o mesmo. Compare a nova com a anterior antes de publicá-la. Uma versão nova do [`openapitest`](/pt-br/openapi/testing) também pode encontrar divergências que antes não via, e fazer falhar um teste que passava.

Para receber só os patches de todas as dependências, incluindo o `kori/openapi`:

```bash
go get -u=patch ./...
```

Você pode atualizar o `kori` dentro da v1 sem atualizar o `kori/openapi`: as versões a partir da v0.7.0 funcionam com todo `kori` v1 posterior. Um `kori/openapi` novo pode precisar de um `kori` mais recente, que o `go get` atualiza para você.

## Versões do Go

O Kori suporta as duas versões principais mais recentes do Go, as mesmas que o [time do Go suporta](https://go.dev/doc/devel/release#policy). Hoje são o Go 1.26 e o 1.27.

A versão mínima só sobe em uma versão minor do Kori, nunca em um patch, e só para uma versão do Go que ainda tem suporte. Isso não é tratado como mudança incompatível.

## Quais versões recebem correções

As correções entram em uma nova versão, a partir da mais recente. Versões minor antigas não recebem patches próprios: como as versões v1 são compatíveis, atualizar é a forma de receber a correção. O Kori v0 não recebe mais correções, então veja [Migrando para a v1](/pt-br/guides/migrating-to-v1).

Se um dia houver uma v2, a v1 continuará recebendo correções de segurança por pelo menos seis meses depois do lançamento dela.

Se uma atualização dentro da v1 quebrar o seu código, [abra uma issue](https://github.com/douglasmai4/kori/issues). Se não for um dos casos acima, é um bug do Kori.
