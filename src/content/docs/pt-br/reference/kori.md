---
title: Pacote kori
description: Todas as funções, tipos e variáveis exportados de github.com/douglasmai4/kori.
tableOfContents:
  maxHeadingLevel: 3
---

```go
import "github.com/douglasmai4/kori"
```

Requer Go 1.26+ e não tem dependências.

## Roteamento

### Funções de método

```go
func GET(r Router, pattern string, h Handler, opts ...Option)
func POST(r Router, pattern string, h Handler, opts ...Option)
func PUT(r Router, pattern string, h Handler, opts ...Option)
func PATCH(r Router, pattern string, h Handler, opts ...Option)
func DELETE(r Router, pattern string, h Handler, opts ...Option)
func HEAD(r Router, pattern string, h Handler, opts ...Option)
func OPTIONS(r Router, pattern string, h Handler, opts ...Option)
```

Registram `h` em `r` para o método HTTP correspondente. `r` pode ser um `*http.ServeMux`, um grupo ou qualquer outro [`Router`](#router). O padrão segue as regras desse router. Erros retornados por `h` vão para [`HandleError`](#handleerror).

```go
kori.GET(mux, "/users", listUsers)
kori.GET(mux, "/users/{id}", getUser, kori.Use(adminOnly))
```

### Group

```go
func Group(r Router, prefix string, middlewares ...Middleware) *RouteGroup
```

Retorna um router que adiciona `prefix` e os middlewares informados a toda rota registrada nele. Grupos podem ser aninhados, e options como o OpenAPI veem o caminho inteiro. Options e middlewares de `r` rodam antes. Os middlewares rodam só nas rotas do grupo, não em caminhos desconhecidos sob o prefixo.

```go
users := kori.Group(mux, "/users", authMiddleware)
kori.GET(users, "/", listUsers) // GET /users
kori.GET(users, "/{id}", getUser)
```

### With

```go
func With(r Router, opts ...Option) *RouteGroup
```

Retorna um router com o mesmo prefixo de `r` que aplica `opts` a toda rota registrada nele, antes das options da própria rota. As options de `r` são herdadas, e grupos criados a partir do resultado também as herdam.

```go
authed := kori.With(mux, kori.Use(authMiddleware))
kori.GET(authed, "/me", me)
```

### Router

```go
type Router interface {
    Handle(pattern string, h http.Handler)
}
```

Onde as rotas são registradas. `*http.ServeMux` e `*RouteGroup` a implementam, assim como qualquer router que aceite padrões `"MÉTODO /caminho"` e preencha `http.Request.PathValue`, como o `chi.Router`.

### RouteGroup

```go
type RouteGroup struct {
    // campos não exportados
}

func (g *RouteGroup) Handle(pattern string, h http.Handler)
```

Retornado por `Group` e `With`. `Handle` registra um `http.Handler` padrão com o prefixo e as options do grupo. O padrão pode começar com um método, como no `http.ServeMux`:

```go
api.Handle("GET /files/{path...}", fileServer)
```

### MuxErrors

```go
func MuxErrors(mux *http.ServeMux, onError ErrorHandler) http.Handler
```

Serve o `mux`, enviando as respostas `404` e `405` do próprio mux para `onError`, ou para o error handler padrão se ele for `nil`. Respostas escritas pelos seus handlers não são afetadas.

```go
http.ListenAndServe(":8080", kori.MuxErrors(mux, nil))
```

### Use

```go
func Use(middlewares ...Middleware) Option
```

Anexa middlewares, em ordem, a uma única rota ou, com `With`, a toda rota de um router.

```go
kori.GET(mux, "/admin", adminHandler, kori.Use(authMiddleware, auditMiddleware))
```

## Handlers e options

### Handler

```go
type Handler func(w http.ResponseWriter, r *http.Request) error
```

A assinatura padrão de handler, retornando `error`. Retorne `nil` depois de escrever a resposta, ou retorne um erro e deixe o error handler escrevê-la.

### Middleware

```go
type Middleware = func(http.Handler) http.Handler
```

Alias para o formato padrão de middleware. Qualquer middleware `net/http` funciona sem mudanças.

### Option

```go
type Option func(*RouteInfo)
```

Configura uma rota no momento do registro. `Use`, `OnError`, `MaxBodyBytes` e `openapi.Spec.Route` são options; você pode escrever as suas para criar loggers ou registros de rotas.

### RouteInfo

```go
type RouteInfo struct {
    Method  string
    Pattern string
    // campos não exportados
}
```

A rota sendo registrada, como vista por uma `Option`. `Pattern` inclui o prefixo do grupo.

```go
func (ri *RouteInfo) Set(key, val any)
func (ri *RouteInfo) Value(key any) any
```

Guardam e leem valores compartilhados entre options durante o registro, como padrões de grupo lidos por uma option de rota. `Value` retorna `nil` para chaves desconhecidas. Use um tipo de chave não exportado, como em `context`.

## Binding

Todos os binders decodificam em `dst` (ponteiro não nulo para struct) e depois validam com as [tags `validate`](/pt-br/core-concepts/validation#regras). Erros de decodificação, inclusive números que não cabem no campo, retornam **400**; erros de validação retornam **422** com `[]ValidationDetail` em details. Qualquer outro `dst` retorna [`ErrInvalidBindTarget`](#errinvalidbindtarget).

Os campos podem ser qualquer tipo escalar, qualquer tipo que implemente `encoding.TextUnmarshaler` (`time.Time`, `netip.Addr`, tipos de UUID) ou ponteiro para um deles. Campos de structs embutidas também são preenchidos.

| Função | Origem | Tag da struct |
| --- | --- | --- |
| `BindJSON(r, dst)` | Body da requisição (JSON) | `json` |
| `BindQuery(r, dst)` | Query string da URL | `query` |
| `BindPath(r, dst)` | Parâmetros de path (`r.PathValue`) | `path` |
| `BindHeader(r, dst)` | Headers da requisição | `header` |
| `BindForm(r, dst)` | `application/x-www-form-urlencoded` | `form` |
| `BindMultipart(r, dst)` | Valores e arquivos `multipart/form-data` | `form` |
| `Bind(r, dst)` | Path, depois query, depois headers | `path`, `query`, `header` |

### BindJSON

```go
func BindJSON(r *http.Request, dst any) error
```

Decodifica o body como JSON. Body vazio pula a decodificação e só valida. Bodies acima do limite (4 MB por padrão) retornam **413** `request body too large`; JSON malformado retorna **400** `invalid JSON body`.

### BindQuery

```go
func BindQuery(r *http.Request, dst any) error
```

Campos slice coletam chaves repetidas: `?tag=a&tag=b` preenche `[]string{"a", "b"}`.

### BindPath

```go
func BindPath(r *http.Request, dst any) error
```

Lê valores com `r.PathValue`, que o router preenche.

### BindHeader

```go
func BindHeader(r *http.Request, dst any) error
```

Lê valores com `r.Header.Get`, então os nomes não diferenciam maiúsculas.

### BindForm

```go
func BindForm(r *http.Request, dst any) error
```

Faz parse e decodifica `r.PostForm`. Retorna **400** `cannot parse form body` quando o parse falha e **413** quando o body passa de `MaxBodyBytes`.

### BindMultipart

```go
func BindMultipart(r *http.Request, dst any) error
```

Decodifica valores e arquivos. Campos de arquivo devem ser `*multipart.FileHeader` ou `[]*multipart.FileHeader`. Retorna **400** `cannot parse multipart form` quando o parse falha e **413** quando o body passa de `MaxBodyBytes`.

### Bind

```go
func Bind(r *http.Request, dst any) error
```

Decodifica path, query e headers na mesma struct e valida uma vez. **Não** lê o body.

### Limites

```go
func MaxBodyBytes(n int64) Option       // JSON, formulários e multipart, com os arquivos
func MaxMultipartMemory(n int64) Option // bytes de multipart mantidos em memória
```

Options para um router, grupo ou rota. Um body acima de `MaxBodyBytes` retorna **413**. Sem ela, bodies JSON são limitados a 4 MB, formulários URL-encoded a 10 MB, e bodies multipart não têm limite.

```go
func SetMaxBodyBytes(n int64)       // só JSON, padrão 4 MB
func SetMaxMultipartMemory(n int64) // padrão 32 MB
```

Padrões do processo inteiro. Chame na inicialização.

### SetValidator

```go
func SetValidator(fn func(v any) error)
```

Substitui o validador embutido em toda função `Bind*`. `fn` recebe o destino do binding, e o erro dela é retornado como está. Um `fn` igual a `nil` restaura o validador embutido. Veja [Usando outro validador](/pt-br/core-concepts/validation#usando-outro-validador).

### ValidationDetail

```go
type ValidationDetail struct {
    Field   string `json:"field"`
    Pointer string `json:"pointer,omitempty"`
    Tag     string `json:"tag"`
    Param   string `json:"param,omitempty"`
    Message string `json:"message"`
}
```

Uma regra que falhou. `Field` usa o nome da tag (`json`, `query`, `path`, `header` ou `form`), não o nome do campo Go, então corresponde ao que o cliente enviou. `Pointer` [o localiza em um corpo JSON](/pt-br/core-concepts/validation#localizando-campos-aninhados), como `/items/1/quantity`.

## Respostas

```go
func JSON(w http.ResponseWriter, status int, v any) error
func RawJSON(w http.ResponseWriter, status int, data []byte) error
func Text(w http.ResponseWriter, status int, s string) error
func NoContent(w http.ResponseWriter) error
func Redirect(w http.ResponseWriter, r *http.Request, status int, url string) error
```

| Função | Escreve |
| --- | --- |
| `JSON` | `v` codificado como JSON com `Content-Type: application/json` |
| `RawJSON` | Bytes JSON já codificados, sem alteração |
| `Text` | Um body `text/plain` |
| `NoContent` | `204 No Content` sem body |
| `Redirect` | Redirecionamento para `url`; `status` é `301`, `302`, `303`, `307` ou `308` |

`JSON` codifica `v` antes de escrever qualquer coisa, então um valor que não pode ser codificado vira um `500` em vez de uma resposta quebrada. Cada função retorna o seu erro, então `return kori.JSON(...)` é a última linha idiomática de um handler.

## Erros

### HTTPError

```go
type HTTPError struct {
    Status  int    `json:"-"`
    Message string `json:"message"`
    Details any    `json:"details,omitempty"`
}

func (e *HTTPError) Error() string
```

Um erro estruturado com status. Retorne-o de um handler e o error handler escreve `Status` com `{"message", "details"}` no body.

### Construtores

```go
func NewError(status int, message string, details ...any) *HTTPError

func BadRequest(msg string, details ...any) *HTTPError          // 400
func Unauthorized(msg string, details ...any) *HTTPError        // 401
func Forbidden(msg string, details ...any) *HTTPError           // 403
func NotFound(msg string, details ...any) *HTTPError            // 404
func Conflict(msg string, details ...any) *HTTPError            // 409
func UnprocessableEntity(msg string, details ...any) *HTTPError // 422
func InternalServerError(msg string, details ...any) *HTTPError // 500
```

Apenas o primeiro valor de `details` é usado.

```go
return kori.Conflict("email already in use", map[string]string{"email": in.Email})
```

### ErrInvalidBindTarget

```go
var ErrInvalidBindTarget = errors.New("kori: bind target must be a non-nil pointer to a struct")
```

Retornado por todas as funções `Bind*` quando `dst` não é um ponteiro não nulo para struct. Indica um erro de programação, não uma requisição inválida, então não é um `*HTTPError` e o error handler padrão responde **500**.

### ErrorHandler

```go
type ErrorHandler func(w http.ResponseWriter, r *http.Request, err error)
```

Escreve a resposta para um erro retornado por um handler. O padrão escreve `*HTTPError` como JSON e transforma qualquer outro erro em `500 {"message":"internal server error"}`. Veja [Respostas de erro customizadas](/pt-br/guides/custom-errors).

### OnError

```go
func OnError(h ErrorHandler) Option
```

Define o error handler de um router, grupo ou rota. O mais específico vence.

```go
api := kori.With(mux, kori.OnError(writeAPIError))
```

### SetErrorHandler

```go
func SetErrorHandler(h ErrorHandler)
```

Substitui o error handler padrão, usado por toda rota sem um `OnError`. É segura para uso concorrente.

### HandleError

```go
func HandleError(w http.ResponseWriter, r *http.Request, err error)
```

Escreve `err` com o error handler da rota atual, ou com o padrão. Use em middlewares, não dentro de um error handler, que chamaria a si mesmo.

```go
kori.HandleError(w, r, kori.Unauthorized("missing token"))
```

## Server-Sent Events

### NewSSEWriter

```go
func NewSSEWriter(w http.ResponseWriter) (*SSEWriter, error)
```

Define os headers SSE, faz flush e retorna um writer. Retorna `ErrStreamingNotSupported` quando nem `w` nem algum writer que ele envolve (via `Unwrap`) consegue fazer flush, e nenhum outro erro. Um `Cache-Control` já definido é mantido.

### Métodos do SSEWriter

```go
func (s *SSEWriter) Send(event SSEEvent) error
func (s *SSEWriter) SendData(data string) error
func (s *SSEWriter) SendJSON(v any) error
func (s *SSEWriter) Ping() error
```

| Método | Envia |
| --- | --- |
| `Send` | Um evento completo, com flush imediato |
| `SendData` | Um evento só com data, atalho para `Send(SSEEvent{Data: data})` |
| `SendJSON` | `v` codificado como JSON em um evento só com data |
| `Ping` | Uma linha de comentário que mantém conexões ociosas vivas |

Um erro de escrita geralmente significa que o cliente desconectou; trate como fim do stream.

### SSEEvent

```go
type SSEEvent struct {
    ID    string
    Event string
    Data  string
    Retry int
}
```

Campos vazios são omitidos. `Data` com várias linhas vira várias linhas `data:`. Uma quebra de linha em `ID` ou `Event` faz `Send` retornar [`ErrInvalidSSEEvent`](#errinvalidsseevent).

### ErrStreamingNotSupported

```go
var ErrStreamingNotSupported = errors.New("kori: response writer does not support streaming (does not implement http.Flusher)")
```

### ErrInvalidSSEEvent

```go
var ErrInvalidSSEEvent = errors.New("kori: SSE event ID and name must not contain line breaks")
```

Retornado por `Send` antes de escrever qualquer coisa.
