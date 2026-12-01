<script setup lang="ts">
// The slide's properties, as its reader gives them: one row each, long values cut.
import type { OpenSlide } from "../lib/slide";
import { computed } from "vue";

const props = defineProps<{ slide: OpenSlide }>();

const properties = computed(() =>
  Object.entries(props.slide.slide.info.properties).map(([k, v]) => [
    k,
    v.length > 200 ? `${v.slice(0, 200)}…` : v,
  ]),
);
</script>

<template>
  <section class="card properties">
    <h2 class="card-title">
      Properties <span class="count">{{ properties.length }}</span>
    </h2>
    <dl>
      <div v-for="[k, v] in properties" :key="k" class="row">
        <dt>{{ k }}</dt>
        <dd>{{ v }}</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.properties {
  font-size: 12px;
}
dl {
  margin: 0;
}
.row {
  padding: 6px 0;
  border-top: 1px solid var(--row-divider);
}
dt {
  color: var(--fg-muted);
  font-size: 11.5px;
  overflow-wrap: anywhere;
}
dd {
  margin: 2px 0 0;
  overflow-wrap: anywhere;
}
</style>
