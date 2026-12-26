<script setup>
import { computed } from 'vue'
import { pages } from '@/content/site'
import HeroArt from '@/components/site/HeroArt.vue'
import ServiceIcon from '@/components/site/ServiceIcon.vue'
import ContactForm from '@/components/site/ContactForm.vue'
import RichCopy from '@/components/site/RichCopy.vue'
const props = defineProps({ blocks: Array, page: { type: String, default: 'home' } })
const display = computed(() =>
  (props.blocks ?? pages.value[props.page === 'contact' ? 'home' : props.page]).filter(
    (b) => b.visible && (props.page !== 'contact' || b.id === 'contact'),
  ),
)
</script>
<template>
  <template v-for="b in display" :key="b.id">
    <section
      v-if="b.type === 'hero'"
      class="hero"
      :style="
        b.image
          ? {
              backgroundImage: 'linear-gradient(90deg,#092e24ef,#092e2455),url(' + b.image + ')',
              backgroundPosition: 'center',
              backgroundSize: 'cover',
            }
          : {}
      "
    >
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">{{ b.eyebrow }}</span>
          <h1>{{ b.title }}</h1>
          <RichCopy class="hero-sub" :body="b.body" />
          <div class="hero-actions">
            <component
              v-for="(button, i) in b.buttons"
              :key="i"
              :is="button.href.startsWith('https://') ? 'a' : 'RouterLink'"
              :href="button.href"
              :to="button.href"
              class="btn"
              :class="i ? 'btn-outline' : 'btn-primary'"
              >{{ button.label }}</component
            >
          </div>
        </div>
        <div v-if="!b.image" class="hero-art"><HeroArt /></div>
      </div>
      <div class="container">
        <ul class="highlights">
          <li v-for="(h, i) in b.items" :key="i">
            <strong>{{ h.title }}</strong
            ><span>{{ h.text }}</span>
          </li>
        </ul>
      </div>
    </section>
    <section
      v-else
      :id="b.id"
      class="section"
      :class="{ band: b.id === 'quality' || b.type === 'logos', portal: b.id === 'portal' }"
    >
      <div
        class="container"
        :class="{
          'quality-grid': b.id === 'quality',
          'portal-grid': b.id === 'portal',
          'contact-grid':
            b.type === 'contact' || (b.type === 'text_image' && b.image && b.id !== 'portal'),
          policy: b.id === 'privacy',
        }"
      >
        <div class="section-head" :class="{ center: b.type === 'steps' || b.type === 'logos' }">
          <span v-if="b.eyebrow" class="eyebrow">{{ b.eyebrow }}</span>
          <component
            :is="page === 'home' ? 'h2' : 'h1'"
            class="section-title"
            :class="{ light: b.id === 'portal' }"
            >{{ b.title }}</component
          >
          <RichCopy :body="b.body" class="section-lead" :class="{ light: b.id === 'portal' }" />
          <img
            v-if="b.image && b.type !== 'text_image'"
            :src="b.image"
            :alt="b.alt"
            class="media"
          />
          <div v-if="b.buttons.length" class="hero-actions">
            <a
              v-for="(button, i) in b.buttons"
              :key="i"
              :href="button.href"
              class="btn btn-primary portal-btn"
              >{{ button.label }}</a
            >
          </div>
          <address v-if="b.type === 'contact'">
            <p>{{ b.address }}</p>
            <a :href="'tel:' + b.phone.replace(/[^+\d]/g, '')">{{ b.phone }}</a
            ><a v-if="b.email" :href="'mailto:' + b.email">{{ b.email }}</a>
          </address>
        </div>
        <div v-if="b.type === 'contact'" class="contact-card">
          <ContactForm :preview="!!blocks" />
        </div>
        <ul v-else-if="b.id === 'quality'" class="quality-list">
          <li v-for="(item, i) in b.items" :key="i">
            <span class="check" aria-hidden="true">✓</span>
            <div>
              <h3>{{ item.title }}</h3>
              <p>{{ item.text }}</p>
            </div>
          </li>
        </ul>
        <template v-else-if="b.type === 'features'">
          <div class="cards">
            <article v-for="(item, i) in b.items" :key="i" class="card">
              <div class="card-icon"><ServiceIcon :name="item.icon || 'factory'" /></div>
              <h3>{{ item.title }}</h3>
              <p>{{ item.text }}</p>
            </article>
          </div>
          <div class="products" v-if="b.tags?.length">
            <span>Product types we produce:</span>
            <ul>
              <li v-for="(tag, i) in b.tags" :key="i">{{ tag }}</li>
            </ul>
          </div>
        </template>
        <ol v-else-if="b.type === 'steps'" class="steps">
          <li v-for="(item, i) in b.items" :key="i">
            <span class="step-no">{{ i + 1 }}</span>
            <h3>{{ item.title }}</h3>
            <p>{{ item.text }}</p>
          </li>
        </ol>
        <div v-else-if="b.type === 'logos'" class="logos">
          <figure v-for="(item, i) in b.items" :key="i">
            <img v-if="item.image" :src="item.image" :alt="item.title" />
            <figcaption>{{ item.title }}</figcaption>
          </figure>
        </div>
        <div v-else-if="b.type === 'text_image'">
          <img v-if="b.image" class="media" :src="b.image" :alt="b.alt" />
          <ul v-if="b.items.length" :class="{ 'portal-list': b.id === 'portal' }">
            <li v-for="(item, i) in b.items" :key="i">{{ item.title }} {{ item.text }}</li>
          </ul>
        </div>
      </div>
    </section>
  </template>
  <section v-if="page === 'contact' && !display.length" class="section container policy">
    <h1>Contact us</h1>
    <ContactForm :preview="!!blocks" />
  </section>
