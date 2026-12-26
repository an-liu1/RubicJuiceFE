<script setup>
import { computed, ref, onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { api, account, canPublish } from '../session'
import { refreshPage } from '../content/site'
import HomeView from './HomeView.vue'
import './website.css'

const page = ref('home'),
  doc = ref(null),
  blocks = ref([]),
  index = ref(0),
  pending = ref(false),
  error = ref(''),
  notice = ref(''),
  preview = ref(false)
const editable = computed(() => canPublish(account.value, true))
const active = computed(() => blocks.value[index.value])
const dirty = computed(
  () => doc.value && JSON.stringify(blocks.value) !== JSON.stringify(doc.value.blocks),
)
const unpublished = computed(
  () => doc.value && JSON.stringify(blocks.value) !== JSON.stringify(doc.value.published),
)
const prior = computed(() => doc.value?.history.some((h) => h.action !== 'save'))
const types = {
  hero: 'Hero',
  features: 'Feature list',
  text_image: 'Text and image',
  steps: 'Steps',
  logos: 'Logo wall',
  contact: 'Contact details',
}
const newType = ref('text_image')
const date = (d) =>
  new Date(d).toLocaleString('en-CA', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Toronto',
  })
const leave = () =>
  !pending.value && (!dirty.value || window.confirm('Discard your unsaved changes?'))
