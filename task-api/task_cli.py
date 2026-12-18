import argparse
import csv
import json
import sqlite3
from dataclasses import asdict, dataclass
from pathlib import Path

DB_PATH = Path(__file__).parent / "tasks.db"


@dataclass
class Task:
    id: int
    title: str
    completed: bool


def get_connection(db_path: Path = DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    # Allows accessing columns by name (row["title"]) instead of index
    conn.row_factory = sqlite3.Row
    return conn


def fetch_all_tasks(conn: sqlite3.Connection) -> list[Task]:
    cursor = conn.execute("SELECT id, title, completed FROM tasks ORDER BY id")
    return [
        Task(id=row["id"], title=row["title"], completed=bool(row["completed"]))
        for row in cursor.fetchall()
    ]


def cmd_stats(conn: sqlite3.Connection) -> None:
    tasks = fetch_all_tasks(conn)
    total = len(tasks)
    completed = sum(1 for t in tasks if t.completed)
    active = total - completed
    pct = (completed / total * 100) if total > 0 else 0.0

    print(f"Total Tasks : {total}")
    print(f"Completed   : {completed} ({pct:.1f}%)")
    print(f"Active      : {active}")


def cmd_export(conn: sqlite3.Connection, output_file: str) -> None:
    tasks = fetch_all_tasks(conn)
    path = Path(output_file)

    if path.suffix.lower() == ".json":
        payload = [asdict(t) for t in tasks]
        path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    elif path.suffix.lower() == ".csv":
        with path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=["id", "title", "completed"])
            writer.writeheader()
            writer.writerows(asdict(t) for t in tasks)
    else:
        raise ValueError("Unsupported format: use .json or .csv")

    print(f"Exported {len(tasks)} task(s) to {path}")


def cmd_import(conn: sqlite3.Connection, input_file: str) -> None:
    raw = json.loads(Path(input_file).read_text(encoding="utf-8"))
    # Generator expression for batch insertion
    rows = [(item["title"].strip(), bool(item.get("completed", False))) for item in raw if item.get("title")]

    # Context manager (`with conn:`) commits automatically or rolls back on error
    with conn:
        conn.executemany("INSERT INTO tasks (title, completed) VALUES (?, ?)", rows)

    print(f"Imported {len(rows)} task(s) into {DB_PATH.name}")


def cmd_purge_completed(conn: sqlite3.Connection) -> None:
    with conn:
        cursor = conn.execute("DELETE FROM tasks WHERE completed = 1")
    print(f"Purged {cursor.rowcount} completed task(s)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Task Manager SQLite Maintenance CLI")
    subparsers = parser.add_subparsers(dest="command", required=True)

    subparsers.add_parser("stats", help="Show task completion statistics")

    export_p = subparsers.add_parser("export", help="Export tasks to .json or .csv")
    export_p.add_argument("file", help="Destination filename (e.g., backup.json or tasks.csv)")

    import_p = subparsers.add_parser("import", help="Bulk import tasks from a .json file")
    import_p.add_argument("file", help="Source JSON file")

    subparsers.add_parser("purge", help="Delete all completed tasks")

    args = parser.parse_args()

    # Ensure database connection always closes cleanly
    with get_connection() as conn:
        commands = {
            "stats": lambda: cmd_stats(conn),
            "export": lambda: cmd_export(conn, args.file),
            "import": lambda: cmd_import(conn, args.file),
            "purge": lambda: cmd_purge_completed(conn),
        }

    with get_connection() as conn:
        commands[args.command]()


if __name__ == "__main__":
    main()
