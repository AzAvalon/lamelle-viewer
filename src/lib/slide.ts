// lamelle in the page: one engine (its workers), opening a slide from files, a URL or a
// manifest, with its Deep Zoom pyramid.

import { createEngine, type DeepZoom, type Engine, type Slide, type Source } from "lamelle";

/** A file of a manifest: its URL. */
export type ManifestEntry = string | { url: string };

/** An open slide and its Deep Zoom pyramid, as the viewer shows them. */
export interface OpenSlide {
  slide: Slide;
  deepZoom: DeepZoom;
  /** OpenSlide's vendor name (`aperio`, `mirax`...), else lamelle's flavour. */
  format: string;
  /** The workers reading it. */
  workers: number;
  close(): void;
}

/** The side of a Deep Zoom tile, in pixels. */
const TILE_SIZE = 254;

let engine: Promise<Engine> | null = null;

/** lamelle's engine, started once: its defaults (workers from cores, memory from the device's). */
function setup(): Promise<Engine> {
  engine ??= createEngine({});
  return engine;
}

/** Opens a slide and its Deep Zoom pyramid; `signal` cancels the open. */
export async function open(source: Source, signal?: AbortSignal): Promise<OpenSlide> {
  const e = await setup();
  const slide = await e.open(source, { signal });
  try {
    const deepZoom = await slide.deepZoom({ tileSize: TILE_SIZE }, { signal });
    const info = slide.info;
    return {
      slide,
      deepZoom,
      format: info.properties["openslide.vendor"] ?? info.flavor,
      workers: e.workers,
      close: () => slide.close(),
    };
  } catch (error) {
    slide.close();
    throw error;
  }
}

/** A file and its path relative to what the user picked or dropped. */
export interface PickedFile {
  file: File;
  path: string;
}

/** The files of an `<input type="file">`, with their folder paths when a folder was picked. */
export function pickedFiles(list: FileList | File[]): PickedFile[] {
  return [...list].map((file) => ({ file, path: file.webkitRelativePath || file.name }));
}

/** The files of a drop, folders walked; paths relative to the drop. */
export async function droppedFiles(data: DataTransfer): Promise<PickedFile[]> {
  // the entries now: a DataTransfer is emptied once the handler yields
  const entries = [...data.items]
    .map((item) => item.webkitGetAsEntry?.())
    .filter((e): e is FileSystemEntry => e != null);
  if (entries.length === 0) return pickedFiles(data.files);
  const out: PickedFile[] = [];
  const walk = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject),
      );
      out.push({ file, path: entry.fullPath.replace(/^\//, "") });
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      // a directory is read in batches, until an empty one
      for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
          reader.readEntries(resolve, reject),
        );
        if (batch.length === 0) break;
        await Promise.all(batch.map(walk));
      }
    }
  };
  await Promise.all(entries.map(walk));
  return out;
}

/** The source of picked files; `path` names the slide's main file when several could be. */
export function filesSource(files: PickedFile[], path?: string): Source {
  return { files, path: path || undefined };
}

/**
 * The source of a manifest: `{ "path": "s.mrxs", "files": { "s.mrxs": url, ... } }`, or the
 * `files` object alone. Its URLs are relative to the manifest's.
 */
export async function manifestSource(url: string, signal?: AbortSignal): Promise<Source> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`manifest: HTTP ${res.status}`);
  const json: unknown = await res.json();
  if (typeof json !== "object" || json === null) throw new Error("manifest: not a JSON object");
  const record = json as { files?: Record<string, ManifestEntry>; path?: string };
  const files = record.files ?? (json as Record<string, ManifestEntry>);
  const manifest: Record<string, ManifestEntry> = {};
  for (const [p, v] of Object.entries(files)) {
    if (typeof v === "string") manifest[p] = { url: new URL(v, res.url).href };
    else if (v && typeof v === "object" && typeof v.url === "string")
      manifest[p] = { ...v, url: new URL(v.url, res.url).href };
    else throw new Error(`manifest: no URL for ${p}`);
  }
  return { manifest, path: typeof record.path === "string" ? record.path : undefined };
}

/** The slide's resolution in µm per pixel, or null when it does not say. */
export function micronsPerPixel(slide: OpenSlide): number | null {
  const v = Number(slide.slide.info.properties["openslide.mpp-x"]);
  return v > 0 && Number.isFinite(v) ? v : null;
}

/** Whether an error is a cancellation. */
export function isAbort(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

/** An error as shown on screen. lamelle's messages carry URLs without their query already. */
export function errorText(error: unknown): string {
  if (error && typeof error === "object" && "kind" in error && error instanceof Error)
    return `${String(error.kind)}: ${error.message}`;
  return error instanceof Error ? error.message : String(error);
}
