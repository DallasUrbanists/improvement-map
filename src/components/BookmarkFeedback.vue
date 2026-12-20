<template>
  <p v-if="notice" class="idea-notice" role="alert">{{ notice }}</p>
  <p v-if="message" class="visually-hidden" role="status">{{ message }}</p>
</template>

<script setup>
defineProps({
  /** Visible bookmark failure or recovery notice. Persistence stays in the parent. */
  notice: { type: String, default: '' },
  /** Screen-reader announcement emitted by the parent bookmark service. */
  message: { type: String, default: '' },
});
</script>
