<script setup>
import { ref, onMounted } from 'vue'
import { RouterView } from 'vue-router'
import SiteHeader from './components/site/SiteHeader.vue'
import SiteFooter from './components/site/SiteFooter.vue'
import { refreshPage } from './content/site'
const notice = ref(true)
onMounted(() => {
  Promise.allSettled([refreshPage('home'), refreshPage('privacy')])
  try {
    notice.value = localStorage.getItem('rubicon-notice') !== 'seen'
  } catch {
    notice.value = true
  }
})
function dismiss() {
  notice.value = false
  try {
    localStorage.setItem('rubicon-notice', 'seen')
  } catch {
    /* Storage may be disabled. */
  }
}
</script>
<template>
  <SiteHeader />
  <main><RouterView /></main>
  <SiteFooter />
  <aside v-if="notice" aria-label="Cookie notice">
    We use essential cookies for secure sign-in.
    <RouterLink to="/privacy">Privacy policy</RouterLink><button @click="dismiss">Got it</button>
  </aside>
</template>
<style scoped>
aside {
  position: fixed;
  bottom: 14px;
  left: 14px;
  right: 14px;
  max-width: 640px;
  margin: auto;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 60;
}
aside button {
  border: 0;
  background: var(--green-800);
  color: white;
  padding: 10px 16px;
  border-radius: 20px;
  white-space: nowrap;
  cursor: pointer;
}
@media (max-width: 520px) {
  aside {
    flex-wrap: wrap;
  }
}
</style>
