import { ref } from 'vue'

export const account = ref(null)
let token
let restoring

export async function auth(path, body = {}) {
  const response = await fetch('/api/v1/auth/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'same-origin',
  })
  if (!response.ok) {
    const message =
      response.status === 429
        ? 'Too many attempts. Please wait.'
        : response.status === 400
          ? 'Check your input and avoid recently used passwords.'
          : response.status === 401
            ? 'Check your credentials or start again. Five failed attempts lock your account for 15 minutes.'
            : 'Sign-in is temporarily unavailable.'
    throw new Error(message)
  }
  const data = await response.json()
  if (data.accessToken) {
    token = data.accessToken
    account.value = data.user
  }
  return data
}

export async function restore() {
  if (restoring) return restoring
  restoring = (async () => {
    if (token) {
      const res = await fetch('/api/v1/auth/me', { headers: { Authorization: 'Bearer ' + token } })
      if (res.ok) return (account.value = await res.json())
    }
    return (await auth('refresh')).user
  })()
    .catch(() => {
      account.value = null
      token = undefined
      return null
    })
    .finally(() => {
      restoring = undefined
    })
  return restoring
}

export async function logout() {
  await auth('logout')
  account.value = null
  token = undefined
}
