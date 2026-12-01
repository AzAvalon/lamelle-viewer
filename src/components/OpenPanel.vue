<script setup lang="ts">
// Where a slide comes from: files, a folder (MRXS, VSI, DICOM...), or a URL. Files can also be
// dropped anywhere on the page.
import { ref } from "vue";
import { pickedFiles, type PickedFile } from "../lib/slide";

const emit = defineEmits<{ files: [PickedFile[], string]; url: [string] }>();

const url = ref("");
const path = ref("");

function onFiles(e: Event): void {
  const input = e.target as HTMLInputElement;
  if (input.files?.length) emit("files", pickedFiles(input.files), path.value.trim());
  input.value = "";
}

function onUrl(): void {
  const value = url.value.trim();
  if (value) emit("url", value);
}
</script>

<template>
  <section class="card open">
    <label class="button primary">
      Open files
      <input type="file" multiple hidden @change="onFiles" />
    </label>
    <label class="button">
      Open folder
      <input type="file" webkitdirectory hidden @change="onFiles" />
    </label>
    <form @submit.prevent="onUrl">
      <input v-model="url" type="url" placeholder="https://… (a slide, or a .json manifest)" />
      <button type="submit" class="button">Open URL</button>
    </form>
    <input
      v-model="path"
      class="path"
      type="text"
      placeholder="Main file, if several (e.g. slide.mrxs)"
    />
    <p class="hint">Or drop files or a folder anywhere. Nothing is uploaded.</p>
  </section>
</template>

<style scoped>
.open {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.button {
  display: inline-block;
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-surface);
  color: var(--fg);
  font-size: 13px;
  line-height: 20px;
  text-align: center;
  white-space: nowrap;
  cursor: pointer;
  transition: background var(--duration) var(--ease);
}
.button:hover {
  background: var(--bg-subtle);
}
.button.primary {
  border-color: var(--primary);
  background: var(--primary);
  color: #fff;
  font-weight: 500;
}
.button.primary:hover {
  background: color-mix(in srgb, var(--primary) 90%, transparent);
}
form {
  display: flex;
  gap: 6px;
}
form input {
  flex: 1;
  min-width: 0;
}
input[type="url"],
.path {
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  font-size: 13px;
  line-height: 20px;
}
input::placeholder {
  color: var(--fg-subtle);
}
.hint {
  margin: 0;
  color: var(--fg-subtle);
  font-size: 12px;
}
</style>
