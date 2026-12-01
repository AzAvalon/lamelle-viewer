// The slide named by the page's address: `?url=` or `#url=`.

/**
 * The URL after `url=` in the page's query or fragment, or null.
 *
 * `url=` takes the rest of the address, so a presigned URL keeps its own `&` parameters. It can
 * be pasted raw or encoded (`https%3A...`). A fragment (`#url=`) is never sent to the server.
 */
export function urlFromAddress(search: string, hash: string): string | null {
  const m = /[?&#]url=(.*)$/s.exec(search + hash);
  if (!m) return null;
  const value = m[1];
  if (value === "") return null;
  return /^[a-z][a-z0-9+.-]*%3A/i.test(value) ? decodeURIComponent(value) : value;
}

/** A URL as shown on screen: without its query or fragment, where a presigned URL keeps its credentials. */
export function displayUrl(url: string): string {
  return url.split(/[?#]/, 1)[0];
}

/** Whether a URL names a manifest of a slide's files (a `.json` file). */
export function isManifest(url: string, base: string): boolean {
  return new URL(url, base).pathname.endsWith(".json");
}
