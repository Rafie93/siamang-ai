import { it, expect } from 'vitest'
import { permitted, proxy, trusted, equal, sessionCookie, SESSION_COOKIE } from '../scripts/gateway.mjs'
it('restricts authority and transport', () => {
  expect(permitted('POST', '/v0/tasks')).toBe(true)
  expect(permitted('POST', '/v0/projects')).toBe(true)
  expect(permitted('POST', '/v0/projects/prj_a')).toBe(false)
  expect(permitted('POST', '/v0/shell')).toBe(false)
  expect(permitted('GET', '/v0/tasks/tsk_abc/reports')).toBe(true)
  expect(permitted('DELETE', '/v0/tasks')).toBe(false)
})
it('rejects cross origin and rebinding hosts', () => {
  expect(
    trusted({ headers: { host: '127.0.0.1:5173', origin: 'https://evil.test' } }, '127.0.0.1:5173'),
  ).toBe(false)
  expect(trusted({ headers: { host: 'evil.test' } }, '127.0.0.1:5173')).toBe(false)
  expect(equal(undefined, 'abc')).toBe(false)
})
it('allows the task conversation and nothing beside it', () => {
  expect(permitted('POST', '/v0/projects/prj_a/drafts')).toBe(true)
  expect(permitted('POST', '/v0/projects/prj_a/drafts/dft_b/confirm')).toBe(true)
  expect(permitted('GET', '/v0/projects/prj_a/drafts/dft_b')).toBe(true)
  expect(permitted('POST', '/v0/projects/prj_a/drafts/dft_b/delete')).toBe(false)
  expect(permitted('POST', '/v0/projects/prj_a/drafts/../x')).toBe(false)
})
it('allows choosing models and documents on exactly their settings routes', () => {
  expect(permitted('GET', '/v0/settings/models')).toBe(true)
  expect(permitted('POST', '/v0/settings/models')).toBe(true)
  expect(permitted('GET', '/v0/settings/documents')).toBe(true)
  expect(permitted('POST', '/v0/settings/documents')).toBe(true)
  expect(permitted('POST', '/v0/settings/documents/x')).toBe(false)
  expect(permitted('POST', '/v0/settings')).toBe(false)
  expect(permitted('POST', '/v0/settings/providers')).toBe(false)
  expect(permitted('POST', '/v0/settings/models/x')).toBe(false)
})
it('allows reading tokens and time of a task and a project, and never writing them', () => {
  expect(permitted('GET', '/v0/tasks/tsk_abc/usage')).toBe(true)
  expect(permitted('GET', '/v0/projects/prj_a/usage')).toBe(true)
  expect(permitted('POST', '/v0/tasks/tsk_abc/usage')).toBe(false)
  expect(permitted('POST', '/v0/projects/prj_a/usage')).toBe(false)
  expect(permitted('GET', '/v0/projects/prj_a/usage/x')).toBe(false)
  expect(permitted('GET', '/v0/usage')).toBe(false)
})
it('allows dividing the work again, the action behind the Bagi ulang button', () => {
  expect(permitted('POST', '/v0/tasks/tsk_abc/work-division')).toBe(true)
  expect(permitted('GET', '/v0/tasks/tsk_abc/work-division')).toBe(false)
})
it('reads the whole session value from the cookie header, and nothing else', () => {
  expect(sessionCookie(`${SESSION_COOKIE}=abc`)).toBe('abc')
  expect(sessionCookie(`other=1; ${SESSION_COOKIE}=abc; last=2`)).toBe('abc')
  expect(sessionCookie(`not_${SESSION_COOKIE}=abc`)).toBeUndefined()
  expect(sessionCookie(undefined)).toBeUndefined()
})
it('allows editing a diagram and reading the edits, and nothing beside them', () => {
  expect(permitted('POST', '/v0/tasks/tsk_abc/documents/class_diagram/diagrams/0')).toBe(true)
  expect(permitted('GET', '/v0/tasks/tsk_abc/document-edits')).toBe(true)
  expect(permitted('POST', '/v0/tasks/tsk_abc/document-edits')).toBe(false)
  expect(permitted('POST', '/v0/tasks/tsk_abc/design-edits/send')).toBe(true)
  expect(permitted('GET', '/v0/tasks/tsk_abc/design-edits/send')).toBe(false)
  expect(permitted('POST', '/v0/tasks/tsk_abc/documents')).toBe(false)
  expect(permitted('POST', '/v0/tasks/tsk_abc/documents/class_diagram/diagrams/x')).toBe(false)
  expect(permitted('POST', '/v0/tasks/tsk_abc/documents/../../x/diagrams/0')).toBe(false)
})
it('allows asking one agent about a task or a project, and nothing beside it', () => {
  expect(permitted('GET', '/v0/tasks/tsk_abc/agents/designer/chat')).toBe(true)
  expect(permitted('POST', '/v0/tasks/tsk_abc/agents/designer/chat')).toBe(true)
  expect(permitted('GET', '/v0/projects/prj_a/agents/analyst/chat')).toBe(true)
  expect(permitted('POST', '/v0/projects/prj_a/agents/analyst/chat')).toBe(true)
  expect(permitted('POST', '/v0/tasks/tsk_abc/agents/designer')).toBe(false)
  expect(permitted('POST', '/v0/tasks/tsk_abc/agents/../chat')).toBe(false)
  expect(permitted('POST', '/v0/tasks/tsk_abc/agents/Designer/chat')).toBe(false)
  expect(permitted('POST', '/v0/projects/prj_a/agents/qa/chat/x')).toBe(false)
})
it('allows the account settings on exactly their routes', () => {
  expect(permitted('GET', '/v0/settings/github')).toBe(true)
  expect(permitted('POST', '/v0/settings/github')).toBe(true)
  expect(permitted('POST', '/v0/settings/github/disconnect')).toBe(true)
  expect(permitted('GET', '/v0/settings/claude')).toBe(true)
  expect(permitted('POST', '/v0/settings/claude/login')).toBe(true)
  expect(permitted('GET', '/v0/settings/github/disconnect')).toBe(false)
  expect(permitted('POST', '/v0/settings/claude')).toBe(false)
  expect(permitted('POST', '/v0/settings/claude/code')).toBe(true)
  expect(permitted('GET', '/v0/settings/claude/code')).toBe(false)
  expect(permitted('POST', '/v0/settings/claude/logout')).toBe(false)
  expect(permitted('GET', '/v0/settings/github/token')).toBe(false)
})

