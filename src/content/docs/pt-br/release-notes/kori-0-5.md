---
title: Kori v0.5
description: Escolha o tamanho máximo do corpo JSON e receba o status certo quando ele é excedido.
release:
  module: kori
  versions:
    - version: 0.5.0
      date: 2026-07-13
      summary: O limite do corpo JSON é configurável, e corpos maiores retornam 413.
---

## Um limite de corpo configurável

`BindJSON` sempre parava de ler em 4 MB. Esse continua sendo o padrão, e `kori.SetMaxBodyBytes` agora permite mudá-lo. O limite é global, então defina-o uma vez na inicialização:

```go
func main() {
    kori.SetMaxBodyBytes(10 << 20) // 10 MB
    // ...
}
```

Ele segue o mesmo formato de `kori.SetMaxMultipartMemory`, que controla a memória usada para ler formulários multipart.

## `413` em vez de um `400` enganoso

Um corpo acima do limite era cortado no meio e depois falhava no parse, então o cliente recebia que o JSON era inválido. Agora ele recebe o motivo real:

| Corpo acima do limite | v0.4 | v0.5 |
| --- | --- | --- |
| Status | `400` | `413` |
| Mensagem | "invalid JSON body" | "request body too large" |

## Atualizando

```bash
go get github.com/douglasmai4/kori@v0.5.0
```

Se um cliente ou teste espera `400` para corpos grandes demais, troque para `413`.
