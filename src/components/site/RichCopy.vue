<script setup>
import MarkdownIt from 'markdown-it'
defineProps({ body: { type: String, default: '' } })
const md = new MarkdownIt({ html: false, breaks: true }).disable(['image'])
</script>
<template><div v-if="body" class="copy" v-html="md.render(body)"></div></template>
<style scoped>
.copy :deep(h2) {
  margin: 24px 0 6px;
  font-size: 1.25rem;
}
.copy :deep(p + p) {
  margin-top: 12px;
}
.copy :deep(ul),
.copy :deep(ol) {
  padding-left: 1.3rem;
}
.copy :deep(pre) {
  white-space: pre-wrap;
}
</style>
