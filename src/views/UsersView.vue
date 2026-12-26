<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { account, api } from '../session'

const route = useRoute()
const owner = computed(() => account.value?.role === 'superadmin')
const editor = computed(() => owner.value || account.value?.permissions?.users === 'edit')
const users = ref([]),
  clients = ref([]),
  templates = ref([]),
  modules = ref({})
const tab = ref(owner.value && route.query.tab === 'templates' ? 'templates' : 'users')
const search = ref(''),
  role = ref(''),
  status = ref(''),
  customer = ref('')
const dialog = ref(),
  mode = ref(''),
  draft = ref({}),
  busy = ref(false),
  loading = ref(true)
const error = ref(''),
  message = ref(''),
  link = ref(''),
  selected = ref([]),
  action = ref('')
const roles = { admin: 'Admin', client: 'Client', superadmin: 'Superadmin' }
const titles = {
  add: 'Add user',
  edit: 'Edit user',
  permissions: 'Permissions',
  template: 'Permission template',
  apply: 'Apply template',
  client: 'Add test customer',
  link: 'Password setup link',
  confirm: 'Confirm action',
}
const actions = {
  disable: 'Disable account',
  'reset-mfa': 'Reset authenticator',
  'reset-password': 'Reset password',
  delete: 'Delete template',
}
const visible = computed(() =>
  users.value.filter(
    (u) =>
      (!role.value || role.value === u.role) &&
      (!status.value || status.value === u.status) &&
      (!customer.value || customer.value === u.clientId) &&
      (u.name + ' ' + u.email).toLowerCase().includes(search.value.trim().toLowerCase()),
  ),
)
const candidates = computed(() => users.value.filter((u) => u.role === draft.value.role))
const choices = computed(() => templates.value.filter((t) => t.role === draft.value.role))
const count = computed(
  () => users.value.filter((u) => u.role === 'superadmin' && u.status === 'active').length,
)
const clientName = (id) => clients.value.find((c) => c._id === id)?.name || 'Unknown customer'
const templateName = (u) =>
  templates.value.find((t) => t._id === u.permissionTemplateId)?.name ||
  { client: 'Client default', admin: 'Admin default' }[u.permissionTemplateId] ||
  'Custom'
