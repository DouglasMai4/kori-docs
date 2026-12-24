---
title: Kori v0.4
description: Formulários HTML e upload de arquivos, com binding e validação como qualquer outra entrada.
release:
  module: kori
  versions:
    - version: 0.4.0
      date: 2026-06-04
      summary: BindForm e BindMultipart leem formulários HTML e upload de arquivos.
    - version: 0.4.1
      date: 2026-07-10
      summary: Um caminho vazio funciona como rota índice de um grupo.
---

## Formulários com `BindForm`

`kori.BindForm` decodifica um formulário URL-encoded em uma struct com tags `form` e a valida:

```go
type ContactInput struct {
    Name      string `form:"name"    validate:"required,min=2"`
    Email     string `form:"email"   validate:"required,email"`
    Subscribe bool   `form:"subscribe"`
}

func contact(w http.ResponseWriter, r *http.Request) error {
    var in ContactInput
    if err := kori.BindForm(r, &in); err != nil {
        return err
    }
    return kori.NoContent(w)
}
```

## Upload de arquivos com `BindMultipart`

`kori.BindMultipart` lê valores e arquivos do mesmo formulário. Use `*multipart.FileHeader` para um arquivo e um slice para vários:

```go
type GalleryInput struct {
    Title  string                  `form:"title"  validate:"required"`
    Cover  *multipart.FileHeader   `form:"cover"  validate:"required"`
    Photos []*multipart.FileHeader `form:"photos"`
}
```

Até 32 MB do formulário ficam em memória durante a leitura. Mude isso com `kori.SetMaxMultipartMemory`. O [guia de upload de arquivos](/pt-br/guides/file-uploads) tem um handler completo.

## v0.4.1

- Registrar a rota índice de um grupo com `""` não causa mais panic. `""` e `"/"` agora significam a mesma coisa.
- O `RouteInfo.Pattern` dessa rota não termina mais em barra: `/api/users`, e não `/api/users/`. As requisições continuam sendo atendidas nos dois caminhos.
- Dois erros de digitação em mensagens de erro do binding foram corrigidos.

```go
users := kori.Group(r, "/users")
kori.GET(users, "", listUsers) // igual a "/"
```

## Atualizando

```bash
go get github.com/douglasmai4/kori@v0.4.1
```

Se você tem uma option que compara `RouteInfo.Pattern`, remova a barra final das rotas índice de grupos.