onBeforeRouteLeave(leave)
const path = computed(() => 'cms/' + page.value + '/')
async function load() {
  const data = await api(path.value + 'blocks')
  doc.value = data
  blocks.value = structuredClone(data.blocks)
  index.value = Math.min(index.value, blocks.value.length - 1)
}
async function run(fn) {
  if (pending.value) return
  pending.value = true
  notice.value = error.value = ''
  try {
    await fn()
  } catch (e) {
    error.value = e.message
  } finally {
    pending.value = false
  }
}
function changePage(key) {
  if (!leave()) return
  page.value = key
  index.value = 0
  doc.value = null
  blocks.value = []
  run(load)
}
onMounted(() => run(load))
function move(delta) {
  const next = index.value + delta
  blocks.value.splice(next, 0, blocks.value.splice(index.value, 1)[0])
  index.value = next
}
function add() {
  blocks.value.push({
    id: 'extra-' + crypto.randomUUID(),
    type: newType.value,
    title: 'New section',
    eyebrow: '',
    visible: true,
    body: '',
    image: '',
    alt: '',
    buttons: [],
    items: [],
  })
  index.value = blocks.value.length - 1
}
function remove() {
  blocks.value.splice(index.value, 1)
  index.value = Math.max(0, index.value - 1)
}
function upload(event, target) {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  run(async () => {
    if (file.size > 2097152) throw new Error('Choose an image under 2 MB.')
    const form = new FormData()
    form.append('image', file)
    target.image = (await api('cms/images', 'POST', form)).url
    notice.value = 'Image uploaded. Save the draft to keep this change.'
  })
}
function save(action) {
  if (
    action === 'rollback' &&
    !window.confirm('Replace the live page and draft with the previous publication?')
  )
    return
  if (action === 'publish' && !window.confirm('Publish these changes to the public website?'))
    return
  run(async () => {
    let revision = doc.value.revision
    if (dirty.value && action !== 'rollback') {
      const saved = await api(path.value + 'blocks', 'PUT', { revision, blocks: blocks.value })
      revision = saved.revision
      doc.value.revision = revision
      doc.value.blocks = JSON.parse(JSON.stringify(blocks.value))
    }
    if (action !== 'save') await api(path.value + action, 'POST', { revision })
    await load()
    notice.value = {
      save: 'Draft saved.',
      publish: 'Published.',
      rollback: 'Previous publication restored.',
    }[action]
    if (action !== 'save') await refreshPage(page.value)
  })
}
function togglePreview() {
  preview.value = !preview.value
  window.scrollTo(0, 0)
}
</script>
<template>
  <template v-if="preview"
    ><div class="preview-bar">
      <strong>Draft preview</strong><button @click="togglePreview">Back to editor</button>
    </div>
    <div inert><HomeView :page="page" :blocks="blocks" /></div
  ></template>
  <div v-else class="desk">
    <div class="container">
      <div class="bar">
        <RouterLink to="/admin">← My account</RouterLink
        ><RouterLink to="/admin/messages">Messages</RouterLink>
      </div>
      <div class="bar">
        <h1>Website Content</h1>
        <div class="tools">
          <button
            v-for="key in ['home', 'privacy']"
            :key="key"
            :class="{ chosen: page === key }"
            :disabled="pending"
            @click="changePage(key)"
          >
            {{ key === 'home' ? 'Home' : 'Privacy' }}
          </button>
        </div>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
      <template v-if="doc">
        <div class="bar">
          <small
            >{{ dirty ? 'Unsaved changes' : unpublished ? 'Unpublished draft' : 'Published' }} ·
            Last published {{ date(doc.publishedAt) }} (Toronto)</small
          >
          <div class="tools">
            <button @click="togglePreview" :disabled="pending">Preview</button>
            <template v-if="editable"
              ><button :disabled="pending || !dirty" @click="save('save')">Save draft</button>
              <button class="primary" :disabled="pending || !unpublished" @click="save('publish')">
                Publish
              </button></template
            >
          </div>
        </div>
        <div class="split">
          <div>
            <div class="surface rail">
              <button
                v-for="(b, i) in blocks"
                :key="b.id"
                :class="{ chosen: index === i }"
                @click="index = i"
              >
                <small>{{ types[b.type] }}{{ b.visible ? '' : ' · Hidden' }}</small
                >{{ b.title || 'Untitled' }}
              </button>
            </div>
            <div v-if="editable" class="tools add">
              <select v-model="newType" aria-label="Section type">
                <option
                  v-for="k in ['text_image', 'steps', 'features', 'logos']"
                  :key="k"
                  :value="k"
                >
                  {{ types[k] }}
                </option></select
              ><button @click="add" :disabled="pending || blocks.length >= 24">Add section</button>
            </div>
            <details>
              <summary>Change history</summary>
              <p v-if="!doc.history.length">No changes yet.</p>
              <p v-for="h in doc.history" :key="h.revision">
                <strong>{{ h.action }} · {{ h.by }}</strong
                ><br /><small>{{ date(h.at) }}</small>
              </p>
              <button v-if="editable && prior" :disabled="pending" @click="save('rollback')">
                Restore previous publication
              </button>
            </details>
          </div>
          <div v-if="active" class="surface">
            <fieldset :disabled="!editable || pending" :key="active.id">
              <div class="bar">
                <h2>{{ types[active.type] }}</h2>
                <div class="tools">
                  <button :disabled="!index" @click="move(-1)" aria-label="Move up">↑</button
                  ><button
                    :disabled="index === blocks.length - 1"
                    @click="move(1)"
                    aria-label="Move down"
                  >
                    ↓
                  </button>
                  <button v-if="active.id.startsWith('extra-')" @click="remove">Remove</button
                  ><label class="tools"
                    ><input type="checkbox" v-model="active.visible" />Visible</label
                  >
                </div>
              </div>
              <label>Section label<input v-model="active.eyebrow" maxlength="200" /></label>
              <label>Title<input v-model="active.title" maxlength="200" /></label>
              <label
                >Body<textarea rows="6" v-model="active.body" maxlength="12000"></textarea
                ><small>Markdown: **bold**, *italic*, [link](/contact), ## heading</small></label
              >
              <template v-if="active.type === 'contact'"
                ><label>Address<textarea rows="3" v-model="active.address"></textarea></label>
                <div class="pair">
                  <label>Phone<input v-model="active.phone" /></label
                  ><label>Email<input v-model="active.email" /></label>
                </div>
                <label>Footer text<input v-model="active.footer" /></label
              ></template>
              <label
                >{{ active.type === 'hero' ? 'Background image' : 'Image' }} · {{ doc.storage
                }}<input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  @change="upload($event, active)"
                /><small>PNG, JPEG or WebP · 2 MB maximum</small></label
              >
              <template v-if="active.image"
                ><img :src="active.image" alt="Current selection" /><label
                  v-if="active.type !== 'hero'"
                  >Image description<input v-model="active.alt" /></label
                ><button @click="active.image = ''">Remove image</button></template
              >
              <template v-if="active.tags"
                ><label
                  >Product types, comma-separated<input
                    :value="active.tags.join(', ')"
                    @change="
                      active.tags = $event.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                    " /></label
              ></template>
              <template v-if="active.type !== 'contact'">
                <div class="bar">
                  <h3>{{ active.type === 'hero' ? 'Highlights' : 'Items' }}</h3>
                  <button
                    :disabled="active.items.length >= 30"
                    @click="active.items.push({ title: '', text: '' })"
                  >
                    Add item
                  </button>
                </div>
                <div v-for="(item, i) in active.items" :key="i" class="entry">
                  <label
                    >{{ active.type === 'logos' ? 'Logo name' : 'Title'
                    }}<input v-model="item.title"
                  /></label>
                  <template v-if="active.type === 'logos'"
                    ><input
                      aria-label="Logo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      @change="upload($event, item)" /><img
                      v-if="item.image"
                      :src="item.image"
                      :alt="item.title"
                  /></template>
                  <label v-else>Description<input v-model="item.text" /></label>
                  <div class="tools">
                    <button
                      v-if="i"
                      @click="active.items.splice(i - 1, 0, ...active.items.splice(i, 1))"
                    >
                      Move up</button
                    ><button @click="active.items.splice(i, 1)">Remove item</button>
                  </div>
                </div>
              </template>
              <div class="bar">
                <h3>Buttons</h3>
                <button
                  :disabled="active.buttons.length >= 4"
                  @click="active.buttons.push({ label: '', href: '/contact' })"
                >
                  Add button
                </button>
              </div>
              <div class="entry" v-for="(btn, i) in active.buttons" :key="i">
                <div class="pair">
                  <label>Button text<input v-model="btn.label" /></label
                  ><label
                    >Link<input v-model="btn.href" placeholder="/contact or https://…"
                  /></label>
                </div>
                <button @click="active.buttons.splice(i, 1)">Remove button</button>
              </div>
            </fieldset>
          </div>
        </div></template
      >
    </div>
  </div>
</template>
<style scoped>
.add,
details,
details p {
  margin: 16px 0;
}
summary {
  cursor: pointer;
  font-weight: 600;
}
.preview-bar {
  position: sticky;
  top: var(--header-h);
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  background: var(--mango-100);
  padding: 12px;
  z-index: 10;
}
.preview-bar button {
  border: 0;
  border-radius: 16px;
  background: var(--green-900);
  color: white;
  padding: 9px 15px;
  cursor: pointer;
}
</style>
