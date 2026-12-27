import { expect, test } from "vitest";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { findLogins, matchUrl } from "@sharadox/credential-web-library/url-match";

test("matches the same host exactly and its subdomains", () => {
  expect(matchUrl("https://bank.example/login", "https://bank.example/account?x=1")).toBe("exact");
  expect(matchUrl("https://bank.example", "https://app.bank.example/")).toBe("subdomain");
  expect(matchUrl("https://BANK.example", "https://bank.EXAMPLE")).toBe("exact");
  expect(matchUrl("https://app.bank.example", "https://bank.example")).toBeNull();
  expect(matchUrl("https://bank.example", "https://notbank.example")).toBeNull();
  expect(matchUrl("https://bank.example", "https://bank.example.evil.test")).toBeNull();
});

test("never fills an http page from an https address, but lets http addresses fill https pages", () => {
  expect(matchUrl("https://bank.example", "http://bank.example")).toBeNull();
  expect(matchUrl("http://bank.example", "https://bank.example")).toBe("exact");
  expect(matchUrl("http://bank.example", "http://bank.example")).toBe("exact");
});

test("takes an address without a scheme as https, and needs the port when one is saved", () => {
  expect(matchUrl("bank.example", "https://bank.example")).toBe("exact");
  expect(matchUrl("bank.example", "http://bank.example")).toBeNull();
  expect(matchUrl("https://bank.example:8443", "https://bank.example:8443/")).toBe("exact");
  expect(matchUrl("https://bank.example:8443", "https://bank.example/")).toBeNull();
  expect(matchUrl("https://bank.example", "https://bank.example:8443/")).toBeNull();
});

test("matches nothing for other schemes or unreadable addresses", () => {
  expect(matchUrl("android://Zm9v@com.example.app/", "https://com.example.app")).toBeNull();
  expect(matchUrl("https://bank.example", "file:///etc/passwd")).toBeNull();
  expect(matchUrl("https://bank.example", "not an address")).toBeNull();
  expect(matchUrl("", "https://bank.example")).toBeNull();
  expect(matchUrl("https://", "https://bank.example")).toBeNull();
});

test("finds the logins for a page, exact hosts first, other kinds ignored", () => {
  const parent = createCredentialItem({ kind: "login", name: "Parent", urls: ["https://bank.example"] });
  const exact = createCredentialItem({ kind: "login", name: "Exact", urls: ["x", "https://app.bank.example"] });
  const other = createCredentialItem({ kind: "login", name: "Other", urls: ["https://other.example"] });
  const note = createCredentialItem({ kind: "note", name: "Note" });
  expect(findLogins([parent, other, note, exact], "https://app.bank.example/home")).toEqual([exact, parent]);
  const entries = [{ item: parent }, { item: note }];
  expect(findLogins(entries, "https://bank.example", (entry) => entry.item)).toEqual([entries[0]]);
});