function scope(u) {
  if (u.role === 'client') return clientName(u.clientId)
  if (u.clientScope === 'all') return 'All customers'
  return u.clientScope.map(clientName).join(', ') || 'No customers'
}
async function load() {
  loading.value = true
  try {
    const [list, customers, settings] = await Promise.all([
      api('users'),
      api('clients'),
      owner.value ? api('permission-templates') : null,
    ])
    users.value = list
    clients.value = customers
    if (settings) {
      templates.value = settings.templates
      modules.value = settings.modules
    }
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  try {
    await load()
    if (route.query.permissions && owner.value) {
      const u = users.value.find((row) => row.id === route.query.permissions)
      if (u && u.role !== 'superadmin') open('permissions', u)
    }
  } catch (e) {
    error.value = e.message
  }
})
function choose(key) {
  const t = templates.value.find((t) => t._id === key)
  if (!t) return
  Object.assign(draft.value, {
    permissionTemplateId: key,
    permissions: { ...t.permissions },
    canExport: t.canExport,
  })
}
function open(type, item = {}, operation = '') {
  message.value = error.value = ''
  mode.value = type
  selected.value = []
  action.value = operation
  draft.value = {
    role: owner.value ? 'admin' : 'client',
    clientId: '',
    clientScope: 'all',
    ...JSON.parse(JSON.stringify(item)),
  }
  if (type === 'add' || (type === 'template' && !item._id)) choose(draft.value.role)
  if (!dialog.value.open) dialog.value.showModal()
  dialog.value.scrollTop = 0
}
function clear() {
  draft.value = {}
  link.value = error.value = ''
  mode.value = ''
}
async function save() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  const d = draft.value
  const rights = { permissions: d.permissions, canExport: d.canExport }
  const path = 'users/' + d.id
  const base = 'permission-templates'
  try {
    let result
    switch (mode.value) {
      case 'add':
        result = await api('users', 'POST', {
          name: d.name,
          email: d.email,
          role: d.role,
          ...(d.role === 'client' ? { clientId: d.clientId } : { clientScope: d.clientScope }),
          ...(owner.value ? { permissionTemplateId: d.permissionTemplateId } : {}),
        })
        break
      case 'edit':
        result = await api(path, 'PATCH', { name: d.name, email: d.email, status: d.status })
        break
      case 'permissions':
        await api(path + '/permissions', 'PUT', {
          ...rights,
          permVersion: d.permVersion,
          permissionTemplateId: d.permissionTemplateId,
          ...(d.role === 'admin' ? { clientScope: d.clientScope } : {}),
        })
        break
      case 'template':
        await api(d._id ? base + '/' + d._id : base, d._id ? 'PATCH' : 'POST', {
          ...rights,
          role: d.role,
          name: d.name,
        })
        break
      case 'apply':
        await api(base + '/' + d._id + '/apply', 'POST', { userIds: selected.value })
        break
      case 'client':
        await api('clients', 'POST', { name: d.name, code: d.code })
        break
      case 'confirm':
        result =
          action.value === 'delete'
            ? await api(base + '/' + d._id, 'DELETE')
            : await api(path + '/' + action.value, 'POST')
        break
    }
    if (result?.link) {
      link.value = new URL(result.link, location.origin).href
      mode.value = 'link'
    } else {
      dialog.value.close()
      message.value = result?.sent
        ? 'Saved. Email sent.'
        : result?.sent === false
          ? 'Authenticator reset. Notify the user directly.'
          : 'Changes saved.'
    }
    try {
      await load()
    } catch {
      error.value = 'Saved. Reload to see the latest data.'
    }
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    message.value = 'Link copied.'
  } catch {
    error.value = 'Select the link and copy it manually.'
  }
}
</script>

