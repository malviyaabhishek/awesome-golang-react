import { History } from "lucide-react";
import { formatEventLabel } from "./taskEvents";
import type { TaskEvent } from "./taskEvents";


interface EventLogProps {
    events: TaskEvent[];
    cursor: number;
    onSelectCursor: (index: number) => void;
}

export function EventLog({ events, cursor, onSelectCursor }: EventLogProps) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <History className="h-4 w-4 text-indigo-500" />
          Event Stream ({cursor}/{events.length})
        </span>
                {cursor < events.length && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 normal-case dark:bg-amber-950 dark:text-amber-300">
            Viewing past state
          </span>
                )}
            </div>

            <ol className="max-h-48 space-y-1.5 overflow-y-auto text-xs">
                {events.map((ev, idx) => (
                    <li
                        key={idx}
                        onClick={() => onSelectCursor(idx + 1)}
                        className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 transition ${
                            idx < cursor
                                ? "bg-slate-50 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
                                : "text-slate-400 opacity-50"
                        }`}
                    >
            <span>
              <strong className="mr-1.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                #{idx + 1}
              </strong>
                {formatEventLabel(ev)}
            </span>
                        <span className="font-mono text-[11px] text-slate-400">{ev.timestamp}</span>
                    </li>
                ))}
            </ol>
        </div>
    );
}
