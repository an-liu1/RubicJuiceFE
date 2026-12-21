<template>
  <svg class="cartons" viewBox="0 0 360 320" role="img" aria-label="1L and 200ml juice cartons">
    <ellipse cx="180" cy="296" rx="150" ry="14" fill="rgba(15,59,42,0.25)" />

    <!-- 1L carton -->
    <g transform="translate(70 20)">
      <path d="M20 60 L60 20 L140 20 L180 60 Z" fill="#fde68a" />
      <rect x="20" y="60" width="160" height="210" rx="8" fill="#fff4dc" />
      <rect x="20" y="150" width="160" height="120" rx="8" fill="#f59e0b" />
      <path d="M20 150 Q100 120 180 150 L180 160 Q100 132 20 160 Z" fill="#d97706" />
      <rect x="128" y="6" width="26" height="18" rx="4" fill="#145238" />
      <circle cx="100" cy="105" r="28" fill="#f59e0b" />
      <path d="M100 82c7 7 10 13 10 18a10 10 0 0 1-20 0c0-5 3-11 10-18z" fill="#145238" />
      <text x="100" y="212" text-anchor="middle" font-size="19" font-weight="700" fill="#0f3b2a">100% JUICE</text>
      <text x="100" y="242" text-anchor="middle" font-size="16" font-weight="600" fill="#0f3b2a">1 LITER</text>
    </g>

    <!-- 200ml carton -->
    <g transform="translate(232 150)">
      <rect x="0" y="12" width="78" height="118" rx="6" fill="#ffffff" />
      <rect x="0" y="70" width="78" height="60" rx="6" fill="#c2185b" />
      <path d="M0 12 L78 12 L70 0 L8 0 Z" fill="#f3d3df" />
      <rect x="54" y="-34" width="5" height="40" rx="2" fill="#145238" transform="rotate(12 56 -14)" />
      <circle cx="39" cy="42" r="15" fill="#c2185b" />
      <text x="39" y="106" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">200 ml</text>
    </g>

    <!-- fruit -->
    <g transform="translate(18 214)">
      <circle cx="40" cy="44" r="36" fill="#f59e0b" />
      <path d="M40 8c6-8 16-10 22-8-4 8-12 12-22 8z" fill="#1b6b49" />
    </g>
  </svg>
</template>

<style scoped>
.cartons {
  width: 100%;
  max-width: 420px;
  height: auto;
  filter: drop-shadow(0 20px 30px rgba(0, 0, 0, 0.18));
}
</style>