<template>
  <section class="workspace">
    <div class="container">
      <RouterLink class="back" to="/admin">← My account</RouterLink>
      <header>
        <h1>Users &amp; permissions</h1>
        <div class="line">
          <button v-if="owner && tab === 'users'" @click="open('client')">Add test customer</button>
          <button
            v-if="editor"
            class="primary"
            :disabled="loading"
            @click="open(tab === 'users' ? 'add' : 'template')"
          >
            {{ tab === 'users' ? '+ Add user' : '+ New template' }}
          </button>
        </div>
      </header>
      <nav v-if="owner">
        <button
          v-for="key in ['users', 'templates']"
          :key="key"
          :aria-pressed="tab === key"
          @click="tab = key"
        >
          {{ key === 'users' ? 'Users' : 'Permission templates' }}
        </button>
      </nav>
      <p v-if="owner && !loading && count < 2" class="notice">
        Only one active superadmin. A second superadmin is needed for authenticator recovery.
      </p>
      <p v-if="!mode && error" role="alert">{{ error }}</p>
      <p v-if="!mode && message" role="status">{{ message }}</p>
      <p v-if="loading">Loading accounts…</p>
      <template v-else-if="tab === 'users'">
        <div class="filters">
          <input
            v-model="search"
            type="search"
            placeholder="Search name or email"
            aria-label="Search name or email"
          />
          <select v-if="owner" v-model="role" aria-label="Role">
            <option value="">All roles</option>
            <option v-for="(label, key) in roles" :value="key" :key="key">{{ label }}</option>
          </select>
          <select v-model="customer" aria-label="Customer">
            <option value="">All customers</option>
            <option v-for="c in clients" :key="c._id" :value="c._id">{{ c.name }}</option>
          </select>
          <select v-model="status" aria-label="Status">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
        <div class="table">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Role / template</th>
                <th>Customer scope</th>
                <th>Status</th>
                <th>Last sign-in</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in visible" :key="u.id">
                <td>
                  <strong>{{ u.name }}</strong> {{ u.id === account.id ? '(you)' : ''
                  }}<small>{{ u.email }}</small>
                </td>
                <td>
                  {{ roles[u.role]
                  }}<small v-if="u.role !== 'superadmin'">{{ templateName(u) }}</small>
                </td>
                <td>{{ scope(u) }}</td>
                <td>
                  <span :class="u.status">{{ u.status }}</span><small>{{
                    u.mustChangePassword
                      ? 'Password pending'
                      : u.mfaEnabled
                        ? 'MFA enabled'
                        : 'MFA pending'
                  }}</small>
                </td>
                <td>
                  {{
                    u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleString('en-CA', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                          timeZone: 'America/Toronto',
                        })
                      : 'Never'
                  }}
                </td>
                <td>
                  <button v-if="editor && u.id !== account.id" @click="open('details', u)">
                    Manage</button
                  ><span v-else>—</span>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="!visible.length">No matching users.</p>
        </div>
      </template>
      <template v-else>
        <div v-for="t in templates" :key="t._id" class="row">
          <div>
            <strong>{{ t.name }}</strong><small
              >{{ roles[t.role] }} · {{ t._id === t.role ? 'Built-in' : 'Custom' }} ·
              {{ t.canExport ? 'Export allowed' : 'No export' }}</small
            >
          </div>
          <div class="line">
            <button @click="open('template', t)">
              {{ t._id === t.role ? 'View' : 'Edit' }}</button><button @click="open('apply', t)">
              Apply to users</button
            ><button v-if="t._id !== t.role" class="danger" @click="open('confirm', t, 'delete')">
              Delete
            </button>
          </div>
        </div>
      </template>
    </div>
    <dialog
      ref="dialog"
      @close="clear"
      @cancel="busy && $event.preventDefault()"
      aria-labelledby="heading"
    >
      <form v-if="mode" @submit.prevent="save">
        <header>
          <h2 id="heading">{{ titles[mode] || draft.name }}</h2>
          <button type="button" aria-label="Close" :disabled="busy" @click="dialog.close()">
            ×
          </button>
        </header>
        <template v-if="mode === 'details'">
          <p>{{ draft.email }} · {{ roles[draft.role] }}</p>
          <button v-if="owner" type="button" @click="open('edit', draft)">Edit user</button>
          <button
            v-if="owner && draft.role !== 'superadmin'"
            type="button"
            @click="open('permissions', draft)"
          >
            Permissions
          </button>
          <button
            v-if="owner && draft.status === 'active'"
            type="button"
            @click="open('confirm', draft, 'reset-password')"
          >
            Reset password
          </button>
          <button
            v-if="draft.mfaEnabled && draft.status === 'active'"
            type="button"
            @click="open('confirm', draft, 'reset-mfa')"
          >
            Reset authenticator
          </button>
          <button
            v-if="draft.role !== 'superadmin' && draft.status === 'active'"
            class="danger"
            type="button"
            @click="open('confirm', draft, 'disable')"
          >
            Disable account
          </button>
          <p v-if="!owner && draft.status === 'disabled'">
            Contact a superadmin to restore access.
          </p>
        </template>
        <template v-if="mode === 'link'">
          <p>
            Share this private link with {{ draft.email }}. It expires in 30 minutes and works once.
            Email delivery is unavailable.
          </p>
          <input
            :value="link"
            readonly
            aria-label="Private setup link"
            @click="$event.target.select()"
          />
          <button type="button" class="primary" @click="copy">Copy private link</button>
          <p role="status">{{ message }}</p>
        </template>
        <template v-if="mode === 'confirm'"
          ><h3>{{ actions[action] }} · {{ draft.name }}</h3>
          <p>
            {{
              action === 'delete'
                ? 'Users keep their current permissions.'
                : action === 'reset-password'
                  ? 'This replaces the current password and ends all sessions.'
                  : action === 'reset-mfa'
                    ? 'All sessions and recovery codes will expire. The next sign-in requires a new authenticator.'
                    : 'All sessions will end immediately.'
            }}
          </p></template
        >
        <template v-if="['add', 'edit', 'client', 'template'].includes(mode)">
          <label
            >Name<input
              v-model.trim="draft.name"
              required
              maxlength="100"
              :disabled="draft._id === draft.role"
          /></label>
          <label v-if="mode === 'client'"
            >Customer code<input
              v-model.trim="draft.code"
              placeholder="2–6 letters or digits"
              required
              pattern="[a-zA-Z0-9]{2,6}"
          /></label>
          <label v-if="['add', 'edit'].includes(mode)"
            >Email<input type="email" v-model.trim="draft.email" required
          /></label>
          <label v-if="mode === 'edit' && draft.role !== 'superadmin'"
            >Status<select v-model="draft.status">
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select></label
          >
          <label v-if="owner && (mode === 'add' || (mode === 'template' && !draft._id))"
            >Role<select v-model="draft.role" @change="choose(draft.role)">
              <option value="admin">Admin</option>
              <option value="client">Client</option>
            </select></label
          >
          <label v-if="mode === 'add' && draft.role === 'client'"
            >Customer<select required v-model="draft.clientId">
              <option value="">Select a customer</option>
              <option v-for="c in clients" :key="c._id" :value="c._id">{{ c.name }}</option>
            </select></label
          >
        </template>
        <p v-if="mode === 'permissions'">{{ draft.name }} · {{ roles[draft.role] }}</p>
        <label v-if="owner && ['add', 'permissions'].includes(mode)"
          >Permission template<select
            :value="draft.permissionTemplateId || ''"
            @change="choose($event.target.value)"
          >
            <option value="" disabled>Custom</option>
            <option v-for="t in choices" :key="t._id" :value="t._id">{{ t.name }}</option>
          </select></label
        >
        <fieldset v-if="draft.role === 'admin' && ['add', 'permissions'].includes(mode)">
          <legend>Customer scope</legend>
          <label class="line"
            ><input
              type="checkbox"
              :checked="draft.clientScope === 'all'"
              @change="draft.clientScope = $event.target.checked ? 'all' : []"
            />All customers</label
          >
          <template v-if="draft.clientScope !== 'all'"
            ><label class="line" v-for="c in clients" :key="c._id"
              ><input type="checkbox" v-model="draft.clientScope" :value="c._id" />{{
                c.name
              }}</label
            ><small v-if="!draft.clientScope.length"
              >No customers selected. This user will have no customer access.</small
            ></template
          >
        </fieldset>
        <fieldset
          v-if="['permissions', 'template'].includes(mode)"
          :disabled="draft._id === draft.role"
        >
          <legend>Module access</legend>
          <label class="line"
            ><input type="checkbox" v-model="draft.canExport" />Allow report and data exports</label
          >
          <label class="rule" v-for="(label, key) in modules[draft.role]" :key="key"
            >{{ label
            }}<select v-model="draft.permissions[key]">
              <option value="none">None</option>
              <option value="view">View</option>
              <option value="edit">Edit</option>
            </select></label
          >
        </fieldset>
        <template v-if="mode === 'apply'"
          ><p>
            {{ draft.name }} will replace module and export permissions for the selected users.
            Customer scopes stay in place.
          </p>
          <label class="line" v-for="u in candidates" :key="u.id"
            ><input type="checkbox" :value="u.id" v-model="selected" />{{ u.name }} ·
            {{ u.email }}</label
          >
          <p v-if="!candidates.length">No users with this role.</p></template
        >
        <p v-if="error" role="alert">{{ error }}</p>
        <div
          class="line bottom"
          v-if="
            !['details', 'link'].includes(mode) && (mode !== 'template' || draft._id !== draft.role)
          "
        >
          <button type="button" :disabled="busy" @click="dialog.close()">Cancel</button>
          <button class="primary" :disabled="busy || (mode === 'apply' && !selected.length)">
            {{
              busy
                ? 'Saving…'
                : mode === 'confirm'
                  ? actions[action]
                  : mode === 'apply'
                    ? 'Apply to ' + selected.length + ' users'
                    : mode === 'add'
                      ? 'Create user'
                      : 'Save'
            }}
          </button>
        </div>
      </form>
    </dialog>
  </section>
