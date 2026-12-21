<script setup>
defineProps({
  name: { type: String, required: true },
})
</script>

<template>
  <svg
    class="service-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'factory'">
      <path d="M3 21V10l6 4V10l6 4V6l6 3v12z" />
      <path d="M7 17h2M12 17h2M17 17h2" />
    </template>
    <template v-else-if="name === 'flask'">
      <path d="M9 3h6M10 3v6L4.5 18.5A1.6 1.6 0 0 0 5.9 21h12.2a1.6 1.6 0 0 0 1.4-2.5L14 9V3" />
      <path d="M7.5 15h9" />
    </template>
    <template v-else-if="name === 'box'">
      <path d="M8 3h8l1 4v14H7V7z" />
      <path d="M7 7h10M12 3V1.5" />
      <path d="M10 12h4" />
    </template>
    <template v-else-if="name === 'drum'">
      <ellipse cx="12" cy="5" rx="7" ry="2.5" />
      <path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5" />
      <path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" />
    </template>
    <template v-else-if="name === 'truck'">
      <path d="M2 6h11v10H2zM13 10h4l4 3v3h-8" />
      <circle cx="6.5" cy="17.5" r="1.8" />
      <circle cx="16.5" cy="17.5" r="1.8" />
    </template>
    <template v-else>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4M7 12l3-3 2 2 4-4" />
    </template>
  </svg>
</template>

<style scoped>
.service-icon {
  width: 26px;
  height: 26px;
}
</style>
