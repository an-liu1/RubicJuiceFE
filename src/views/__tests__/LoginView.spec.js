import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import router from '../../router'
import LoginView from '../LoginView.vue'
import { logout } from '../../session'

afterEach(() => vi.unstubAllGlobals())
const json = (data, status = 200) => ({ ok: status === 200, status, json: async () => data })

it('redirects unauthenticated visitors and requires enrollment before entering the portal', async () => {
  const user = { name: 'Sample', role: 'client', home: '/portal' }
  const api = vi
    .fn()
    .mockResolvedValueOnce(json({}, 401))
    .mockResolvedValueOnce(json({ next: 'change', challenge: 'first' }))
    .mockResolvedValueOnce(json({ next: 'enroll', challenge: 'second' }))
    .mockResolvedValueOnce(json({ qr: 'data:image/png;base64,AA==', secret: 'TESTKEY' }))
    .mockResolvedValueOnce(json({ accessToken: 'test', user, recoveryCodes: ['aabbcc'] }))
    .mockResolvedValueOnce(json(user))
    .mockResolvedValueOnce(json(user))
    .mockResolvedValueOnce(json(user))
    .mockResolvedValueOnce(json({ ok: true }))
  vi.stubGlobal('fetch', api)
  window.scrollTo = vi.fn()
  await router.push('/admin')
  expect(router.currentRoute.value.path).toBe('/login')
  const wrapper = mount(LoginView, { global: { plugins: [router] } })
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  await wrapper.get('[type=email]').setValue('test@example.org')
  await wrapper.get('[type=password]').setValue('initial123')
  await submit()
  expect(wrapper.text()).toContain('Choose a new password')
  await wrapper.get('[type=password]').setValue('changed1234')
  await submit()
  expect(wrapper.get('code').text()).toBe('TESTKEY')
  await wrapper.get('[autocomplete=one-time-code]').setValue('123456')
  await submit()
  expect(wrapper.get('a[download]').attributes('href')).toContain('aabbcc')
  expect(wrapper.find('img').exists()).toBe(false)
  await submit()
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/portal'))
  await router.push('/admin')
  expect(router.currentRoute.value.path).toBe('/portal')
  expect(api.mock.calls.slice(0, 5).map(([url]) => url)).toEqual(
    ['refresh', 'login', 'change-password', 'mfa/enroll', 'mfa/verify-enroll'].map(
      (p) => '/api/v1/auth/' + p,
    ),
  )
  wrapper.unmount()
  api.mockReset().mockResolvedValue(json({ ok: true }))
  await logout()
})
