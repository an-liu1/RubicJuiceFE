<script setup>
import { RouterLink } from 'vue-router'
import { company } from '@/content/site'
</script>

<template>
  <section class="login-page">
    <div class="panel">
      <span class="eyebrow">Customer portal</span>
      <h1>Coming soon</h1>
      <p>
        Online sign-in for Rubicon staff and co-packing customers is being built. In the
        meantime, please contact us by phone.
      </p>
      <a :href="company.phoneHref" class="phone">{{ company.phone }}</a>
      <RouterLink to="/" class="btn btn-dark">Back to home</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.login-page {
  min-height: calc(100vh - var(--header-h) - 220px);
  display: grid;
  place-items: center;
  padding: 64px 24px;
}

.panel {
  width: 100%;
  max-width: 440px;
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 40px;
  text-align: center;
  display: grid;
  gap: 16px;
  justify-items: center;
}

h1 {
  font-size: 2rem;
}

p {
  color: var(--muted);
}

.phone {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--green-800);
  text-decoration: none;
}
</style>
