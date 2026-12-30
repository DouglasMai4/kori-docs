---
title: Geração de Schemas
---

Toda struct que você passa para `Body`, `Responses` ou `Params` é convertida em um schema OpenAPI por reflexão. Structs nomeadas são registradas uma vez sob `#/components/schemas/` e referenciadas por `$ref` onde quer que apareçam, então um `Todo` usado em três respostas é descrito uma única vez e compartilhado.

```go
type Todo struct {
    ID        int       `json:"id"         doc:"Unique identifier"  example:"1"`
    Title     string    `json:"title"      doc:"Title of the task"  example:"Buy milk"`
    Done      bool      `json:"done"       doc:"Whether completed"  example:"false"`
    Priority  string    `json:"priority"   validate:"oneof=low medium high"`
    CreatedAt time.Time `json:"created_at"`
}
```

## Tags de struct

As mesmas tags que você escreve para binding e validação orientam o schema você não anota os tipos duas vezes:

| Tag | Efeito |
| --- | --- |
| `json` | Nome da propriedade no schema. `json:"-"` omite o campo. |
| `validate` | Enriquece o schema com restrições e `format` (veja abaixo). |
| `doc` | Define a `description` da propriedade. |
| `example` | Define o `example` da propriedade, convertido para o tipo do campo (veja abaixo). |

### Exemplos de listas e mapas

Separe os valores de uma lista com vírgulas. Use JSON quando um valor tiver vírgula, e em mapas e listas de structs:

```go
type Me struct {
    Roles   []string       `json:"roles"   example:"student,teacher"`
    Streets []string       `json:"streets" example:"[\"Main St, 10\"]"`
    Limits  map[string]int `json:"limits"  example:"{\"uploads\":10}"`
}
```

## Validação → schema

A reflexão lê cada regra `validate` e traduz as que têm equivalente no JSON schema. Regras de comprimento e faixa se aplicam de forma diferente a strings, números e slices:

| tag validate | Saída no schema |
| --- | --- |
| `required` | Campo adicionado ao array `required` do schema, [em requisições](#em-respostas) |
| `min=3`, `gte=3` (string) | `minLength: 3` |
| `max=100`, `lte=100` (string) | `maxLength: 100` |
| `min=1`, `gte=1` (numérico) | `minimum: 1` |
| `max=100`, `lte=100` (numérico) | `maximum: 100` |
| `gt=0` (numérico) | `exclusiveMinimum: 0` |
| `lt=100` (numérico) | `exclusiveMaximum: 100` |
| `len=10` (string) | `minLength: 10, maxLength: 10` |
| `min=1,max=10` (slice) | `minItems: 1, maxItems: 10` |
| `unique` (slice) | `uniqueItems: true` |
| `dive,max=30` | As regras depois de `dive` se aplicam a `items` |
| `email` | `format: email` |
| `uuid`, `uuid3`, `uuid4`, `uuid5` | `format: uuid` |
| `url`, `uri`, `http_url` | `format: uri` |
| `ipv4`, `ipv6` | `format: ipv4`, `format: ipv6` |
| `datetime=2006-01-02` | `format: date` |
| `datetime=2006-01-02T15:04:05Z07:00` | `format: date-time` |
| `oneof=a b c` | `enum: ["a", "b", "c"]` |

Regras sem equivalente, como `eqfield`, ficam fora da especificação. O Kori continua validando-as.

## Obrigatório e nullable

Em uma requisição, um campo é `required` quando sua tag `validate` contém `required` **e** não é um ponteiro. Campos ponteiro são o oposto: são tratados como nullable (seu tipo vira `["type", "null"]` no OpenAPI 3.1) e são excluídos de `required`. Isso espelha como o Kori vincula campos opcionais, onde um `*string` distingue "ausente" de "vazio":

```go
type UpdateTodoBody struct {
    Title    *string `json:"title"    validate:"omitempty,min=1,max=200"` // nullable, opcional
    Done     *bool   `json:"done"`                                        // nullable, opcional
    Priority string  `json:"priority" validate:"required,oneof=low medium high"` // obrigatório
}
```

Um ponteiro para struct é documentado como uma referência ou `null`, para que os clientes gerados saibam que ele pode não vir:

```json
"deadline": { "anyOf": [{ "$ref": "#/components/schemas/Deadline" }, { "type": "null" }] }
```

Em `[]*T` e `map[string]*T`, quando `T` é uma struct, os itens são documentados como `T`, nunca `null`.

### Em respostas

O significado de `required` depende de onde a struct é usada:

| Struct usada em | Campos obrigatórios |
| --- | --- |
| Só respostas | Os que são sempre enviados: todo campo sem `omitempty` nem `omitzero` |
| Alguma requisição, mesmo que uma resposta também a use | Os que têm `validate:"required"` |

```go
type Todo struct {
    ID       int       `json:"id"`             // obrigatório
    Deadline *Deadline `json:"deadline"`       // obrigatório, pode ser null
    Note     string    `json:"note,omitempty"` // opcional
}
```

Para documentar exatamente o que uma resposta envia, não reutilize a struct dela como corpo de requisição. Tipos com um método `MarshalJSON` seguem o `validate`, já que o Kori não tem como saber o que eles enviam.

## Tipos

Tipos Go mapeiam para schemas como você esperaria: inteiros viram `integer` (com formatos `int32`/`int64`, sendo `int64` para `int`), floats viram `number`, `bool` vira `boolean`, slices viram `array` com um schema `items`, e maps viram um `object` cujo `additionalProperties` descreve o tipo dos valores. Structs aninhadas são registradas e referenciadas como qualquer outro schema nomeado.

Alguns tipos padrão têm um formato de transmissão que não corresponde à sua representação Go, então o gerador emite um schema fixo para eles em vez de refletir seus campos:

| Tipo Go | Schema |
| --- | --- |
| `time.Time` | `string`, `format: date-time` |
| `net/url.URL` | `string`, `format: uri` |
| `net.IP` | `string`, `format: ipv4` |
| `encoding/json.RawMessage` | sem tipo (qualquer JSON) |
| `github.com/google/uuid.UUID` | `string`, `format: uuid` |
| `[]byte` | `string`, enviado em base64 |
| Tipos com um método `MarshalText` | `string` |
| Tipos com um método `MarshalJSON` e sem campos exportados | sem tipo (qualquer JSON) |

## Nomes dos schemas

Um schema recebe o nome do seu tipo Go. Quando dois pacotes têm um tipo com o mesmo nome, o primeiro documentado fica com o nome curto e os outros recebem o pacote na frente: `User` e `admin_User`.

## Structs embutidas e genéricos

Structs embutidas (anônimas) sem nome na tag `json` são inlinadas: seus campos e entradas `required` são mescladas no schema externo em vez de referenciadas separadamente:

```go
type Meta struct {
    CreatedAt time.Time `json:"created_at"`
    UpdatedAt time.Time `json:"updated_at"`
}

type Todo struct {
    Meta         // created_at + updated_at aparecem diretamente em Todo
    ID   int    `json:"id"`
    Title string `json:"title"`
}
```

Instanciações de genéricos recebem um nome de componente válido substituindo os colchetes do parâmetro de tipo: `SuccessResponse[HomeResponse]` é registrado como `SuccessResponse_HomeResponse`. Isso permite documentar tipos de envelope genéricos um wrapper compartilhado `SuccessResponse[T]`, por exemplo sem nenhuma nomeação manual.

Tipos recursivos e auto-referenciais são tratados com segurança: um tipo que se refere a si mesmo resolve para um `$ref` em vez de recorrer infinitamente.
