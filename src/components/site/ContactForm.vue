<script setup>
import { ref } from 'vue'
defineProps({ preview: Boolean })
const sending = ref(false),
  sent = ref(false),
  error = ref('')
async function submit(event) {
  if (sending.value) return
  const data = Object.fromEntries(new FormData(event.target))
  sending.value = true
  error.value = ''
  try {
    const response = await fetch('/api/v1/public/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      error.value =
        response.status === 429
          ? 'Please wait a minute before sending another inquiry.'
          : response.status === 400
            ? 'Check your contact details and message.'
            : 'We could not save your message. Please try again.'
      return
    }
    if (!(await response.json()).ok) throw new Error()
    sent.value = true
  } catch {
    error.value = 'Please check your connection and try again.'
  } finally {
    sending.value = false
  }
}
</script>
<template>
  <div v-if="sent" role="status">
    <h3>Thank you for getting in touch.</h3>
    <p>Your message has been received.</p>
    <button class="btn btn-dark" @click="sent = false">Send another inquiry</button>
  </div>
  <form v-else @submit.prevent="!preview && submit($event)">
    <label>Your name<input name="name" autocomplete="name" maxlength="200" required /></label>
    <label
      >Company<input name="company" autocomplete="organization" maxlength="200" required
    /></label>
    <label
      >Email<input type="email" name="email" autocomplete="email" maxlength="254" required
    /></label>
    <label
      >Phone (optional)<input
        type="tel"
        name="phone"
        autocomplete="tel"
        maxlength="40"
        minlength="5"
    /></label>
    <label class="wide"
      >How can we help?<select name="intent">
        <option>Co-packing</option>
        <option>Purchase</option>
        <option>Other</option>
      </select></label
    >
    <label class="trap" aria-hidden="true"
      >Website<input tabindex="-1" name="website" autocomplete="off"
    /></label>
    <label class="wide"
      >Message<textarea
        name="message"
        rows="5"
        maxlength="4000"
        required
        placeholder="Tell us about your project or question."
      ></textarea>
    </label>
    <small class="wide"
      >We use your details to respond to this inquiry.
      <RouterLink to="/privacy">Privacy policy</RouterLink></small
    >
    <p v-if="error" role="alert" class="wide">{{ error }}</p>
    <button class="btn btn-dark wide" :disabled="sending || preview">
      {{ sending ? 'Sending…' : 'Send message' }}
    </button>
  </form>
</template>
<style scoped>
form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
label {
  display: grid;
  gap: 5px;
  font-weight: 600;
  font-size: 14px;
}
input,
select,
textarea {
  width: 100%;
  min-width: 0;
  font-weight: 400;
  font-family: inherit;
  font-size: 16px;
  color: var(--ink);
  padding: 11px;
  border: 1px solid #b6c9bc;
  border-radius: 9px;
  background: white;
}
textarea {
  resize: vertical;
}
.wide {
  grid-column: 1/-1;
}
.trap {
  position: absolute;
  left: -10000px;
}
[role='alert'] {
  color: #9f2346;
}
small {
  color: var(--muted);
}
@media (max-width: 540px) {
  form {
    grid-template-columns: 1fr;
  }
}
</style>
