import { describe, expect, it } from "vitest";
import { displayUrl, isManifest, urlFromAddress } from "../src/lib/address";

describe("urlFromAddress", () => {
  it("keeps a raw presigned URL's own parameters", () => {
    expect(
      urlFromAddress(
        "?url=https://b.s3.amazonaws.com/s.svs?X-Amz-Algorithm=A&X-Amz-Signature=abc",
        "",
      ),
    ).toBe("https://b.s3.amazonaws.com/s.svs?X-Amz-Algorithm=A&X-Amz-Signature=abc");
  });

  it("decodes an encoded URL", () => {
    expect(urlFromAddress("?url=https%3A%2F%2Fb%2Fs.svs%3FX%3D1%26Y%3D2", "")).toBe(
      "https://b/s.svs?X=1&Y=2",
    );
  });

  it("reads the fragment", () => {
    expect(urlFromAddress("", "#url=https://b/s.svs?X=1&Y=2")).toBe("https://b/s.svs?X=1&Y=2");
  });

  it("takes url= after other parameters", () => {
    expect(urlFromAddress("?debug=1&url=data/s.json", "")).toBe("data/s.json");
  });

  it("is null without url=", () => {
    expect(urlFromAddress("?debug=1", "")).toBeNull();
    expect(urlFromAddress("?url=", "")).toBeNull();
  });
});

describe("displayUrl", () => {
  it("drops the query and the fragment", () => {
    expect(displayUrl("https://b/s.svs?X-Amz-Signature=secret#x")).toBe("https://b/s.svs");
    expect(displayUrl("https://b/s.svs#t")).toBe("https://b/s.svs");
  });
});

describe("isManifest", () => {
  it("looks at the path only", () => {
    expect(isManifest("https://b/s.json?sig=1", "https://a/")).toBe(true);
    expect(isManifest("https://b/s.svs?x=.json", "https://a/")).toBe(false);
    expect(isManifest("data/s.json", "https://a/viewer/")).toBe(true);
  });
});
