"""web/scripts/move_data.py: the web's data moves into the Siamang folder once, with every project intact."""
import importlib.util
import sqlite3
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('move_data', ROOT / 'web' / 'scripts' / 'move_data.py')
move_data = importlib.util.module_from_spec(spec)
spec.loader.exec_module(move_data)


def git(*args, cwd):
    env = {'PATH': '/usr/bin:/bin:/opt/homebrew/bin', 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_NOSYSTEM': '1',
           'GIT_AUTHOR_NAME': 't', 'GIT_AUTHOR_EMAIL': 't@t', 'GIT_COMMITTER_NAME': 't', 'GIT_COMMITTER_EMAIL': 't@t'}
    return subprocess.run(['git', *args], cwd=cwd, env=env, check=True, capture_output=True, text=True).stdout.strip()


def old_data(tmp_path):
    old = tmp_path / 'home' / '.siamang' / 'web'
    workspace = old / 'workspaces' / 'prj_1'
    workspace.mkdir(parents=True)
    git('init', '-q', '-b', 'main', cwd=workspace)
    (workspace / 'app.py').write_text('print(1)\n')
    git('add', '-A', cwd=workspace)
    git('commit', '-qm', 'a', cwd=workspace)
    folder = old / 'worktrees' / 'prj_1' / 'tsk_1'
    folder.parent.mkdir(parents=True)
    git('worktree', 'add', '-q', '--detach', str(folder), 'HEAD', cwd=workspace)
    (old / 'seal-key').write_text('k' * 64)
    with sqlite3.connect(old / 'office.db') as conn:
        conn.execute('CREATE TABLE projects (project_id TEXT PRIMARY KEY, root_path TEXT)')
        conn.executemany('INSERT INTO projects VALUES (?,?)', [('prj_1', str(workspace)), ('prj_cli', '/srv/other')])
    return old


def test_the_data_moves_once_with_its_projects_and_task_folders(tmp_path):
    old = old_data(tmp_path)
    new = tmp_path / 'siamang' / 'data' / 'web'
    assert move_data.main(old, new) == 0
    with sqlite3.connect(new / 'office.db') as conn:
        roots = dict(conn.execute('SELECT project_id, root_path FROM projects'))
    assert roots == {'prj_1': str(new / 'workspaces' / 'prj_1'), 'prj_cli': '/srv/other'}  # only its own folders
    assert (new / 'seal-key').read_text() == 'k' * 64 and (new / 'workspaces' / 'prj_1' / 'app.py').is_file()
    folder = new / 'worktrees' / 'prj_1' / 'tsk_1'
    assert git('rev-parse', '--show-toplevel', cwd=folder) == str(folder.resolve())  # the task folder still works
    assert str(folder.resolve()) in git('worktree', 'list', cwd=new / 'workspaces' / 'prj_1')
    assert old.is_symlink() and old.resolve() == new.resolve()  # the old path still leads there
    assert move_data.main(old, new) == 0  # a second start changes nothing


def test_nothing_moves_into_a_folder_already_in_use(tmp_path):
    old = old_data(tmp_path)
    new = tmp_path / 'data' / 'web'
    new.mkdir(parents=True)
    (new / 'other.txt').write_text('x')
    assert move_data.main(old, new) == 1
    assert (old / 'office.db').is_file() and not old.is_symlink()


def test_a_new_install_has_nothing_to_move(tmp_path):
    assert move_data.main(tmp_path / 'none', tmp_path / 'data' / 'web') == 0
    assert not (tmp_path / 'data').exists()