it('lets a rejected proposal be reopened, and nothing else under it', () => {
  expect(permitted('POST', '/v0/approvals/req_abc123')).toBe(true)
  expect(permitted('POST', '/v0/approvals/req_abc123/reopen')).toBe(true)
  expect(permitted('GET', '/v0/approvals/req_abc123/reopen')).toBe(false)
  expect(permitted('POST', '/v0/approvals/req_abc123/delete')).toBe(false)
})

it('lets the owner open a project folder, through one fixed route', () => {
  expect(permitted('POST', '/v0/projects/prj_abc/folder/open')).toBe(true)
  expect(permitted('GET', '/v0/projects/prj_abc/folder/open')).toBe(false)
  expect(permitted('POST', '/v0/projects/prj_abc/folder/delete')).toBe(false)
})

it('refuses an unknown route with a code the page can explain', async () => {
  const res = { status: 0, headers: {}, body: '' }
  res.writeHead = (status, headers = {}) => Object.assign(res, { status, headers }) && res
  res.end = body => Object.assign(res, { body })
  await proxy({ method: 'POST', url: '/api/v0/projects/prj_a/folder/remove' }, res, {
    backend: 'http://x',
    token: 't',
  })
  expect(res.status).toBe(404)
  expect(res.headers['content-type']).toBe('application/json')
  expect(JSON.parse(res.body)).toEqual({ error: { code: 'route_not_allowed' } })
})
