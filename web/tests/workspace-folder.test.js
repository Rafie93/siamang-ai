import { it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

let store
vi.mock('../src/stores/office', () => ({ useOfficeStore: () => store }))
const { default: WorkspaceFolder } = await import('../src/components/WorkspaceFolder.vue')

beforeEach(() => {
  store = { busy: false, openFolder: vi.fn() }
})

const local = {
  kind: 'local',
  default_branch: 'main',
  folder: '~/web/siamang/data/web/workspaces/prj_1',
  task_folder: '~/web/siamang/data/web/worktrees/prj_1/tsk_1',
}

it('shows where the code is, and opens that folder through the store', async () => {
  const wrapper = mount(WorkspaceFolder, { props: { workspace: local, projectId: 'prj_1', taskId: 'tsk_1' } })
  expect(wrapper.text()).toContain('Folder proyek')
  expect(wrapper.text()).toContain(local.folder)
  expect(wrapper.text()).toContain('Folder kerja task')
  await wrapper
    .findAll('button')
    .find(b => b.text().includes('Buka folder'))
    .trigger('click')
  expect(store.openFolder).toHaveBeenCalledWith('prj_1', 'project', 'tsk_1')
})

it('shows nothing without a workspace, and no task folder once it is gone', () => {
  expect(mount(WorkspaceFolder, { props: { workspace: null, projectId: 'prj_1' } }).text()).toBe('')
  const done = mount(WorkspaceFolder, {
    props: { workspace: { ...local, task_folder: null }, projectId: 'prj_1', taskId: 'tsk_1' },
  })
  expect(done.text()).toContain('Folder proyek')
  expect(done.text()).not.toContain('Folder kerja task')
})
