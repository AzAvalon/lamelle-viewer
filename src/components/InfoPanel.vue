<script setup lang="ts">
// What the slide says about itself: format, size, resolution, levels and its associated images
// (label, macro, thumbnail...). Its properties are in PropertiesPanel.
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { isAbort, micronsPerPixel, type OpenSlide } from "../lib/slide";

const props = defineProps<{ slide: OpenSlide }>();

interface Associated {
  name: string;
  url: string;
  width: number;
  height: number;
}

const associated = ref<Associated[]>([]);
let abort: AbortController | null = null;

const rows = computed(() => {
  const s = props.slide;
  const { levels, properties } = s.slide.info;
  const l0 = levels[0];
  const mpp = micronsPerPixel(s);
  const objective = properties["openslide.objective-power"];
  return [
    ["Format", s.format],
    ["Size", `${l0.width.toLocaleString()} × ${l0.height.toLocaleString()} px`],
    ["Resolution", mpp ? `${mpp.toFixed(4)} µm/px` : "unknown"],
    ["Objective", objective ? `${objective}×` : "unknown"],
    ["Levels", levels.map((l) => `${l.width}×${l.height}`).join(", ")],
    ["Workers", String(s.workers)],
  ];
});

function release(): void {
  for (const a of associated.value) URL.revokeObjectURL(a.url);
  associated.value = [];
}

async function load(slide: OpenSlide): Promise<void> {
  abort?.abort();
  abort = new AbortController();
  const { signal } = abort;
  release();
  for (const { name } of slide.slide.info.associated) {
    try {
      const image = await slide.slide.readAssociated(name, { signal });
      const canvas = new OffscreenCanvas(image.width, image.height);
      canvas.getContext("2d")?.drawImage(image, 0, 0);
      const blob = await canvas.convertToBlob();
      const item = {
        name,
        url: URL.createObjectURL(blob),
        width: image.width,
        height: image.height,
      };
      image.close();
      if (signal.aborted) URL.revokeObjectURL(item.url);
      else associated.value.push(item);
    } catch (error) {
      if (isAbort(error)) return;
      console.warn(`associated image ${name}:`, error);
    }
  }
}

watch(() => props.slide, load, { immediate: true });
onBeforeUnmount(() => {
  abort?.abort();
  release();
});
</script>

<template>
  <section class="info">
    <div class="card">
      <h2 class="card-title">Information</h2>
      <dl>
        <template v-for="[k, v] in rows" :key="k">
          <dt>{{ k }}</dt>
          <dd>{{ v }}</dd>
        </template>
      </dl>
    </div>
    <div v-if="associated.length" class="card">
      <h2 class="card-title">
        Images <span class="count">{{ associated.length }}</span>
      </h2>
      <figure v-for="a in associated" :key="a.name">
        <img :src="a.url" :alt="a.name" />
        <figcaption>{{ a.name }} ({{ a.width }}×{{ a.height }})</figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.info {
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 12px;
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 10px 16px;
  margin: 0;
}
dt {
  color: var(--fg-muted);
}
dd {
  margin: 0;
  text-align: right;
  overflow-wrap: anywhere;
}
figure {
  margin: 0 0 12px;
}
figure:last-child {
  margin-bottom: 0;
}
figure img {
  display: block;
  max-width: 100%;
  border-radius: var(--radius-md);
  background: var(--bg-muted);
}
figcaption {
  margin-top: 4px;
  color: var(--fg-subtle);
  font-size: 11.5px;
}
</style>
