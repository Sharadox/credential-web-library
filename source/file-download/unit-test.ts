// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vitest";
import { downloadFile } from "@sharadox/credential-web-library/file-download";

afterEach(() => vi.restoreAllMocks());

test("saves a text or bytes under its name, then frees the address", async () => {
  const blobs: Blob[] = [];
  const create = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    blobs.push(blob as Blob);
    return "blob:download";
  });
  const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const clicked: { href: string; download: string }[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push({ href: this.href, download: this.download });
  });
  downloadFile({ name: "credentials.json", content: "{}", mediaType: "application/json" });
  downloadFile({ name: "photo.png", content: new Uint8Array([1, 2, 3]), mediaType: "image/png" });
  expect(clicked).toEqual([
    { href: "blob:download", download: "credentials.json" },
    { href: "blob:download", download: "photo.png" },
  ]);
  expect(create).toHaveBeenCalledTimes(2);
  expect(revoke).toHaveBeenCalledWith("blob:download");
  expect(blobs[0]!.type).toBe("application/json");
  expect(await blobs[0]!.text()).toBe("{}");
  expect(blobs[1]!.size).toBe(3);
  expect(document.querySelector("a")).toBeNull();
});
