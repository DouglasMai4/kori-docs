---
title: OpenAPI v0.4
description: Datas, URLs, IPs e UUIDs são documentados da forma como aparecem no JSON.
release:
  module: openapi
  versions:
    - version: 0.4.0
      date: 2026-06-09
      summary: Schemas corretos para datas, URLs, IPs, UUIDs e JSON bruto.
    - version: 0.4.1
      date: 2026-07-13
      summary: Rotas índice de grupos são documentadas sem a barra final.
    - version: 0.4.2
      date: 2026-07-19
      summary: Campos de structs embutidas não exportadas aparecem na especificação.
    - version: 0.4.3
      date: 2026-07-22
      summary: Tipos genéricos com slices não geram mais referências inválidas.
    - version: 0.4.4
      date: 2026-10-21
      summary: Listas e objetos únicos em tipos genéricos ganham schemas separados.
---

## Schemas que correspondem ao JSON

Alguns tipos Go são structs ou slices de bytes em memória e strings simples no JSON. A especificação agora descreve o que o cliente recebe de fato:

| Tipo Go | Schema |
| --- | --- |
| `time.Time` | `string`, `date-time` |
| `*time.Time` | `string` ou `null`, `date-time` |
| `url.URL` | `string`, `uri` |
| `net.IP` | `string`, `ipv4` |
| `uuid.UUID` (`github.com/google/uuid`) | `string`, `uuid` |
| `json.RawMessage` | Qualquer valor |

Veja o mapeamento completo em [tipos](/pt-br/openapi/schemas#tipos).

## v0.4.1

A rota índice de um grupo é documentada como `/api/users`, e não `/api/users/`. Esta versão exige `kori` v0.4.1 ou mais recente.

## v0.4.2

Campos exportados que vêm de uma struct embutida não exportada agora aparecem em parâmetros e schemas. Antes eles ficavam de fora da especificação:

```go
type pagination struct {
    Limit int `query:"limit"`
}

type ListParams struct {
    pagination // "limit" agora é documentado
}
```

## v0.4.3

Um tipo genérico com um slice como argumento, como `Paginated[[]user.Response]`, podia gerar uma referência com `/` no nome. O Scalar então mostrava o corpo da resposta como `null`. O nome não inclui mais o caminho do pacote.

## v0.4.4

`Wrap[Item]` e `Wrap[[]Item]` compartilhavam o mesmo nome de schema, então uma lista podia ser documentada como um único objeto. Os nomes agora preservam o formato do tipo:

| Tipo | v0.4.3 | v0.4.4 |
| --- | --- | --- |
| `Wrap[Item]` | `Wrap_Item` | `Wrap_Item` |
| `Wrap[[]Item]` | `Wrap_Item` | `Wrap_ListItem` |

Arrays de tamanho fixo (`[3]int`) também passam a ser documentados como arrays, e não como strings.

## Atualizando

```bash
go get github.com/douglasmai4/kori/openapi@v0.4.4
```

Se você gera clientes a partir da especificação, gere-os de novo: os nomes de schema de tipos genéricos com slices mudaram na v0.4.4.
