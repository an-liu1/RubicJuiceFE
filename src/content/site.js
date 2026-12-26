import { computed, ref } from 'vue'
import defaults from './defaults.json'

export const pages = ref(defaults)
export const contact = computed(() => pages.value.home.find((b) => b.id === 'contact'))
export const nav = computed(() =>
  pages.value.home
    .filter((b) => b.visible && b.id !== 'hero')
    .map((b) => ({
      href: '#' + b.id,
      label:
        b.id === 'services' ? 'Services' : b.id === 'quality' ? 'Quality' : b.eyebrow || b.title,
    })),
)
export async function refreshPage(page) {
  const res = await fetch('/api/v1/public/cms/' + page)
  if (!res.ok) throw new Error('Could not load website content.')
  const { blocks } = await res.json()
  pages.value[page] = blocks
}
