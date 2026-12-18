package main

import (
	"database/sql"
	"errors"

	_ "modernc.org/sqlite" // Blank import registers the "sqlite" driver with database/sql
)

var ErrNotFound = errors.New("task not found")

type Task struct {
	ID        int    `json:"id"`
	Title     string `json:"title"`
	Completed bool   `json:"completed"`
}

type TaskStore struct {
	db *sql.DB
}

func NewTaskStore(dbPath string) (*TaskStore, error) {
	// 1. Open (or create) the SQLite database file
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, err
	}

	// 2. Verify the database connection works
	if err := db.Ping(); err != nil {
		return nil, err
	}

	// 3. Create the tasks table if it doesn't already exist
	schema := `
	CREATE TABLE IF NOT EXISTS tasks (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		title TEXT NOT NULL,
		completed BOOLEAN NOT NULL DEFAULT 0
	);`
	if _, err := db.Exec(schema); err != nil {
		return nil, err
	}

	return &TaskStore{db: db}, nil
}

func (s *TaskStore) Close() error {
	return s.db.Close()
}

func (s *TaskStore) GetAll() ([]Task, error) {
	rows, err := s.db.Query("SELECT id, title, completed FROM tasks ORDER BY id")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	// Initialize as empty slice so JSON encodes as [] instead of null when empty
	tasks := []Task{}
	for rows.Next() {
		var t Task
		if err := rows.Scan(&t.ID, &t.Title, &t.Completed); err != nil {
			return nil, err
		}
		tasks = append(tasks, t)
	}
	return tasks, rows.Err()
}

func (s *TaskStore) GetByID(id int) (Task, error) {
	var t Task
	row := s.db.QueryRow("SELECT id, title, completed FROM tasks WHERE id = ?", id)
	err := row.Scan(&t.ID, &t.Title, &t.Completed)
	if errors.Is(err, sql.ErrNoRows) {
		return Task{}, ErrNotFound
	}
	return t, err
}

func (s *TaskStore) Create(title string, completed bool) (Task, error) {
	res, err := s.db.Exec("INSERT INTO tasks (title, completed) VALUES (?, ?)", title, completed)
	if err != nil {
		return Task{}, err
	}

	id, err := res.LastInsertId()
	if err != nil {
		return Task{}, err
	}

	return Task{
		ID:        int(id),
		Title:     title,
		Completed: completed,
	}, nil
}

func (s *TaskStore) Update(id int, title string, completed bool) (Task, error) {
	res, err := s.db.Exec("UPDATE tasks SET title = ?, completed = ? WHERE id = ?", title, completed, id)
	if err != nil {
		return Task{}, err
	}

	rowsAffected, err := res.RowsAffected()
	if err != nil {
		return Task{}, err
	}
	if rowsAffected == 0 {
		return Task{}, ErrNotFound
	}

	return Task{ID: id, Title: title, Completed: completed}, nil
}

func (s *TaskStore) Delete(id int) error {
	res, err := s.db.Exec("DELETE FROM tasks WHERE id = ?", id)
	if err != nil {
		return err
	}

	rowsAffected, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}
