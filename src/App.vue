<script setup lang="ts">
// The page: the open panel and the slide's information on the left, the slide in the middle, the
// slide's properties on the right.
import type { Source } from "lamelle";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import InfoPanel from "./components/InfoPanel.vue";
import Minimap from "./components/Minimap.vue";
import OpenPanel from "./components/OpenPanel.vue";
import PropertiesPanel from "./components/PropertiesPanel.vue";
import ScaleBar from "./components/ScaleBar.vue";
import SlideViewer, { type View } from "./components/SlideViewer.vue";
import { displayUrl, isManifest, urlFromAddress } from "./lib/address";
import {
  droppedFiles,
  errorText,
  filesSource,
  isAbort,
  manifestSource,
  micronsPerPixel,
  open,
  type OpenSlide,
  type PickedFile,
} from "./lib/slide";

const slide = shallowRef<OpenSlide | null>(null);
const status = ref("Open a slide: files, a folder or a URL.");
const failed = ref(false);
const busy = ref(false);
const view = ref<View>({ target: [0, 0], zoom: 0, width: 0, height: 0 });
const viewer = ref<InstanceType<typeof SlideViewer>>();
const mpp = computed(() => (slide.value ? micronsPerPixel(slide.value) : null));

let opening: AbortController | null = null;

function report(text: string, error = false): void {
  status.value = text;
  failed.value = error;
}

/** Opens a slide, the open before cancelled; the previous slide closed once the new one is open. */
async function show(label: string, source: () => Promise<Source> | Source): Promise<void> {
  opening?.abort();
  const abort = new AbortController();
  opening = abort;
  busy.value = true;
  report(`Opening ${label}…`);
  const start = performance.now();
  try {
    const opened = await open(await source(), abort.signal);
    if (abort.signal.aborted) {
      opened.close();
      return;
    }
    slide.value?.close();
    slide.value = opened;
    report(`${label}: ${opened.format}, opened in ${Math.round(performance.now() - start)} ms`);
  } catch (error) {
    if (!isAbort(error)) report(`${label}: ${errorText(error)}`, true);
  } finally {
    if (opening === abort) busy.value = false;
  }
}

function openFiles(files: PickedFile[], path: string): void {
  if (files.length === 0) return;
  const label = files.length === 1 ? files[0].file.name : `${files.length} files`;
  void show(label, () => filesSource(files, path));
}

function openUrl(url: string): void {
  const href = new URL(url, location.href).href;
  // shown without its query: a presigned URL's query holds its credentials
  const label = displayUrl(url);
  if (isManifest(href, location.href))
    void show(label, () => manifestSource(href, opening?.signal));
  else void show(label, () => ({ url: href }));
}

function onDrop(e: DragEvent): void {
  e.preventDefault();
  if (!e.dataTransfer) return;
  droppedFiles(e.dataTransfer).then(
    (files) => openFiles(files, ""),
    (error: unknown) => report(errorText(error), true),
  );
}

function onTileError(error: unknown): void {
  report(`tile: ${errorText(error)}`, true);
}

onMounted(() => {
  const fromAddress = urlFromAddress(location.search, location.hash);
  if (fromAddress) openUrl(fromAddress);
});

onBeforeUnmount(() => {
  opening?.abort();
  slide.value?.close();
});
</script>

<template>
  <div class="page" @dragover.prevent @drop="onDrop">
    <aside>
      <h1>lamelle <span>viewer</span></h1>
      <OpenPanel @files="openFiles" @url="openUrl" />
      <p class="status" :class="{ error: failed, busy }" role="status">{{ status }}</p>
      <InfoPanel v-if="slide" :slide="slide" />
    </aside>
    <main>
      <template v-if="slide">
        <SlideViewer ref="viewer" :slide="slide" @view="view = $event" @tile-error="onTileError" />
        <Minimap :slide="slide" :view="view" @pan="(x, y) => viewer?.panTo(x, y)" />
        <ScaleBar v-if="mpp" :mpp="mpp" :zoom="view.zoom" />
      </template>
      <p v-else class="empty">Drop a slide here.</p>
    </main>
    <aside v-if="slide" class="right">
      <PropertiesPanel :slide="slide" />
    </aside>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  grid-template-columns: 340px 1fr;
  height: 100vh;
}
aside {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: auto;
  padding: 16px;
  border-right: 1px solid var(--border);
  background: var(--bg-page);
}
aside.right {
  border-right: none;
  border-left: 1px solid var(--border);
}
.page:has(aside.right) {
  grid-template-columns: 340px 1fr 340px;
}
h1 {
  margin: 0 0 4px;
  color: var(--purple-700);
  font-size: 18px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.01em;
}
h1 span {
  color: var(--lilac-500);
}
main {
  position: relative;
  overflow: hidden;
  background: var(--bg-canvas);
}
.status {
  margin: 0;
  color: var(--fg-muted);
  font-size: 12.5px;
  overflow-wrap: anywhere;
}
.status.error {
  color: var(--fg-error);
}
.status.busy {
  color: var(--fg-subtle);
}
.empty {
  display: grid;
  place-items: center;
  height: 100%;
  margin: 0;
  color: var(--fg-subtle);
  font-size: 13px;
}
</style>
