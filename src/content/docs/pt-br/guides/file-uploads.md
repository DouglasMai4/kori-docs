---
title: Upload de arquivos
description: Aceite uploads multipart com BindMultipart, valide-os e armazene arquivos com segurança.
---

`BindMultipart` decodifica campos de texto e arquivos de uma requisição `multipart/form-data` em uma única struct e a valida na mesma chamada.

## Declarando a entrada

Campos de arquivo usam `*multipart.FileHeader` para um arquivo ou `[]*multipart.FileHeader` para vários. Campos de texto usam a tag `form`, como no `BindForm`:

```go
type ProfileInput struct {
    DisplayName string                `form:"display_name" validate:"required,min=2,max=50"`
    Bio         string                `form:"bio" validate:"max=500"`
    Avatar      *multipart.FileHeader `form:"avatar" validate:"required"`
}

type GalleryInput struct {
    Title  string                  `form:"title" validate:"required"`
    Tags   []string                `form:"tags" validate:"required,min=1,dive,min=2"`
    Photos []*multipart.FileHeader `form:"photos" validate:"required,min=1"`
}
```

## O handler

```go
func updateProfile(w http.ResponseWriter, r *http.Request) error {
    var in ProfileInput
    if err := kori.BindMultipart(r, &in); err != nil {
        return err // 400 em formulário malformado, 413 acima do limite, 422 na validação
    }

    if in.Avatar.Size > 2<<20 {
        return kori.UnprocessableEntity("avatar must be 2 MB or smaller")
    }

    ct := in.Avatar.Header.Get("Content-Type")
    if ct != "image/png" && ct != "image/jpeg" {
        return kori.UnprocessableEntity("avatar must be PNG or JPEG")
    }

    path, err := store(in.Avatar)
    if err != nil {
        return err // vira um 500 genérico
    }

    return kori.JSON(w, http.StatusOK, map[string]string{"avatar": path})
}
```

## Armazenando o arquivo

Abra o header, nunca confie no nome de arquivo do cliente e copie para um nome que você controla:

```go
func store(fh *multipart.FileHeader) (string, error) {
    src, err := fh.Open()
    if err != nil {
        return "", err
    }
    defer src.Close()

    name := uuid.NewString() + filepath.Ext(fh.Filename)
    dst, err := os.Create(filepath.Join("uploads", name))
    if err != nil {
        return "", err
    }
    defer dst.Close()

    _, err = io.Copy(dst, src)
    return "/uploads/" + name, err
}
```

## Limites

Corpos multipart não têm limite de tamanho por padrão. Defina um na rota de upload com `kori.MaxBodyBytes`, que soma campos de texto e arquivos. Uma requisição maior retorna `413`:

```go
kori.POST(mux, "/profile", updateProfile, kori.MaxBodyBytes(5<<20)) // 5 MB
```

O parsing mantém até 32 MB em memória e grava o restante em arquivos temporários. Reduza esse valor com `kori.MaxMultipartMemory` quando muitos uploads acontecem ao mesmo tempo:

```go
uploads := kori.With(mux,
    kori.MaxBodyBytes(100<<20),
    kori.MaxMultipartMemory(8<<20),
)
```

:::note
`SetMaxBodyBytes`, o padrão do processo inteiro, só se aplica ao `BindJSON`.
:::
