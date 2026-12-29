---
title: Validação
---

O Kori tem um validador embutido e o executa automaticamente como parte do binding. Não há uma etapa de validação separada nem nada para configurar.

Ele lê as mesmas tags `validate` do [`go-playground/validator`](https://github.com/go-playground/validator), e seus resultados são testados contra ele.

## Struct tags

Adicione tags `validate` aos campos para declarar restrições:

```go
type CreateUserInput struct {
    Name  string `json:"name"  validate:"required,min=2,max=100"`
    Email string `json:"email" validate:"required,email"`
    Age   int    `json:"age"   validate:"required,gte=0,lte=130"`
    Role  string `json:"role"  validate:"required,oneof=admin editor viewer"`
}
```

As regras são separadas por vírgula e todas precisam passar. Junte duas com `|` para aceitar qualquer uma delas: `email|e164`.

## Regras

| Regras | Aplicam-se a |
| --- | --- |
| `required` | Qualquer tipo. O valor não pode ser zero: `""`, `0`, `false` ou `nil` |
| `omitempty`, `omitnil` | Qualquer tipo. Pula as regras seguintes se o valor for zero, ou `nil` |
| `min`, `max`, `len`, `gt`, `gte`, `lt`, `lte`, `eq`, `ne` | O valor de números, o tamanho de strings, slices e maps |
| `gt`, `gte`, `lt`, `lte` sem parâmetro | `time.Time`, comparado com o momento atual |
| `oneof=a b 'c d'` | Strings e inteiros. Use aspas em valores com espaços |
| `email`, `url`, `uri`, `http_url`, `uuid`, `uuid3`, `uuid4`, `uuid5`, `ip`, `ipv4`, `ipv6`, `e164`, `datetime=2006-01-02` | Strings e tipos com um método `String` |
| `alpha`, `alphanum`, `numeric`, `number`, `boolean`, `lowercase`, `uppercase`, `contains`, `excludes`, `startswith`, `endswith` | Strings e tipos com um método `String` |
| `unique` | Slices e maps |
| `eqfield`, `nefield`, `gtfield`, `gtefield`, `ltfield`, `ltefield` | Compara com outro campo da mesma struct |
| `required_if`, `required_unless`, `required_with`, `required_with_all`, `required_without`, `required_without_all` | Depende de outros campos da mesma struct |
| `dive`, `keys`, `endkeys` | Slices e maps. As regras depois de `dive` validam cada elemento |

Uma regra desconhecida, ou que não suporta o tipo do campo, causa um panic na primeira vez que a struct passa pelo binding. Um erro de digitação nunca é ignorado em silêncio.

### Listas e structs aninhadas

Structs aninhadas são sempre validadas. Os elementos de um slice ou map só são validados depois de `dive`:

```go
type CreateOrderInput struct {
    Address Address     `json:"address"`                                 // validada
    Items   []OrderItem `json:"items" validate:"required,max=50,dive"`   // cada item é validado
    Tags    []string    `json:"tags"  validate:"max=10,dive,min=2,max=30"` // cada tag tem de 2 a 30 caracteres
}
```

### Regras que dependem de outros campos

Essas regras recebem o nome Go do outro campo, não a tag dele:

```go
type SignupInput struct {
    Password string `json:"password" validate:"required,min=8"`
    Confirm  string `json:"confirm"  validate:"eqfield=Password"`
    Plan     string `json:"plan"     validate:"oneof=free pro"`
    Card     string `json:"card"     validate:"required_if=Plan pro"`
}
```

## Validação automática

Toda função de binding executa a validação após a decodificação. Nenhuma chamada explícita é necessária:

```go
func createUser(w http.ResponseWriter, r *http.Request) error {
    var input CreateUserInput
    if err := kori.BindJSON(r, &input); err != nil {
        return err // 400 em JSON inválido, 422 em falha de validação
    }
    // input é válido aqui
    return kori.JSON(w, http.StatusCreated, input)
}
```

As funções de binding que validam são:

| Função | Decodifica |
|---|---|
| `kori.BindJSON(r, dst)` | Corpo da requisição (JSON) |
| `kori.BindQuery(r, dst)` | Parâmetros de query da URL |
| `kori.BindPath(r, dst)` | Parâmetros de caminho |
| `kori.BindHeader(r, dst)` | Headers HTTP |
| `kori.BindForm(r, dst)` | Valores de formulário (`application/x-www-form-urlencoded`) |
| `kori.BindMultipart(r, dst)` | Dados de formulário multipart |
| `kori.Bind(r, dst)` | Path + query + headers combinados |

## Erros de validação

Quando a validação falha, o Kori retorna `422 Unprocessable Entity` com um corpo estruturado:

```json
{
  "message": "validation failed",
  "details": [
    {
      "field": "email",
      "pointer": "/email",
      "tag": "email",
      "message": "email must be a valid email address"
    },
    {
      "field": "name",
      "pointer": "/name",
      "tag": "min",
      "param": "2",
      "message": "name must be at least 2"
    }
  ]
}
```

Cada entrada corresponde a um `ValidationDetail`:

```go
type ValidationDetail struct {
    Field   string `json:"field"`
    Pointer string `json:"pointer,omitempty"`
    Tag     string `json:"tag"`
    Param   string `json:"param,omitempty"`
    Message string `json:"message"`
}
```

## Nomes de campos nos erros

Ao reportar erros, os nomes dos campos são resolvidos a partir da tag de binding da struct — não do nome do campo Go:

```go
type Query struct {
    PageSize int `query:"page_size" validate:"min=1,max=100"`
}
```

Uma falha de validação em `PageSize` reporta `"field": "page_size"`, não `"field": "PageSize"`. As tags são verificadas nesta ordem: `json`, `query`, `path`, `header`, `form`.

## Localizando campos aninhados

`field` é só o nome do campo. Em corpos JSON, `pointer` diz onde ele está, como um [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901) (RFC 6901). Ele diferencia os itens de uma lista e campos com o mesmo nome:

```json
{ "field": "quantity", "pointer": "/items/1/quantity", "tag": "min", "param": "1", "message": "quantity must be at least 1" }
{ "field": "city", "pointer": "/shipping/city", "tag": "required", "message": "city is required" }
```

Só o `BindJSON` o preenche. Campos que não fazem parte do JSON, com `json:"-"`, e erros de um validador definido com `kori.SetValidator` não têm pointer, a menos que você o preencha.

## Validação durante o binding

Binding e validação compartilham a mesma struct. As tags de decodificação (`json`, `query`, `path`, `header`, `form`) e as tags de validação (`validate`) ficam no mesmo campo:

```go
type ListTodosParams struct {
    Completed *bool  `query:"completed"`
    Search    string `query:"search"    validate:"omitempty,max=100"`
    Page      int    `query:"page"      validate:"omitempty,min=1"`
    PageSize  int    `query:"page_size" validate:"omitempty,min=1,max=100"`
}

func listTodos(w http.ResponseWriter, r *http.Request) error {
    var q ListTodosParams
    if err := kori.BindQuery(r, &q); err != nil {
        return err
    }
    // q está decodificado e validado
    return kori.JSON(w, http.StatusOK, results)
}
```

Parâmetros de caminho funcionam da mesma forma:

```go
type PathID struct {
    ID int `path:"id" validate:"required,min=1"`
}

func getTodo(w http.ResponseWriter, r *http.Request) error {
    var p PathID
    if err := kori.BindPath(r, &p); err != nil {
        return err
    }
    // p.ID é um int, decodificado da URL e validado
    return kori.JSON(w, http.StatusOK, todo)
}
```

## Usando outro validador

Se você precisa de uma regra que o Kori não tem, `kori.SetValidator` substitui o validador embutido em toda função `Bind*`. A função recebe o destino do binding e o erro dela é retornado como está, então retorne um `*HTTPError` para controlar a resposta:

```go
validate := validator.New(validator.WithRequiredStructEnabled())

kori.SetValidator(func(v any) error {
    if err := validate.Struct(v); err != nil {
        return kori.UnprocessableEntity("validation failed", err.Error())
    }
    return nil
})
```

O [exemplo `validator`](https://github.com/douglasmai4/kori/tree/main/examples/validator) mostra como manter o mesmo formato de `details` com o `go-playground/validator`.
