<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '../session'

const router = useRouter()
const stage = ref('login')
const email = ref('')
const password = ref('')
const code = ref('')
const error = ref('')
const busy = ref(false)
const setup = ref(null)
const codes = ref([])
let challenge = location.hash.match(/^#setup=([a-f0-9]{64})$/)?.[1]
if (challenge) {
  stage.value = 'change'
  history.replaceState(history.state, '', location.pathname)
}
let home
const title = computed(
  () =>
    ({
      login: 'Sign in',
      change: 'Choose a new password',
      enroll: 'Set up your authenticator',
      mfa: 'Verify your sign-in',
      backup: 'Save your recovery codes',
    })[stage.value],
)

function reset() {
  password.value = code.value = error.value = ''
  stage.value = 'login'
  setup.value = challenge = null
  codes.value = []
}

async function submit() {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    if (stage.value === 'backup') return await router.replace(home)
    if (['login', 'change'].includes(stage.value)) {
      const result =
        stage.value === 'login'
          ? await auth('login', { email: email.value.trim(), password: password.value })
          : await auth('change-password', { challenge, password: password.value })
      password.value = ''
      challenge = result.challenge
      if (result.next === 'enroll') {
        try {
          setup.value = await auth('mfa/enroll', { challenge })
        } catch (err) {
          reset()
          throw err
        }
      }
      stage.value = result.next
      return
    }
    const response = await auth(stage.value === 'enroll' ? 'mfa/verify-enroll' : 'login/mfa', {
      challenge,
      code: code.value.trim().toLowerCase(),
    })
    setup.value = challenge = null
    home = response.user.home
    if (response.recoveryCodes) {
      codes.value = response.recoveryCodes
      stage.value = 'backup'
    } else await router.replace(home)
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
    code.value = ''
  }
}
</script>

<template>
  <section class="login-page">
    <form class="panel" @submit.prevent="submit">
      <span class="eyebrow">Rubicon · Secure access</span>
      <h1 aria-live="polite">{{ title }}</h1>
      <template v-if="stage === 'login'">
        <label
          >Email address<input
            v-model="email"
            type="email"
            autocomplete="username"
            required
            maxlength="254"
        /></label>
        <label
          >Password<input
            v-model="password"
            type="password"
            autocomplete="current-password"
            maxlength="128"
            required
        /></label>
      </template>
      <template v-else-if="stage === 'change'">
        <p>
          Use at least 10 characters, including a letter and a number. Avoid your last three
          passwords.
        </p>
        <label
          >New password<input
            v-model="password"
            type="password"
            minlength="10"
            maxlength="128"
            autocomplete="new-password"
            required
        /></label>
      </template>
      <template v-else-if="stage === 'backup'">
        <p>
          Each code works once if you lose your phone. Save them somewhere private before
          continuing.
        </p>
        <pre>{{ codes.join('\n') }}</pre>
        <a
          download="Rubicon-recovery-codes.txt"
          :href="'data:text/plain;charset=utf-8,' + encodeURIComponent(codes.join('\n'))"
          >Download recovery codes</a
        >
      </template>
      <template v-else>
        <template v-if="setup">
          <p>
            In Microsoft Authenticator, add an Other account and scan this QR code. Enter the
            six-digit code to finish.
          </p>
          <img :src="setup.qr" alt="Authenticator setup QR code" width="208" height="208" />
          <details>
            <summary>Enter a setup key manually</summary>
            <code>{{ setup.secret }}</code>
          </details>
        </template>
        <p v-else>Enter the six-digit code from your authenticator or a one-time recovery code.</p>
        <label
          >Verification code<input
            v-model="code"
            autocomplete="one-time-code"
            :pattern="setup ? '[0-9]{6}' : '([0-9]{6}|[0-9a-fA-F]{20})'"
            required
        /></label>
      </template>
      <p v-if="error" role="alert">{{ error }}</p>
      <button class="btn btn-dark" :disabled="busy">
        {{ busy ? 'Please wait…' : stage === 'backup' ? 'I saved my codes' : 'Continue' }}
      </button>
      <button
        v-if="!['login', 'backup'].includes(stage)"
        type="button"
        :disabled="busy"
        @click="reset"
      >
        Start again
      </button>
      <RouterLink v-if="stage === 'login'" to="/">Back to home</RouterLink>
    </form>
  </section>
</template>

<style scoped>
.login-page {
  min-height: calc(100vh - var(--header-h));
  display: grid;
  place-items: center;
  padding: 48px 20px;
  background: radial-gradient(ellipse at top left, var(--green-100), transparent 60%), var(--cream);
}
.panel {
  width: min(100%, 440px);
  display: grid;
  gap: 18px;
  padding: clamp(24px, 5vw, 40px);
  background: white;
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: var(--shadow);
  min-width: 0;
}
h1 {
  font-size: 2rem;
  line-height: 1.12;
  color: var(--green-900);
}
label {
  display: grid;
  gap: 6px;
  font-weight: 600;
  font-size: 0.95rem;
}
input {
  width: 100%;
  padding: 12px;
  font: inherit;
  border-radius: 9px;
  border: 1px solid #a9b8ae;
}
input:focus {
  outline: 2px solid var(--green-700);
}
a,
summary {
  color: var(--green-700);
  text-decoration: underline;
  cursor: pointer;
}
img,
a {
  justify-self: center;
}
button[type='button'] {
  border: 0;
  background: none;
  cursor: pointer;
}
pre {
  background: var(--green-100);
  padding: 12px;
  text-align: center;
}
code {
  overflow-wrap: anywhere;
}
[role='alert'] {
  color: #99223a;
}
</style>
