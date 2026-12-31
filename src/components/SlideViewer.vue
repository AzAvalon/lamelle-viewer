<script setup lang="ts">
// The slide's Deep Zoom pyramid in deck.gl: an OrthographicView (world units are pixels of the
// full resolution) and a TileLayer whose tiles lamelle reads in its workers.
import { Deck, OrthographicView, type OrthographicViewState } from "@deck.gl/core";
import { TileLayer } from "@deck.gl/geo-layers";
import { BitmapLayer } from "@deck.gl/layers";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { fitZoom, tileBounds, tileRef, topLevel } from "../lib/deepzoom";
import { isAbort, type OpenSlide } from "../lib/slide";

export interface View {
  target: [number, number];
  zoom: number;
  width: number;
  height: number;
}

const props = defineProps<{ slide: OpenSlide }>();
const emit = defineEmits<{ view: [View]; tileError: [unknown] }>();

const container = ref<HTMLDivElement>();
let deck: Deck<OrthographicView> | null = null;
let view: View = { target: [0, 0], zoom: 0, width: 0, height: 0 };

function slideLayer(slide: OpenSlide): TileLayer<ImageBitmap | null> {
  const dz = slide.deepZoom;
  const [width, height] = dz.levels[topLevel(dz)];
  return new TileLayer<ImageBitmap | null>({
    // a new id per slide: nothing of the previous slide's tiles is reused
    id: `slide-${crypto.randomUUID()}`,
    tileSize: dz.tileSize,
    extent: [0, 0, width, height],
    minZoom: -topLevel(dz),
    maxZoom: 0,
    // finer tiles on screens of more than one device pixel per CSS pixel
    zoomOffset: devicePixelRatio > 1 ? 0 : -1,
    // as many tiles requested at once as the workers can read
    maxRequests: slide.workers * 4,
    refinementStrategy: "best-available",
    getTileData: async ({ index, signal }) => {
      const at = tileRef(dz, index);
      if (!at) return null;
      try {
        // deck.gl aborts the signal when it no longer needs the tile: lamelle drops the read
        const image = await dz.tile(at.level, at.col, at.row, { signal });
        if (signal?.aborted) {
          image.close();
          return null;
        }
        return image;
      } catch (error) {
        if (isAbort(error)) return null;
        emit("tileError", error);
        return null;
      }
    },
    onTileUnload: (tile) => tile.content?.close(),
    renderSubLayers: (sub) => {
      const image = sub.data;
      const at = tileRef(dz, sub.tile.index);
      if (!image || !at) return null;
      const [left, top, right, bottom] = tileBounds(dz, at, image.width, image.height);
      return new BitmapLayer({
        id: sub.id,
        image,
        // y grows downwards in the OrthographicView (flipY): the bottom edge first
        bounds: [left, bottom, right, top],
      });
    },
  });
}

function fit(slide: OpenSlide): OrthographicViewState {
  const dz = slide.deepZoom;
  const [width, height] = dz.levels[topLevel(dz)];
  const el = container.value;
  const zoom = fitZoom(width, height, el?.clientWidth ?? 1, el?.clientHeight ?? 1);
  return {
    target: [width / 2, height / 2, 0],
    zoom,
    minZoom: -topLevel(dz) - 2,
    maxZoom: 3,
  };
}

function report(state: OrthographicViewState): void {
  const el = container.value;
  const [x, y] = state.target ?? [0, 0];
  view = {
    target: [x, y],
    zoom: typeof state.zoom === "number" ? state.zoom : 0,
    width: el?.clientWidth ?? 0,
    height: el?.clientHeight ?? 0,
  };
  emit("view", view);
}

function show(slide: OpenSlide): void {
  const state = fit(slide);
  deck?.setProps({ initialViewState: state, layers: [slideLayer(slide)] });
  report(state);
}

/** Centres the view on world point (`x`, `y`), the zoom kept. */
function panTo(x: number, y: number): void {
  const state: OrthographicViewState = { ...fit(props.slide), target: [x, y, 0], zoom: view.zoom };
  deck?.setProps({ initialViewState: state });
  report(state);
}

defineExpose({ panTo });

onMounted(() => {
  deck = new Deck<OrthographicView>({
    parent: container.value,
    // deck.gl prefers WebGPU: stay on WebGL2, which every browser has
    deviceProps: { type: "webgl" },
    views: new OrthographicView({ id: "slide", flipY: true }),
    controller: { scrollZoom: { speed: 0.01, smooth: true }, inertia: 300 },
    initialViewState: fit(props.slide),
    layers: [],
    onViewStateChange: ({ viewState }) => {
      report(viewState as OrthographicViewState);
      return viewState;
    },
    onResize: () => report({ ...fit(props.slide), target: [...view.target, 0], zoom: view.zoom }),
  });
  show(props.slide);
});

watch(
  () => props.slide,
  (slide) => show(slide),
);

onBeforeUnmount(() => {
  deck?.finalize();
  deck = null;
});
</script>

<template>
  <div ref="container" class="viewer" />
</template>

<style scoped>
.viewer {
  position: absolute;
  inset: 0;
  background: var(--bg-canvas);
}
</style>
