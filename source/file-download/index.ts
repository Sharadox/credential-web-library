/**
 * Saves a text or bytes as a file in the browser (an export, an attachment), under its name, freeing its address
 * after. Nothing is sent anywhere: the file is made on the device.
 *
 * @example
 * downloadFile({ name: "credentials.json", content: json, mediaType: "application/json" });
 */
export function downloadFile({
  name,
  content,
  mediaType,
}: {
  name: string;
  content: string | Uint8Array<ArrayBuffer>;
  mediaType: string;
}): void {
  const address = URL.createObjectURL(new Blob([content], { type: mediaType }));
  const anchor = document.createElement("a");
  anchor.href = address;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(address);
}
