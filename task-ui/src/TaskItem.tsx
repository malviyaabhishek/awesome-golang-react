import { useState } from "react";
import { Check, CheckCircle2, Circle, Pencil, Trash2, X } from "lucide-react";

export interface Task {
    id: number;
    title: string;
    completed: boolean;
}

interface TaskItemProps {
    task: Task;
    onToggle: (task: Task) => void;
    onSaveEdit: (task: Task, newTitle: string) => Promise<void>;
    onDelete: (id: number) => void;
}

export function TaskItem({ task, onToggle, onSaveEdit, onDelete }: TaskItemProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(task.title);

    async function handleSave() {
        const trimmed = draft.trim();
        if (!trimmed) return;
        await onSaveEdit(task, trimmed);
        setIsEditing(false);
    }

    return (
        <li className="group flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/80 dark:hover:bg-slate-800/60">
            {isEditing ? (
                <div className="flex flex-1 items-center gap-2">
                    <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") handleSave();
                            if (e.key === "Escape") {
                                setDraft(task.title);
                                setIsEditing(false);
                            }
                        }}
                        autoFocus
                        className="flex-1 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-indigo-500/50 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <button
                        onClick={handleSave}
                        className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                        title="Save"
                    >
                        <Check className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => {
                            setDraft(task.title);
                            setIsEditing(false);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Cancel"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            ) : (
                <>
                    <button onClick={() => onToggle(task)} className="flex flex-1 items-center gap-3 text-left">
                        {task.completed ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500 dark:text-emerald-400" />
                        ) : (
                            <Circle className="h-5 w-5 shrink-0 text-slate-300 transition group-hover:text-indigo-400 dark:text-slate-600" />
                        )}
                        <span
                            className={`text-sm transition ${
                                task.completed
                                    ? "text-slate-400 line-through dark:text-slate-500"
                                    : "font-medium text-slate-700 dark:text-slate-200"
                            }`}
                        >
              {task.title}
            </span>
                    </button>
                    <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                        <button
                            onClick={() => {
                                setDraft(task.title);
                                setIsEditing(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            title="Edit"
                        >
                            <Pencil className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => onDelete(task.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                            title="Delete"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </div>
                </>
            )}
        </li>
    );
}
