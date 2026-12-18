package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

// setupTestRouter creates a fresh in-memory SQLite store and router for each test
func setupTestRouter(t *testing.T) *http.ServeMux {
	t.Helper()

	store, err := NewTaskStore(":memory:")
	if err != nil {
		t.Fatalf("failed to create test store: %v", err)
	}
	t.Cleanup(func() {
		store.Close()
	})

	handler := &TaskHandler{store: store}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /tasks", handler.ListTasks)
	mux.HandleFunc("POST /tasks", handler.CreateTask)
	mux.HandleFunc("GET /tasks/{id}", handler.GetTask)
	mux.HandleFunc("PUT /tasks/{id}", handler.UpdateTask)
	mux.HandleFunc("DELETE /tasks/{id}", handler.DeleteTask)

	return mux
}

func TestTaskCRUDLifecycle(t *testing.T) {
	mux := setupTestRouter(t)

	// 1. POST /tasks - Create a new task
	body := bytes.NewBufferString(`{"title": "Write Go tests", "completed": false}`)
	req := httptest.NewRequest(http.MethodPost, "/tasks", body)
	rec := httptest.NewRecorder()

	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected status 201 Created, got %d", rec.Code)
	}

	var created Task
	if err := json.NewDecoder(rec.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode created task: %v", err)
	}
	if created.ID != 1 || created.Title != "Write Go tests" {
		t.Errorf("unexpected created task: %+v", created)
	}

	// 2. GET /tasks/1 - Fetch the created task
	req = httptest.NewRequest(http.MethodGet, "/tasks/1", nil)
	rec = httptest.NewRecorder()

	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200 OK, got %d", rec.Code)
	}

	// 3. PUT /tasks/1 - Update the task
	updateBody := bytes.NewBufferString(`{"title": "Write Go tests", "completed": true}`)
	req = httptest.NewRequest(http.MethodPut, "/tasks/1", updateBody)
	rec = httptest.NewRecorder()

	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200 OK, got %d", rec.Code)
	}

	// 4. DELETE /tasks/1 - Delete the task
	req = httptest.NewRequest(http.MethodDelete, "/tasks/1", nil)
	rec = httptest.NewRecorder()

	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusNoContent {
		t.Fatalf("expected status 204 No Content, got %d", rec.Code)
	}

	// 5. GET /tasks/1 - Confirm it returns 404 after deletion
	req = httptest.NewRequest(http.MethodGet, "/tasks/1", nil)
	rec = httptest.NewRecorder()

	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected status 404 Not Found, got %d", rec.Code)
	}
}

func TestCreateTaskValidation(t *testing.T) {
	mux := setupTestRouter(t)

	// Table-driven test cases for invalid inputs
	tests := []struct {
		name       string
		payload    string
		wantStatus int
	}{
		{
			name:       "empty title",
			payload:    `{"title": "", "completed": false}`,
			wantStatus: http.StatusBadRequest,
		},
		{
			name:       "malformed JSON",
			payload:    `{"title": `,
			wantStatus: http.StatusBadRequest,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/tasks", bytes.NewBufferString(tc.payload))
			rec := httptest.NewRecorder()

			mux.ServeHTTP(rec, req)

			if rec.Code != tc.wantStatus {
				t.Errorf("got status %d, want %d", rec.Code, tc.wantStatus)
			}
		})
	}
}
