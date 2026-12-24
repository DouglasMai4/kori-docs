---
title: Your First API
---

This page builds a small but complete CRUD API — a to-do list — step by step.

## Create a router

The router is the standard library's `http.ServeMux`. Kori registers handlers on it.

```go
package main

import (
    "net/http"

    "github.com/douglasmai4/kori"
)

func main() {
    mux := http.NewServeMux()

    http.ListenAndServe(":8080", mux)
}
```

## Register routes

Use `kori.GET`, `kori.POST`, etc. instead of `mux.HandleFunc("GET /todos", ...)`. The handler returns `error`.

```go
kori.GET(mux, "/todos", listTodos)
kori.POST(mux, "/todos", createTodo)
kori.GET(mux, "/todos/{id}", getTodo)
kori.DELETE(mux, "/todos/{id}", deleteTodo)
```

## Return JSON

`kori.JSON` sets `Content-Type: application/json`, writes the status, and encodes the value.

```go
func listTodos(w http.ResponseWriter, r *http.Request) error {
    todos := []string{"Buy milk", "Walk the dog"}
    return kori.JSON(w, http.StatusOK, todos)
}
```

## Handle errors

Return an `HTTPError` from any handler. Kori writes the JSON error response automatically.

```go
func getTodo(w http.ResponseWriter, r *http.Request) error {
    id := r.PathValue("id")
    todo, ok := store[id]
    if !ok {
        return kori.NotFound("todo not found")
    }
    return kori.JSON(w, http.StatusOK, todo)
}
```

## Complete example

A runnable to-do API with an in-memory store:

```go
package main

import (
    "fmt"
    "net/http"
    "sync"

    "github.com/douglasmai4/kori"
)

type Todo struct {
    ID    string `json:"id"`
    Title string `json:"title"`
    Done  bool   `json:"done"`
}

type CreateTodoBody struct {
    Title string `json:"title" validate:"required,min=1,max=200"`
}

var (
    mu     sync.RWMutex
    todos  = map[string]*Todo{}
    nextID = 1
)

func main() {
    mux := http.NewServeMux()

    kori.GET(mux, "/todos", listTodos)
    kori.POST(mux, "/todos", createTodo)
    kori.GET(mux, "/todos/{id}", getTodo)
    kori.DELETE(mux, "/todos/{id}", deleteTodo)

    http.ListenAndServe(":8080", mux)
}

func listTodos(w http.ResponseWriter, r *http.Request) error {
    mu.RLock()
    defer mu.RUnlock()

    list := make([]*Todo, 0, len(todos))
    for _, t := range todos {
        list = append(list, t)
    }
    return kori.JSON(w, http.StatusOK, list)
}

func createTodo(w http.ResponseWriter, r *http.Request) error {
    var body CreateTodoBody
    if err := kori.BindJSON(r, &body); err != nil {
        return err
    }

    mu.Lock()
    defer mu.Unlock()

    id := fmt.Sprintf("%d", nextID)
    nextID++
    todo := &Todo{ID: id, Title: body.Title}
    todos[id] = todo

    return kori.JSON(w, http.StatusCreated, todo)
}

func getTodo(w http.ResponseWriter, r *http.Request) error {
    id := r.PathValue("id")

    mu.RLock()
    defer mu.RUnlock()

    todo, ok := todos[id]
    if !ok {
        return kori.NotFound("todo not found")
    }
    return kori.JSON(w, http.StatusOK, todo)
}

func deleteTodo(w http.ResponseWriter, r *http.Request) error {
    id := r.PathValue("id")

    mu.Lock()
    defer mu.Unlock()

    if _, ok := todos[id]; !ok {
        return kori.NotFound("todo not found")
    }
    delete(todos, id)
    return kori.NoContent(w)
}
```

## Run and test

```bash
go run .
```

```bash
# Create
curl -X POST http://localhost:8080/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy milk"}'

# List
curl http://localhost:8080/todos

# Get one
curl http://localhost:8080/todos/1

# Delete
curl -X DELETE http://localhost:8080/todos/1
```
