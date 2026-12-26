<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { account, logout, canManage, canPublish } from '../session'
const router = useRouter()
const failed = ref(false)
async function signOut() {
  try {
    await logout()
    await router.replace('/login')
  } catch {
    failed.value = true
  }
}
</script>
<template>
  <section v-if="account" class="account" :class="{ client: account.role === 'client' }">
    <span class="eyebrow">{{
      account.role === 'client' ? 'Customer Portal' : 'Rubicon Internal'
    }}</span>
    <h1>Welcome, {{ account.name }}</h1>
    <p>{{ account.email }} · {{ account.role }}</p>
    <p v-if="canManage(account)" style="margin-top: 24px">
      <RouterLink class="btn btn-primary" to="/admin/users">Users &amp; permissions</RouterLink>
    </p>
    <div
      v-if="canPublish(account)"
      style="display: flex; flex-wrap: wrap; gap: 12px; margin-top: 16px"
    >
      <RouterLink class="btn btn-dark" to="/admin/website">Website Content</RouterLink
      ><RouterLink class="btn btn-dark" to="/admin/messages">Messages</RouterLink>
    </div>
    <p v-if="failed" role="alert">Could not sign out. Please retry.</p>
    <button class="btn btn-dark" @click="signOut">Sign out</button>
  </section>
</template>
<style scoped>
.account {
  padding: 10vh 8%;
  min-height: 65vh;
  background: var(--green-100);
}
.client {
  background: var(--mango-100);
}
h1 {
  font-size: clamp(2rem, 5vw, 4rem);
  color: var(--green-900);
  overflow-wrap: anywhere;
}
button {
  margin-top: 2rem;
}
</style>
