"""Opening one of Siamang's own folders in the owner's file manager (Finder on macOS, the desktop's on Linux).

Only a folder the runtime names (a project's workspace or a task's folder) ever reaches here, never a path from a
request. The opener gets the folder as one argument, without a shell, and a timeout: ``open`` and ``xdg-open``
hand the folder to the file manager and return at once.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

OPENERS = {'darwin': 'open', 'linux': 'xdg-open'}
TIMEOUT = 10


class FolderError(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code


def open_folder(path, platform=None):
    folder = Path(path)
    if not folder.is_dir():
        raise FolderError('folder_missing')
    opener = OPENERS.get(platform or sys.platform)
    program = shutil.which(opener) if opener else None
    if not program:
        raise FolderError('open_not_supported')
    try:
        done = subprocess.run([program, str(folder)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL, shell=False, check=False, timeout=TIMEOUT)
    except (OSError, subprocess.TimeoutExpired):
        raise FolderError('open_failed') from None
    if done.returncode != 0:
        raise FolderError('open_failed')