</template>

<style scoped>
.workspace {
  background: #f5f7f3;
  min-height: 75vh;
  padding: 42px 0 88px;
  color: var(--ink);
}
.back {
  color: var(--green-700);
  font-weight: 600;
  font-size: 14px;
  text-decoration: none;
}
header,
.row,
.line,
.filters,
nav,
.rule {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
header,
.row,
.rule {
  justify-content: space-between;
}
h1 {
  font-size: clamp(28px, 4vw, 40px);
  letter-spacing: -0.04em;
  color: var(--green-900);
}
.container > header {
  margin: 12px 0 22px;
}
button,
input,
select {
  font: inherit;
  font-size: 14px;
  border: 1px solid #cad6cd;
  border-radius: 9px;
  background: white;
  padding: 10px 14px;
  color: inherit;
  max-width: 100%;
}
button {
  font-weight: 600;
  cursor: pointer;
  color: var(--green-800);
}
button:hover {
  background: var(--green-100);
}
button:disabled {
  opacity: 0.55;
  cursor: default;
}
.primary {
  background: var(--green-800);
  color: white;
  border-color: transparent;
}
.primary:hover {
  background: var(--green-900);
}
nav {
  border-bottom: 1px solid var(--line);
  margin-bottom: 20px;
}
nav button {
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 12px 4px;
  margin-right: 15px;
  color: var(--muted);
}
nav [aria-pressed='true'] {
  color: var(--green-800);
  box-shadow: inset 0 -3px var(--green-700);
}
.notice,
[role='alert'],
[role='status'] {
  padding: 12px 16px;
  border-radius: 9px;
  background: var(--mango-100);
  font-size: 14px;
  margin: 12px 0;
}
[role='status'] {
  background: var(--green-100);
}
[role='alert'],
.danger {
  color: #982840;
}
.filters {
  margin: 22px 0 14px;
}
.filters input {
  flex: 1;
  min-width: 180px;
}
.table,
.row {
  background: white;
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: auto;
  margin: 10px 0;
}
table {
  border-collapse: collapse;
  width: 100%;
  font-size: 14px;
  text-align: left;
}
th,
td,
.row,
.table > p {
  padding: 18px;
}
th {
  background: #eaf0ea;
  color: var(--green-900);
  white-space: nowrap;
}
td {
  border-top: 1px solid var(--line);
  max-width: 260px;
  overflow-wrap: anywhere;
  min-width: 114px;
}
small {
  display: block;
  color: var(--muted);
  font-size: 13px;
}
.active,
.disabled {
  background: #e1f4e9;
  padding: 3px 9px;
  border-radius: 16px;
  color: #115a34;
  text-transform: capitalize;
  font-size: 13px;
  display: inline-block;
  margin-bottom: 4px;
}
.disabled {
  background: #eee;
  color: #545454;
}
dialog {
  padding: 0;
  border: 0;
  border-radius: 18px;
  max-height: 88vh;
  width: min(520px, 94vw);
  margin: auto;
  color: var(--ink);
}
dialog::backdrop {
  background: #09291e70;
}
form,
label {
  display: grid;
  gap: 6px;
  min-width: 0;
}
form {
  padding: 24px;
  gap: 16px;
  overflow-wrap: anywhere;
}
label,
legend {
  font-weight: 600;
  font-size: 14px;
}
input,
select {
  font-weight: 400;
  accent-color: var(--green-700);
}
fieldset {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px;
  min-width: 0;
}
fieldset .line {
  padding: 8px 0;
}
.rule {
  padding: 7px 0;
  border-top: 1px solid #edf0ec;
}
.rule select {
  min-width: 105px;
  padding: 7px;
}
.bottom {
  justify-content: flex-end;
  position: sticky;
  bottom: 0;
  background: white;
  padding: 10px 0;
}
</style>
