<script setup>
import { RouterLink } from 'vue-router'
import SiteLogo from './SiteLogo.vue'
import { contact, nav } from '@/content/site'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <div class="container grid">
      <div>
        <SiteLogo light />
        <p class="about">{{ contact?.footer }}</p>
      </div>

      <div>
        <h3>Explore</h3>
        <ul>
          <li v-for="item in nav" :key="item.href">
            <RouterLink :to="{ path: '/', hash: item.href }">{{ item.label }}</RouterLink>
          </li>
          <li><RouterLink to="/privacy">Privacy policy</RouterLink></li>
          <li><RouterLink to="/contact">Contact us</RouterLink></li>
          <li><RouterLink to="/login">Customer login</RouterLink></li>
        </ul>
      </div>

      <div>
        <h3>Contact</h3>
        <address v-if="contact">
          <span v-for="line in contact.address.split('\n')" :key="line">{{ line }}</span>
          <a :href="'tel:' + contact.phone.replace(/[^+\d]/g, '')">{{ contact.phone }}</a>
          <a v-if="contact.email" :href="`mailto:${contact.email}`">{{ contact.email }}</a>
        </address>
      </div>
    </div>

    <div class="container bottom">
      <span>© {{ year }} Rubicon Food Products. All rights reserved.</span>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  background: var(--green-900);
  color: rgba(255, 255, 255, 0.8);
  padding-top: 56px;
}

.grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1.2fr;
  gap: 40px;
  padding-bottom: 40px;
}

.about {
  margin-top: 16px;
  max-width: 280px;
  font-size: 0.95rem;
}

h3 {
  color: var(--white);
  font-size: 0.95rem;
  margin-bottom: 14px;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

a {
  text-decoration: none;
}

a:hover {
  color: var(--mango-500);
}

address {
  font-style: normal;
  display: grid;
  gap: 4px;
}

.bottom {
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  padding-top: 20px;
  padding-bottom: 24px;
  font-size: 0.85rem;
}

@media (max-width: 720px) {
  .grid {
    grid-template-columns: 1fr;
    gap: 28px;
  }
}
</style>
