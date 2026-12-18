import { useEffect, useState, type FormEvent } from "react";
import { ListTodo, Loader2, Moon, Plus, Redo2, Sun, Undo2, X } from "lucide-react";
import { EventLog } from "./EventLog";
import { type Task, TaskItem } from "./TaskItem";
import { projectTasks } from "./taskEvents";
import type { TaskEvent } from "./taskEvents";

type Filter = "all" | "active" | "completed";
const API_URL = "http://localhost:8080/tasks";

export default function App() {
  const [events, setEvents] = useState<TaskEvent[]>([]);
  const [cursor, setCursor] = useState(0);
  const [newTitle, setNewTitle] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("theme");
    return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  function appendEvent(event: TaskEvent) {
    setEvents((prev) => {
      const next = [...prev.slice(0, cursor), event];
      setCursor(next.length);
      return next;
    });
  }

  useEffect(() => {
    fetch(API_URL)
        .then((res) => {
          if (!res.ok) throw new Error("Unable to connect to Go backend");
          return res.json();
        })
        .then((data: Task[]) =>
            appendEvent({ type: "TasksLoaded", tasks: data, timestamp: new Date().toLocaleTimeString() })
        )
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tasks = projectTasks(events.slice(0, cursor));
  const filteredTasks = tasks.filter((t) =>
      filter === "active" ? !t.completed : filter === "completed" ? t.completed : true
  );
  const completedCount = tasks.filter((t) => t.completed).length;

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, completed: false }),
      });
      if (!res.ok) throw new Error("Failed to create task");
      const created: Task = await res.json();
      appendEvent({ type: "TaskAdded", task: created, timestamp: new Date().toLocaleTimeString() });
      setNewTitle("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleTask(task: Task) {
    const completed = !task.completed;
    try {
      const res = await fetch(`${API_URL}/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: task.title, completed }),
      });
      if (!res.ok) throw new Error("Failed to update task");
      appendEvent({ type: "TaskToggled", id: task.id, completed, timestamp: new Date().toLocaleTimeString() });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleRenameTask(task: Task, title: string) {
    try {
      const res = await fetch(`${API_URL}/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, completed: task.completed }),
      });
      if (!res.ok) throw new Error("Failed to rename task");
      appendEvent({ type: "TaskRenamed", id: task.id, title, timestamp: new Date().toLocaleTimeString() });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleDeleteTask(id: number) {
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete task");
      appendEvent({ type: "TaskDeleted", id, timestamp: new Date().toLocaleTimeString() });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
      <div className="min-h-screen bg-slate-100 px-4 py-12 text-slate-800 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <div className="mx-auto max-w-xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <ListTodo className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Task Manager</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">Event-Sourced UI &bull; Go + SQLite</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                  onClick={() => setCursor((c) => Math.max(1, c - 1))}
                  disabled={cursor <= 1}
                  title="Rewind one event"
                  className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-xs hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                  onClick={() => setCursor((c) => Math.min(events.length, c + 1))}
                  disabled={cursor >= events.length}
                  title="Replay next event"
                  className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-xs hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <button
                  onClick={() => setDarkMode((prev) => !prev)}
                  aria-label="Toggle theme"
                  className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-amber-400"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <form onSubmit={handleAddTask} className="flex gap-2 border-b border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="What needs to be done?"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                  type="submit"
                  disabled={!newTitle.trim() || submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add
              </button>
            </form>

            {error && (
                <div className="flex items-center justify-between border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
                  <span>{error}</span>
                  <button onClick={() => setError(null)}><X className="h-4 w-4" /></button>
                </div>
            )}

            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs dark:border-slate-800">
              <div className="flex gap-1">
                {(["all", "active", "completed"] as Filter[]).map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setFilter(tab)}
                        className={`rounded-lg px-3 py-1.5 font-medium capitalize transition ${
                            filter === tab
                                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                                : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        }`}
                    >
                      {tab}
                    </button>
                ))}
              </div>
              <span className="text-slate-400">{completedCount}/{tasks.length} done</span>
            </div>

            {loading ? (
                <div className="flex justify-center py-12 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : filteredTasks.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">No tasks in this view.</div>
            ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTasks.map((task) => (
                      <TaskItem
                          key={task.id}
                          task={task}
                          onToggle={handleToggleTask}
                          onSaveEdit={handleRenameTask}
                          onDelete={handleDeleteTask}
                      />
                  ))}
                </ul>
            )}
          </div>

          <EventLog events={events} cursor={cursor} onSelectCursor={setCursor} />
        </div>
      </div>
  );
}
