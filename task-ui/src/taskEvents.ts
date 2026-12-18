import type { Task } from "./TaskItem";

export type TaskEvent =
    | { type: "TasksLoaded"; tasks: Task[]; timestamp: string }
    | { type: "TaskAdded"; task: Task; timestamp: string }
    | { type: "TaskToggled"; id: number; completed: boolean; timestamp: string }
    | { type: "TaskRenamed"; id: number; title: string; timestamp: string }
    | { type: "TaskDeleted"; id: number; timestamp: string };

export function projectTasks(events: TaskEvent[]): Task[] {
    return events.reduce<Task[]>((state, event) => {
        switch (event.type) {
            case "TasksLoaded":
                return event.tasks;
            case "TaskAdded":
                return [...state, event.task];
            case "TaskToggled":
                return state.map((t) =>
                    t.id === event.id ? { ...t, completed: event.completed } : t
                );
            case "TaskRenamed":
                return state.map((t) =>
                    t.id === event.id ? { ...t, title: event.title } : t
                );
            case "TaskDeleted":
                return state.filter((t) => t.id !== event.id);
        }
    }, []);
}

export function formatEventLabel(event: TaskEvent): string {
    switch (event.type) {
        case "TasksLoaded":
            return `Loaded ${event.tasks.length} task(s) from Go API`;
        case "TaskAdded":
            return `Added "${event.task.title}" (#${event.task.id})`;
        case "TaskToggled":
            return `Marked #${event.id} as ${event.completed ? "completed" : "active"}`;
        case "TaskRenamed":
            return `Renamed #${event.id} to "${event.title}"`;
        case "TaskDeleted":
            return `Deleted task #${event.id}`;
    }
}
