<script setup>
defineProps({
  light: { type: Boolean, default: false },
})
</script>

<template>
  <span class="logo" :class="{ light }">
    <svg class="mark" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#145238" />
      <path d="M20 8c6 6 9 11 9 15a9 9 0 0 1-18 0c0-4 3-9 9-15z" fill="#f59e0b" />
      <path d="M20 14c2.5 3 4 5.5 4 8" stroke="#fff4dc" stroke-width="2" stroke-linecap="round" fill="none" />
    </svg>
    <span class="text">
      <strong>Rubicon</strong>
      <small>Food Products</small>
    </span>
  </span>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--green-900);
}

.logo.light {
  color: var(--white);
}

.mark {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
}

.text {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}

.text strong {
  font-size: 1.2rem;
  letter-spacing: 0.02em;
}

.text small {
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.75;
}
</style>
