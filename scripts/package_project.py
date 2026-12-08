"""
Project Packaging Script
========================
Creates a clean, portable ZIP archive of the entire Bengaluru Mobility Intelligence
project for submission or distribution, excluding virtual environments and node_modules.
"""

import os
import zipfile
from pathlib import Path

def create_project_archive():
    root_dir = Path(__file__).resolve().parent.parent
    desktop_dir = root_dir.parent
    zip_path = desktop_dir / "bengaluru-mobility-intelligence-complete.zip"

    print(f"Creating clean project distribution archive at:\n-> {zip_path}")

    # Folders and patterns to exclude
    EXCLUDE_DIRS = {
        "venv", ".venv", "env", "node_modules", ".pytest_cache",
        "__pycache__", ".git", "dist", ".vite"
    }
    EXCLUDE_EXTENSIONS = {".pyc", ".pyo", ".tmp"}
    EXCLUDE_FILES = {".env"}

    count = 0
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(root_dir):
            # Modify dirs in-place to avoid descending into excluded directories
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]

            for file in files:
                if file in EXCLUDE_FILES or any(file.endswith(ext) for ext in EXCLUDE_EXTENSIONS):
                    continue
                file_path = Path(root) / file
                archive_rel_path = file_path.relative_to(root_dir)
                zipf.write(file_path, arcname=str(archive_rel_path))
                count += 1

    file_size_mb = zip_path.stat().st_size / (1024 * 1024)
    print(f"Archive successfully created!\nTotal files included: {count}\nArchive size: {file_size_mb:.2f} MB")
    print(f"Location: {zip_path}")

if __name__ == "__main__":
    create_project_archive()
