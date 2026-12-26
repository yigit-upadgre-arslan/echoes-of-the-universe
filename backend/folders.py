"""
Folder management for Echoes — JSON file-based folder store.
Tracks get a folder_id in their ChromaDB metadata.
"""
import os
import json
import uuid
from datetime import datetime, timezone

FOLDERS_PATH = os.path.join(os.path.dirname(__file__), "data", "folders.json")

def _ensure_file():
    os.makedirs(os.path.dirname(FOLDERS_PATH), exist_ok=True)
    if not os.path.exists(FOLDERS_PATH):
        with open(FOLDERS_PATH, "w", encoding="utf-8") as f:
            json.dump([], f)

def load_folders() -> list[dict]:
    _ensure_file()
    with open(FOLDERS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_folders(folders: list[dict]):
    _ensure_file()
    with open(FOLDERS_PATH, "w", encoding="utf-8") as f:
        json.dump(folders, f, ensure_ascii=False, indent=2)

def create_folder(name: str, color: str = "#c4485a", icon: str = "📁") -> dict:
    folders = load_folders()
    folder = {
        "id": str(uuid.uuid4()),
        "name": name.strip(),
        "color": color,
        "icon": icon,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    folders.append(folder)
    save_folders(folders)
    return folder

def delete_folder(folder_id: str) -> bool:
    folders = load_folders()
    new = [f for f in folders if f["id"] != folder_id]
    if len(new) == len(folders):
        return False
    save_folders(new)
    return True

def rename_folder(folder_id: str, name: str) -> dict | None:
    folders = load_folders()
    for f in folders:
        if f["id"] == folder_id:
            f["name"] = name.strip()
            save_folders(folders)
            return f
    return None

def update_folder(folder_id: str, **kwargs) -> dict | None:
    folders = load_folders()
    for f in folders:
        if f["id"] == folder_id:
            for k, v in kwargs.items():
                if k in ("name", "color", "icon"):
                    f[k] = v
            save_folders(folders)
            return f
    return None
