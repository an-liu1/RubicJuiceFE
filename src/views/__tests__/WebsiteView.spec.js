import { it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import Website from '../WebsiteView.vue'
import ContactForm from '../../components/site/ContactForm.vue'
import defaults from '../../content/defaults.json'
import { api } from '../../session'
vi.mock('../../session', () => ({
  account: { value: { role: 'superadmin' } },
  canPublish: () => true,
  api: vi.fn(),
}))
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it('previews local changes and publishes only after the revised draft is saved', async () => {
  const doc = {
    revision: 0,
    blocks: structuredClone(defaults.home),
    published: defaults.home,
    history: [],
    publishedAt: new Date().toISOString(),
  }
  api.mockImplementation(async (path, method, data) => {
    if (method === 'PUT') {
      doc.blocks = JSON.parse(JSON.stringify(data.blocks))
      doc.revision++
    }
    if (method === 'POST') doc.published = doc.blocks
    return structuredClone(doc)
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => ({ blocks: doc.published }) })),
  )
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: Website }],
  })
  await router.push('/admin/website')
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  await flushPromises()
  const click = async (text) =>
    wrapper
      .findAll('button')
      .find((b) => b.text() === text)
      .trigger('click')
  await wrapper.findAll('input[maxlength="200"]')[1].setValue('Preview this title')
  await click('Preview')
  expect(wrapper.get('h1').text()).toBe('Preview this title')
  expect(wrapper.get('form button').attributes('disabled')).toBeDefined()
  await click('Back to editor')
  await click('Save draft')
  await flushPromises()
  expect(doc.published[0].title).not.toBe('Preview this title')
  await click('Publish')
  await flushPromises()
  expect(api).toHaveBeenCalledWith('cms/home/publish', 'POST', { revision: 1 })
  expect(doc.published[0].title).toBe('Preview this title')
  wrapper.unmount()
})
it('sends a single inquiry with all fields and confirms receipt', async () => {
  const send = vi.fn(async () => ({ ok: true, json: async () => ({ ok: true }) }))
  vi.stubGlobal('fetch', send)
  const wrapper = mount(ContactForm, { global: { stubs: { RouterLink: true } } })
  for (const [key, value] of Object.entries({
    name: 'Tester',
    email: 'test@example.org',
    company: 'Example',
    message: 'Test inquiry',
  }))
    await wrapper.get('[name=' + key + ']').setValue(value)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(send).toHaveBeenCalledTimes(1)
  expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
    intent: 'Co-packing',
    website: '',
    message: 'Test inquiry',
  })
  expect(wrapper.text()).toContain('received')
})
