---
title: Kori v0.3
description: Transmita eventos para o navegador com um writer enxuto de Server-Sent Events.
release:
  module: kori
  versions:
    - version: 0.3.0
      date: 2026-06-03
      summary: Server-Sent Events com SSEWriter.
---

## Server-Sent Events

`kori.NewSSEWriter` define os headers de streaming, envia o `200` e devolve um writer que faz flush de cada evento enviado. Ele serve para feeds ao vivo, atualizações de progresso e tokens de LLM:

```go
func progress(w http.ResponseWriter, r *http.Request) error {
    stream, err := kori.NewSSEWriter(w)
    if err != nil {
        return err
    }

    for pct := 0; pct <= 100; pct += 10 {
        if err := stream.SendJSON(map[string]int{"progress": pct}); err != nil {
            return nil // cliente desconectou
        }
        time.Sleep(200 * time.Millisecond)
    }
    return nil
}
```

| Método | Envia |
| --- | --- |
| `SendData(s)` | Um evento de texto |
| `SendJSON(v)` | Um valor codificado em JSON |
| `Send(event)` | Um evento completo, com `ID`, `Event`, `Data` e `Retry` |
| `Ping()` | Um comentário que mantém conexões ociosas abertas através de proxies |

Se o `http.ResponseWriter` não suporta streaming, `NewSSEWriter` retorna `kori.ErrStreamingNotSupported`. Veja [Server-Sent Events](/pt-br/core-concepts/sse) e o [guia de streaming](/pt-br/guides/streaming).

## Atualizando

```bash
go get github.com/douglasmai4/kori@v0.3.0
```

Esta versão só adiciona à API. O código existente continua funcionando como está.
