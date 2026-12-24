---
title: Kori v0.7
description: O binding agora lê datas, IPs, UUIDs e qualquer outro tipo que saiba se converter a partir de texto.
release:
  module: kori
  versions:
    - version: 0.7.0
      date: 2026-12-12
      summary: O binding lê datas, IPs, UUIDs e structs embutidas, e avisa quando o destino é inválido.
---

## Datas, IPs e UUIDs no binding

Toda função `Bind*` que lê valores em texto agora aceita tipos que implementam `encoding.TextUnmarshaler`. Isso cobre `time.Time` (RFC 3339), `netip.Addr`, `net.IP`, os pacotes de UUID mais comuns e os seus próprios tipos. Ponteiros também funcionam, assim como slices em queries e formulários.

```go
type ListEventsParams struct {
    From   time.Time    `query:"from"   validate:"required"`
    Until  *time.Time   `query:"until"`
    Source []netip.Addr `query:"source"`
}

func listEvents(w http.ResponseWriter, r *http.Request) error {
    var p ListEventsParams
    if err := kori.BindQuery(r, &p); err != nil {
        return err
    }
    return kori.JSON(w, http.StatusOK, p)
}
```

Isso também corrige um bug confuso. Um query parameter `time.Time` era ignorado, então `validate:"required"` falhava mesmo quando o cliente enviava o valor:

| `GET /events?from=...` | v0.6 | v0.7 |
| --- | --- | --- |
| `2026-12-01T00:00:00Z` | `422`, "from is required" | `200` |
| `yesterday` | `422`, "from is required" | `400`, "invalid query param: from" |

Veja a lista completa em [tipos suportados](/pt-br/getting-started/request-binding#tipos-suportados).

## Structs embutidas

Os campos de structs embutidas agora são preenchidos, então parâmetros compartilhados podem ficar em um só lugar. O módulo OpenAPI já os documentava assim.

```go
type Pagination struct {
    Page  int `query:"page"  validate:"omitempty,min=1"`
    Limit int `query:"limit" validate:"omitempty,max=100"`
}

type ListUsersParams struct {
    Pagination
    Search string `query:"q"`
}
```

## Um erro claro para destino inválido

Passar qualquer coisa que não seja um ponteiro não nulo para uma struct agora retorna `kori.ErrInvalidBindTarget`. Esquecer o `&` parecia um erro do cliente, com `400` ou `422`.

```go
kori.BindJSON(r, input)  // kori.ErrInvalidBindTarget
kori.BindJSON(r, &input) // correto
```

## Atualizando

```bash
go get github.com/douglasmai4/kori@v0.7.0
```

- Uma chamada `Bind*` com destino inválido agora termina em `500` com o tratador de erros padrão, porque o bug está no código do servidor.
- Campos de data, IP e UUID que eram ignorados agora são lidos, então um valor malformado retorna `400`.
- Campos com tag em structs embutidas agora são preenchidos a partir da requisição.
