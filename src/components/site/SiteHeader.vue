<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import SiteLogo from './SiteLogo.vue'
import { nav } from '@/content/site'

const open = ref(false)
</script>

<template>
  <header class="site-header">
    <div class="container bar">
      <RouterLink to="/" class="brand" aria-label="Rubicon Food Products home" @click="open = false">
        <SiteLogo />
      </RouterLink>

      <button
        class="menu-toggle"
        type="button"
        :aria-expanded="open"
        aria-controls="site-nav"
        aria-label="Toggle navigation"
        @click="open = !open"
      >
        <span /><span /><span />
      </button>

      <nav id="site-nav" class="nav" :class="{ open }">
        <RouterLink
          v-for="item in nav"
          :key="item.href"
          :to="{ path: '/', hash: item.href }"
          class="nav-link"
          @click="open = false"
          >{{ item.label }}</RouterLink
        >
        <RouterLink to="/login" class="btn btn-dark login" @click="open = false">Login</RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  height: var(--header-h);
  background: rgba(255, 250, 242, 0.92);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
}

.bar {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand {
  text-decoration: none;
}

.nav {
  display: flex;
  align-items: center;
  gap: 28px;
}

.nav-link {
  text-decoration: none;
  font-weight: 500;
  font-size: 0.95rem;
  color: var(--ink);
}

.nav-link:hover {
  color: var(--mango-600);
}

.login {
  padding: 9px 22px;
}

.menu-toggle {
  display: none;
  flex-direction: column;
  gap: 5px;
  padding: 10px;
  background: none;
  border: 0;
  cursor: pointer;
}

.menu-toggle span {
  width: 22px;
  height: 2px;
  background: var(--green-900);
  border-radius: 2px;
}

@media (max-width: 900px) {
  .menu-toggle {
    display: flex;
  }

  .nav {
    position: absolute;
    top: var(--header-h);
    left: 0;
    right: 0;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    padding: 8px 24px 20px;
    background: var(--cream);
    border-bottom: 1px solid var(--line);
    box-shadow: var(--shadow);
    display: none;
  }

  .nav.open {
    display: flex;
  }

  .nav-link {
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }

  .login {
    margin-top: 16px;
  }
}
</style>
