import { it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { account, api } from '../../session'
import Users from '../UsersView.vue'
vi.mock('../../session', () => ({
  account: { value: { id: 'owner', role: 'superadmin' } },
  api: vi.fn(),
}))
afterEach(() => vi.restoreAllMocks())
it('applies a built-in template and saves a restricted user scope', async () => {
  const u = {
    id: 'abc',
    role: 'admin',
    clientScope: 'all',
    name: 'Warehouse',
    email: 'a@example.com',
    status: 'active',
    permissions: { users: 'edit' },
    canExport: true,
    permVersion: 4,
  }
  const t = {
    _id: 'admin',
    name: 'Admin default',
    role: 'admin',
    permissions: u.permissions,
    canExport: true,
  }
  api.mockImplementation(
    async (path) =>
      ({
        users: [u],
        clients: [{ name: 'Fruit', _id: 'fruit' }],
        'permission-templates': {
          modules: { admin: { users: 'User management' } },
          templates: [t],
        },
      })[path] || {},
  )
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: Users }],
  })
  await router.push('/')
  const wrapper = mount(Users, { global: { plugins: [router] } })
  const dialog = wrapper.get('dialog').element
  dialog.showModal = () => {
    dialog.open = true
  }
  dialog.close = () => {
    dialog.open = false
    dialog.dispatchEvent(new Event('close'))
  }
  await flushPromises()
  const click = async (label) =>
    wrapper
      .findAll('button')
      .find((b) => b.text() === label)
      .trigger('click')
  await click('Manage')
  await click('Permissions')
  await wrapper.get('dialog input[type=checkbox]').setValue(false)
  await wrapper.get('.rule select').setValue('view')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(api).toHaveBeenCalledWith(
    'users/abc/permissions',
    'PUT',
    expect.objectContaining({ clientScope: [], permissions: { users: 'view' }, permVersion: 4 }),
  )
  await click('Permission templates')
  await click('Apply to users')
  await wrapper.get('dialog input[type=checkbox]').setValue(true)
  expect(wrapper.get('dialog .primary').text()).toBe('Apply to 1 users')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(api).toHaveBeenCalledWith('permission-templates/admin/apply', 'POST', { userIds: ['abc'] })
  account.value = { id: 'abc', role: 'admin' }
  wrapper.unmount()
})
