<script setup lang="ts">
// A scale bar from the slide's resolution (µm per pixel) and the view's zoom.
import { computed } from "vue";
import { scaleBar } from "../lib/scale";

const props = defineProps<{ mpp: number; zoom: number }>();
const bar = computed(() => scaleBar(props.mpp, props.zoom));
</script>

<template>
  <div v-if="bar" class="scale">
    <span class="bar" :style="{ width: `${bar.px}px` }" />
    <span class="label">{{ bar.label }}</span>
  </div>
</template>

<style scoped>
.scale {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-overlay);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(12px) saturate(140%);
  color: var(--fg);
  pointer-events: none;
}
.bar {
  height: 2px;
  border-radius: 999px;
  background: var(--accent);
}
.label {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
</style>
