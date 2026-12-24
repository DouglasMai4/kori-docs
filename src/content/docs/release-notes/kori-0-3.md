---
title: Kori v0.3
description: Stream events to the browser with a small Server-Sent Events writer.
release:
  module: kori
  versions:
    - version: 0.3.0
      date: 2026-06-03
      summary: Server-Sent Events with SSEWriter.
---

## Server-Sent Events

`kori.NewSSEWriter` sets the streaming headers, sends the `200` and gives you a writer that flushes each event as it is sent. It suits live feeds, progress updates and LLM tokens:

```go
func progress(w http.ResponseWriter, r *http.Request) error {
    stream, err := kori.NewSSEWriter(w)
    if err != nil {
        return err
    }

    for pct := 0; pct <= 100; pct += 10 {
        if err := stream.SendJSON(map[string]int{"progress": pct}); err != nil {
            return nil // client disconnected
        }
        time.Sleep(200 * time.Millisecond)
    }
    return nil
}
```

| Method | Sends |
| --- | --- |
| `SendData(s)` | A text event |
| `SendJSON(v)` | A value encoded as JSON |
| `Send(event)` | A full event, with `ID`, `Event`, `Data` and `Retry` |
| `Ping()` | A comment that keeps idle connections open through proxies |

If the `http.ResponseWriter` cannot stream, `NewSSEWriter` returns `kori.ErrStreamingNotSupported`. See [Server-Sent Events](/core-concepts/sse) and the [streaming guide](/guides/streaming).

## Upgrading

```bash
go get github.com/douglasmai4/kori@v0.3.0
```

This version only adds to the API. Existing code keeps working as it is.
