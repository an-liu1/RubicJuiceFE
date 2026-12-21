<script setup>
import { RouterLink } from 'vue-router'
import HeroArt from '@/components/site/HeroArt.vue'
import ServiceIcon from '@/components/site/ServiceIcon.vue'
import {
  company,
  hero,
  highlights,
  services,
  productTypes,
  quality,
  process,
  portalFeatures,
} from '@/content/site'
</script>

<template>
  <section class="hero">
    <div class="container hero-grid">
      <div class="hero-copy">
        <span class="eyebrow">{{ hero.eyebrow }}</span>
        <h1>{{ hero.title }}</h1>
        <p class="hero-sub">{{ hero.subtitle }}</p>
        <div class="hero-actions">
          <RouterLink :to="{ path: '/', hash: '#contact' }" class="btn btn-primary">Contact us</RouterLink>
          <RouterLink to="/login" class="btn btn-outline">Customer login</RouterLink>
        </div>
      </div>
      <div class="hero-art">
        <HeroArt />
      </div>
    </div>

    <div class="container">
      <ul class="highlights">
        <li v-for="h in highlights" :key="h.label">
          <strong>{{ h.value }}</strong>
          <span>{{ h.label }}</span>
        </li>
      </ul>
    </div>
  </section>

  <section id="services" class="section">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">What we do</span>
        <h2 class="section-title">End-to-end juice co-packing</h2>
        <p class="section-lead">
          One partner from formulation to shipment. You own the brand; we take care of
          production, quality and logistics.
        </p>
      </div>

      <div class="cards">
        <article v-for="s in services" :key="s.title" class="card">
          <div class="card-icon"><ServiceIcon :name="s.icon" /></div>
          <h3>{{ s.title }}</h3>
          <p>{{ s.text }}</p>
        </article>
      </div>

      <div class="products">
        <span>Product types we produce:</span>
        <ul>
          <li v-for="p in productTypes" :key="p">{{ p }}</li>
        </ul>
      </div>
    </div>
  </section>

  <section id="quality" class="section band">
    <div class="container quality-grid">
      <div class="section-head">
        <span class="eyebrow">Quality &amp; food safety</span>
        <h2 class="section-title">Every batch, every lot, documented</h2>
        <p class="section-lead">
          Quality control is built into every step, so you can answer any question about
          any carton you sell.
        </p>
      </div>
      <ul class="quality-list">
        <li v-for="q in quality" :key="q.title">
          <span class="check" aria-hidden="true">✓</span>
          <div>
            <h3>{{ q.title }}</h3>
            <p>{{ q.text }}</p>
          </div>
        </li>
      </ul>
    </div>
  </section>

  <section id="process" class="section">
    <div class="container">
      <div class="section-head center">
        <span class="eyebrow">How we work</span>
        <h2 class="section-title">From idea to pallet in five steps</h2>
      </div>
      <ol class="steps">
        <li v-for="(step, i) in process" :key="step.title">
          <span class="step-no">{{ i + 1 }}</span>
          <h3>{{ step.title }}</h3>
          <p>{{ step.text }}</p>
        </li>
      </ol>
    </div>
  </section>

  <section id="portal" class="section portal">
    <div class="container portal-grid">
      <div>
        <span class="eyebrow">Customer portal</span>
        <h2 class="section-title light">Your production, online</h2>
        <p class="section-lead light">
          Every co-packing customer gets secure access to their own data, protected by
          two-step sign-in.
        </p>
        <RouterLink to="/login" class="btn btn-primary portal-btn">Go to customer login</RouterLink>
      </div>
      <ul class="portal-list">
        <li v-for="f in portalFeatures" :key="f">{{ f }}</li>
      </ul>
    </div>
  </section>

  <section id="contact" class="section">
    <div class="container contact-grid">
      <div class="section-head">
        <span class="eyebrow">Contact</span>
        <h2 class="section-title">Let's talk about your product</h2>
        <p class="section-lead">
          Planning a new juice or looking for more capacity? Call us. We're happy to discuss
          formats, volumes and timelines.
        </p>
      </div>
      <div class="contact-card">
        <div>
          <h3>Address</h3>
          <address>
            <span v-for="line in company.address" :key="line">{{ line }}</span>
          </address>
        </div>
        <div>
          <h3>Phone</h3>
          <a :href="company.phoneHref">{{ company.phone }}</a>
        </div>
        <div v-if="company.email">
          <h3>Email</h3>
          <a :href="`mailto:${company.email}`">{{ company.email }}</a>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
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
