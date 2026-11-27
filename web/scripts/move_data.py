"""Move the web's data from its old home (~/.siamang/web) into the Siamang folder (data/web), once.

Run by local.mjs before the backend starts, only when the old folder holds a database and the new one does not.
Nothing is deleted: the folder is moved whole (database, seal key, workspaces, task folders), the projects' stored
locations are rewritten to the new place, Git's links between a workspace and its task folders are repaired, and
the old path is left as a link to the new one so anything that still names it keeps working.

Usage: python move_data.py <old folder> <new folder>
"""
from __future__ import annotations

import fcntl
import os
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path


def say(text):
    print(f'[data] {text}', flush=True)


def in_use(old: Path) -> bool:
    """A backend that still runs on the old folder holds this lock."""
    lock = old / 'office.db.api.lock'
    if not lock.exists():
        return False
    with open(lock, 'a') as handle:
        try:
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            return True
        fcntl.flock(handle, fcntl.LOCK_UN)
    return False


def move(old: Path, new: Path):
    new.parent.mkdir(parents=True, exist_ok=True)
    try:
        os.rename(old, new)
    except OSError:  # another disk: copy everything, then keep the original aside instead of deleting it
        shutil.copytree(old, new, symlinks=True)
        old.rename(old.with_name(old.name + '.moved'))
        say(f'salinan asli disimpan di {old.with_name(old.name + ".moved")}')


def relocate_projects(database: Path, old: Path, new: Path) -> int:
    prefix, target = str(old), str(new)
    with sqlite3.connect(database) as conn:
        rows = conn.execute('SELECT project_id, root_path FROM projects').fetchall()
        moved = 0
        for project_id, root in rows:
            if root == prefix or root.startswith(prefix + '/'):
                conn.execute('UPDATE projects SET root_path=? WHERE project_id=?', (target + root[len(prefix):], project_id))
                moved += 1
    return moved


def repair_task_folders(new: Path) -> int:
    repaired = 0
    for workspace in sorted((new / 'workspaces').glob('prj_*')):
        folders = sorted(p for p in (new / 'worktrees' / workspace.name).glob('*') if p.is_dir())
        if not folders or not (workspace / '.git').is_dir():
            continue
        env = {**os.environ, 'GIT_CEILING_DIRECTORIES': str(workspace.parent), 'GIT_CONFIG_NOSYSTEM': '1'}
        done = subprocess.run(['git', '-C', str(workspace), 'worktree', 'repair', *map(str, folders)],
                              env=env, capture_output=True, text=True, check=False)
        if done.returncode == 0:
            repaired += len(folders)
        else:
            say(f'folder kerja task {workspace.name} tidak bisa diperbaiki; dibuat ulang saat task berjalan lagi')
    return repaired


def main(old: Path, new: Path) -> int:
    if (new / 'office.db').exists() or old.is_symlink() or not (old / 'office.db').exists():
        return 0
    if new.exists() and any(new.iterdir()):
        say(f'{new} sudah berisi file lain; data lama di {old} tidak dipindah. Kosongkan folder itu atau set WEB_DATA.')
        return 1
    if in_use(old):
        say(f'Siamang lain masih berjalan memakai {old}. Hentikan dulu, lalu jalankan npm run dev lagi.')
        return 1
    if new.exists():
        new.rmdir()
    say(f'memindahkan data dari {old} ke {new} …')
    move(old, new)
    projects = relocate_projects(new / 'office.db', old, new)
    task_folders = repair_task_folders(new)
    if not old.exists():
        old.symlink_to(new, target_is_directory=True)
    say(f'selesai: {projects} proyek kini di {new / "workspaces"}, {task_folders} folder kerja task diperbaiki')
    return 0


if __name__ == '__main__':
    sys.exit(main(Path(sys.argv[1]).expanduser().absolute(), Path(sys.argv[2]).expanduser().absolute()))