</template>
<style scoped>
section {
  overflow-wrap: anywhere;
}
.media {
  width: 100%;
  max-height: 480px;
  object-fit: contain;
  border-radius: 16px;
  margin: 16px 0;
}
.logos {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  flex-wrap: wrap;
  text-align: center;
}
.logos img {
  max-width: 160px;
  height: 90px;
  object-fit: contain;
}
.policy,
.policy .section-head {
  max-width: 800px;
}
address {
  display: grid;
  gap: 12px;
  margin-top: 26px;
  white-space: pre-line;
  font-style: normal;
}
address a {
  font-weight: 600;
  color: var(--green-700);
}
.contact-card :deep(form a) {
  font: inherit;
  color: var(--green-700);
}

.hero {
  background:
    radial-gradient(circle at 85% 20%, rgba(245, 158, 11, 0.35), transparent 45%),
    linear-gradient(135deg, var(--green-900), var(--green-700));
  color: var(--white);
  padding: 72px 0 0;
  overflow: hidden;
}

.hero-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  align-items: center;
  gap: 40px;
}

.hero .eyebrow {
  color: var(--mango-500);
}

.hero h1 {
  color: var(--white);
  font-size: clamp(2.2rem, 5vw, 3.4rem);
  margin-bottom: 20px;
}

.hero-sub {
  font-size: 1.1rem;
  color: rgba(255, 255, 255, 0.85);
  max-width: 560px;
  margin-bottom: 32px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

.hero-art {
  display: flex;
  justify-content: center;
}

.highlights {
  list-style: none;
  margin: 56px 0 0;
  padding: 24px 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
}

.highlights li {
  display: flex;
  flex-direction: column;
}

.highlights strong {
  font-size: 1.4rem;
  color: var(--mango-500);
}

.highlights span {
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.8);
}

.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.card {
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 28px;
  box-shadow: var(--shadow);
}

.card-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: var(--mango-100);
  color: var(--mango-600);
  display: grid;
  place-items: center;
  margin-bottom: 18px;
}

.card h3 {
  font-size: 1.1rem;
  margin-bottom: 8px;
}

.card p {
  color: var(--muted);
}

.products {
  margin-top: 40px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  font-weight: 600;
  color: var(--green-900);
}

.products ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.products li {
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--green-100);
  color: var(--green-800);
  font-weight: 500;
  font-size: 0.9rem;
}

.band {
  background: var(--white);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.quality-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px;
  align-items: start;
}

.quality-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 24px;
}

.quality-list li {
  display: flex;
  gap: 16px;
}

.check {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--green-700);
  color: var(--white);
  display: grid;
  place-items: center;
  font-weight: 700;
}

.quality-list h3 {
  font-size: 1.05rem;
  margin-bottom: 4px;
}

.quality-list p {
  color: var(--muted);
}

.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 20px;
  counter-reset: step;
}

.steps li {
  position: relative;
  padding: 24px 20px;
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: var(--radius);
}

.step-no {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--mango-500);
  color: var(--green-900);
  font-weight: 700;
  margin-bottom: 14px;
}

.steps h3 {
  font-size: 1.05rem;
  margin-bottom: 6px;
}

.steps p {
  color: var(--muted);
  font-size: 0.93rem;
}

.portal {
  background: var(--green-800);
  color: var(--white);
}

.portal-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px;
  align-items: center;
}

.portal .eyebrow {
  color: var(--mango-500);
}

.light {
  color: var(--white);
}

.section-lead.light {
  color: rgba(255, 255, 255, 0.8);
}

.portal-btn {
  margin-top: 28px;
}

.portal-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}

.portal-list li {
  padding: 14px 18px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.portal-list li::before {
  content: '→';
  color: var(--mango-500);
  margin-right: 10px;
}

.contact-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px;
  align-items: start;
}

.contact-card {
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 32px;
  box-shadow: var(--shadow);
  display: grid;
  gap: 24px;
}

.contact-card h3 {
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--mango-600);
  margin-bottom: 6px;
}

.contact-card address {
  font-style: normal;
  display: grid;
}

.contact-card a {
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--green-800);
  text-decoration: none;
}

.contact-card a:hover {
  color: var(--mango-600);
}

@media (max-width: 1000px) {
  .steps {
    grid-template-columns: repeat(2, 1fr);
  }

  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 860px) {
  .hero-grid,
  .quality-grid,
  .portal-grid,
  .contact-grid {
    grid-template-columns: 1fr;
  }

  .hero-art {
    order: -1;
  }

  .hero-art :deep(.cartons) {
    max-width: 280px;
  }

  .highlights {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 560px) {
  .cards,
  .steps {
    grid-template-columns: 1fr;
  }
}
</style>
