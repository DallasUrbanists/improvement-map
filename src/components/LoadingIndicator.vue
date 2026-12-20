<template>
  <span
    class="loading-indicator"
    :class="`loading-indicator--${size}`"
    :role="label ? 'status' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
  >
    <span class="loading-indicator__rotation"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor"><circle cx="18" cy="18" r="16" /></svg></span>
  </span>
</template>

<script setup>
defineProps({
  /** 16px for inline progress, 32px for a standalone preloader, or 64px for a large state. */
  size: { type: String, default: 'medium', validator: value => ['small', 'medium', 'large'].includes(value) },
  /** Optional accessible status name; parent status regions can leave it empty. */
  label: { type: String, default: '' },
});
</script>

<style scoped>
.loading-indicator { display: inline-block; width: 32px; height: 32px; color: var(--color-material-primary); vertical-align: middle; }
.loading-indicator--small { width: 16px; height: 16px; }
.loading-indicator--large { width: 64px; height: 64px; }
.loading-indicator__rotation { display: block; width: 100%; height: 100%; animation: loading-indicator-rotate 1.4s linear infinite; }
.loading-indicator svg { display: block; width: 100%; height: 100%; overflow: visible; }
.loading-indicator circle { stroke-dasharray: 100px; stroke-dashoffset: 80px; stroke-width: 4; transform: rotate(-90deg); transform-origin: 18px 18px; animation: loading-indicator-circle 5.6s ease-in-out infinite; }
@keyframes loading-indicator-rotate { to { transform: rotate(360deg); } }
@keyframes loading-indicator-circle {
  0% { transform: rotate(-90deg); stroke-dashoffset: 100px; }
  12.5% { transform: rotate(-90deg); stroke-dashoffset: 25px; }
  25% { transform: rotate(180deg); stroke-dashoffset: 100px; }
  25.1% { transform: rotate(-180deg); stroke-dashoffset: 100px; }
  37.5% { transform: rotate(-180deg); stroke-dashoffset: 25px; }
  50% { transform: rotate(90deg); stroke-dashoffset: 100px; }
  50.1% { transform: rotate(90deg); stroke-dashoffset: 100px; }
  62.5% { transform: rotate(90deg); stroke-dashoffset: 25px; }
  75% { transform: rotate(360deg); stroke-dashoffset: 100px; }
  75.1% { transform: rotate(0deg); stroke-dashoffset: 100px; }
  87.5% { transform: rotate(0deg); stroke-dashoffset: 25px; }
  100% { transform: rotate(270deg); stroke-dashoffset: 100px; }
}
@media (prefers-reduced-motion: reduce) {
  .loading-indicator__rotation, .loading-indicator circle { animation-duration: var(--motion-reduced); }
}
</style>
