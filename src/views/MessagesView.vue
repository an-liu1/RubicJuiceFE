<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { account, api, canPublish } from '../session'
import './website.css'
const statuses = { new: 'New', in_progress: 'In progress', resolved: 'Resolved' }
const rows = ref([]),
  filter = ref(''),
  search = ref(''),
  current = ref(''),
  busy = ref(false),
  error = ref('')
const filtered = computed(() =>
  rows.value.filter(
    (m) =>
      (!filter.value || filter.value === m.status) &&
      [m.name, m.company, m.email, m.intent, m.message]
        .join(' ')
        .toLowerCase()
        .includes(search.value.trim().toLowerCase()),
  ),
)
const selected = computed(
  () => filtered.value.find((m) => m._id === current.value) || filtered.value[0],
)
watch([search, filter], () => {
  current.value = ''
})
const date = (value) =>
  new Date(value).toLocaleString('en-CA', {
    timeZone: 'America/Toronto',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
async function load() {
  busy.value = true
  error.value = ''
  try {
    rows.value = await api('contact-messages')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
async function update(m, status) {
  busy.value = true
  error.value = ''
  try {
    await api('contact-messages/' + m._id, 'PATCH', { status })
    m.status = status
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>
<template>
  <div class="desk">
    <div class="container">
      <div class="bar">
        <RouterLink to="/admin">← My account</RouterLink
        ><RouterLink to="/admin/website">Website Content</RouterLink>
      </div>
      <div class="bar">
        <h1>Messages</h1>
        <button @click="load" :disabled="busy">Refresh</button>
      </div>
      <div class="tools">
        <input
          type="search"
          aria-label="Search messages"
          v-model="search"
          placeholder="Search people, companies and messages"
        /><select v-model="filter" aria-label="Message status">
          <option value="">All statuses</option>
          <option v-for="(label, key) in statuses" :key="key" :value="key">{{ label }}</option>
        </select>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <div class="split" v-if="selected">
        <div class="surface rail">
          <button
            v-for="m in filtered"
            :key="m._id"
            :class="{ chosen: selected === m }"
            @click="current = m._id"
          >
            <small>{{ statuses[m.status] }} · {{ date(m.createdAt) }}</small
            ><strong>{{ m.name }} · {{ m.company }}</strong
            ><small>{{ m.intent }}</small>
          </button>
        </div>
        <article class="surface">
          <div class="bar">
            <h2>{{ selected.company }}</h2>
            <strong>{{ selected.intent }}</strong>
          </div>
          <div>
            {{ selected.name }} · <a :href="'mailto:' + selected.email">{{ selected.email }}</a>
            <div v-if="selected.phone">{{ selected.phone }}</div>
          </div>
          <small
            >{{ date(selected.createdAt) }} Toronto · Email notification:
            {{ selected.notification }}</small
          >
          <p class="message">{{ selected.message }}</p>
          <div class="tools">
            <button
              v-for="(label, key) in statuses"
              :key="key"
              :class="{ primary: key === selected.status }"
              :disabled="busy || !canPublish(account, true) || key === selected.status"
              @click="update(selected, key)"
            >
              {{ label }}
            </button>
          </div>
        </article>
      </div>
      <p v-else class="surface">{{ busy ? 'Loading messages…' : 'No messages found.' }}</p>
    </div>
  </div>
</template>
