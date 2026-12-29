---
title: Validation
---

Kori has a built-in validator and runs it automatically as part of binding. There is no separate validation step and nothing to configure.

It reads the same `validate` tags as [`go-playground/validator`](https://github.com/go-playground/validator), and its results are tested against it.

## Struct tags

Add `validate` tags to fields to declare constraints:

```go
type CreateUserInput struct {
    Name  string `json:"name"  validate:"required,min=2,max=100"`
    Email string `json:"email" validate:"required,email"`
    Age   int    `json:"age"   validate:"required,gte=0,lte=130"`
    Role  string `json:"role"  validate:"required,oneof=admin editor viewer"`
}
```

Rules are separated by commas and all of them must pass. Join two with `|` to accept either: `email|e164`.

## Rules

| Rules | Applies to |
| --- | --- |
| `required` | Any type. The value must not be zero: `""`, `0`, `false` or `nil` |
| `omitempty`, `omitnil` | Any type. Skips the remaining rules if the value is zero, or `nil` |
| `min`, `max`, `len`, `gt`, `gte`, `lt`, `lte`, `eq`, `ne` | The value of numbers, the length of strings, slices and maps |
| `gt`, `gte`, `lt`, `lte` without a parameter | `time.Time`, compared with the current time |
| `oneof=a b 'c d'` | Strings and integers. Use quotes for values with spaces |
| `email`, `url`, `uri`, `http_url`, `uuid`, `uuid3`, `uuid4`, `uuid5`, `ip`, `ipv4`, `ipv6`, `e164`, `datetime=2006-01-02` | Strings and types with a `String` method |
| `alpha`, `alphanum`, `numeric`, `number`, `boolean`, `lowercase`, `uppercase`, `contains`, `excludes`, `startswith`, `endswith` | Strings and types with a `String` method |
| `unique` | Slices and maps |
| `eqfield`, `nefield`, `gtfield`, `gtefield`, `ltfield`, `ltefield` | Compares with another field of the same struct |
| `required_if`, `required_unless`, `required_with`, `required_with_all`, `required_without`, `required_without_all` | Depends on other fields of the same struct |
| `dive`, `keys`, `endkeys` | Slices and maps. The rules after `dive` validate each element |

An unknown rule, or one that does not support the type of the field, panics the first time the struct is bound. A typo is never silently ignored.

### Lists and nested structs

Nested structs are always validated. The elements of a slice or map are validated only after `dive`:

```go
type CreateOrderInput struct {
    Address Address     `json:"address"`                                 // validated
    Items   []OrderItem `json:"items" validate:"required,max=50,dive"`   // each item is validated
    Tags    []string    `json:"tags"  validate:"max=10,dive,min=2,max=30"` // each tag has 2 to 30 characters
}
```

### Rules that depend on other fields

These rules take the Go name of the other field, not its tag:

```go
type SignupInput struct {
    Password string `json:"password" validate:"required,min=8"`
    Confirm  string `json:"confirm"  validate:"eqfield=Password"`
    Plan     string `json:"plan"     validate:"oneof=free pro"`
    Card     string `json:"card"     validate:"required_if=Plan pro"`
}
```

## Automatic validation

Every binding function runs validation after decoding. No explicit call is required:

```go
func createUser(w http.ResponseWriter, r *http.Request) error {
    var input CreateUserInput
    if err := kori.BindJSON(r, &input); err != nil {
        return err // 400 on bad JSON, 422 on validation failure
    }
    // input is valid here
    return kori.JSON(w, http.StatusCreated, input)
}
```

The binding functions that validate are:

| Function | Decodes |
|---|---|
| `kori.BindJSON(r, dst)` | Request body (JSON) |
| `kori.BindQuery(r, dst)` | URL query parameters |
| `kori.BindPath(r, dst)` | Path parameters |
| `kori.BindHeader(r, dst)` | HTTP headers |
| `kori.BindForm(r, dst)` | Form values (`application/x-www-form-urlencoded`) |
| `kori.BindMultipart(r, dst)` | Multipart form data |
| `kori.Bind(r, dst)` | Path + query + headers combined |

## Validation errors

When validation fails, Kori returns a `422 Unprocessable Entity` with a structured body:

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

Each entry corresponds to a `ValidationDetail`:

```go
type ValidationDetail struct {
    Field   string `json:"field"`
    Pointer string `json:"pointer,omitempty"`
    Tag     string `json:"tag"`
    Param   string `json:"param,omitempty"`
    Message string `json:"message"`
}
```

## Field names in errors

When reporting errors, field names are resolved from the binding tag of the struct — not the Go field name:

```go
type Query struct {
    PageSize int `query:"page_size" validate:"min=1,max=100"`
}
```

A validation failure on `PageSize` reports `"field": "page_size"`, not `"field": "PageSize"`. Tags are checked in this order: `json`, `query`, `path`, `header`, `form`.

## Locating nested fields

`field` is the name of the field alone. For JSON bodies, `pointer` says where it is, as a [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901) (RFC 6901). It tells apart the items of a list and fields with the same name:

```json
{ "field": "quantity", "pointer": "/items/1/quantity", "tag": "min", "param": "1", "message": "quantity must be at least 1" }
{ "field": "city", "pointer": "/shipping/city", "tag": "required", "message": "city is required" }
```

Only `BindJSON` sets it. Fields that are not part of the JSON, with `json:"-"`, and errors of a validator set with `kori.SetValidator` have no pointer unless you fill it in.

## Validation during binding

Binding and validation share the same struct. Tags for decoding (`json`, `query`, `path`, `header`, `form`) and tags for validation (`validate`) live on the same field:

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
    // q is decoded and validated
    return kori.JSON(w, http.StatusOK, results)
}
```

Path parameters work the same way:

```go
type PathID struct {
    ID int `path:"id" validate:"required,min=1"`
}

func getTodo(w http.ResponseWriter, r *http.Request) error {
    var p PathID
    if err := kori.BindPath(r, &p); err != nil {
        return err
    }
    // p.ID is an int, decoded from the URL and validated
    return kori.JSON(w, http.StatusOK, todo)
}
```

## Using another validator

If you need a rule Kori does not have, `kori.SetValidator` replaces the built-in validator in every `Bind*` function. It receives the bind destination and its error is returned as is, so return an `*HTTPError` to control the response:

```go
validate := validator.New(validator.WithRequiredStructEnabled())

kori.SetValidator(func(v any) error {
    if err := validate.Struct(v); err != nil {
        return kori.UnprocessableEntity("validation failed", err.Error())
    }
    return nil
})
```

The [`validator` example](https://github.com/douglasmai4/kori/tree/main/examples/validator) shows how to keep the same `details` format with `go-playground/validator`.
