<script setup lang="ts">
// The slide's thumbnail with the visible part outlined; a click centres the view there.
import type { Slide } from "lamelle";
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { topLevel } from "../lib/deepzoom";
import { isAbort } from "../lib/slide";
import type { View } from "./SlideViewer.vue";

const SIZE = 180;
const props = defineProps<{ slide: Slide; view: View }>();
const emit = defineEmits<{ pan: [number, number] }>();

const canvas = ref<HTMLCanvasElement>();
const size = ref<[number, number]>([0, 0]);
let abort: AbortController | null = null;

const slideSize = computed(() => props.slide.deepZoom.levels[topLevel(props.slide.deepZoom)]);
const scale = computed(() => (size.value[0] > 0 ? size.value[0] / slideSize.value[0] : 0));

/** The visible part of the slide, in the thumbnail's pixels. */
const outline = computed(() => {
  const { target, zoom, width, height } = props.view;
  const half = [width / 2 / 2 ** zoom, height / 2 / 2 ** zoom];
  const s = scale.value;
  return {
    left: `${(target[0] - half[0]) * s}px`,
    top: `${(target[1] - half[1]) * s}px`,
    width: `${2 * half[0] * s}px`,
    height: `${2 * half[1] * s}px`,
  };
});

async function draw(slide: Slide): Promise<void> {
  abort?.abort();
  abort = new AbortController();
  size.value = [0, 0];
  try {
    const { image } = await slide.thumbnail(SIZE, { signal: abort.signal });
    const el = canvas.value;
    if (!el) return image.close();
    el.width = image.width;
    el.height = image.height;
    el.getContext("2d")?.drawImage(image, 0, 0);
    image.close();
    size.value = [el.width, el.height];
  } catch (error) {
    if (!isAbort(error)) console.warn("thumbnail:", error);
  }
}

function onClick(e: MouseEvent): void {
  const s = scale.value;
  if (s > 0) emit("pan", e.offsetX / s, e.offsetY / s);
}

watch(() => props.slide, draw, { immediate: true });
onBeforeUnmount(() => abort?.abort());
</script>

<template>
  <div v-show="size[0] > 0" class="minimap" @click="onClick">
    <div class="map">
      <canvas ref="canvas" />
      <div class="outline" :style="outline" />
    </div>
  </div>
</template>

<style scoped>
.minimap {
  position: absolute;
  right: 16px;
  top: 16px;
  padding: 2px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-overlay);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(12px) saturate(140%);
  cursor: pointer;
  line-height: 0;
}
.map {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--bg-muted);
}
.outline {
  position: absolute;
  border: 1.5px solid var(--lilac-500);
  border-radius: var(--radius-xs);
  pointer-events: none;
}
</style>
