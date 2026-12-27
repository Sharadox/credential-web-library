import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { importGooglePasswords } from "@sharadox/credential-web-library/google-password-import";
import { ImportError } from "@sharadox/credential-web-library/import-error";

const fixture = readFileSync(`${import.meta.dirname}/test-fixture/chrome.csv`, "utf8");

test("imports Chrome's and Google Passwords' CSV into one vault", () => {
  const { vaults, skipped } = importGooglePasswords(fixture, { vaultName: "Google Passwords" });
  expect(vaults).toHaveLength(1);
  expect(vaults[0]!.name).toBe("Google Passwords");
  const items = vaults[0]!.items;
  expect(items.map((item) => [item.kind, item.name])).toEqual([
    ["login", "accounts.google.com"],
    ["login", "example.com"],
    ["login", "shop.example"],
    ["login", "android://Zm9v@com.example.app/"],
    ["login", "broken.example"],
    ["login", "not a url either"],
  ]);
  expect(items[0]).toMatchObject({
    username: "ana@gmail.com",
    password: "p@ss,word",
    urls: ["https://accounts.google.com/signin/v2/challenge/pwd"],
    note: "",
  });
  expect(items[1]).toMatchObject({ note: "Shared with\nfamily", password: "hunter2" });
  expect(items[2]).toMatchObject({ password: 'say "hi"' });
  expect(items[4]).toMatchObject({ urls: ["not a url"], password: "" });
  expect(skipped).toEqual([{ position: 5, name: "", reason: "empty" }]);
});

test("reads older exports without a note column", () => {
  const { vaults } = importGooglePasswords("name,url,username,password\nmail,https://mail.example,ana,pw\n", {
    vaultName: "Chrome",
  });
  expect(vaults[0]!.items[0]).toMatchObject({ name: "mail", note: "", password: "pw" });
});

test("refuses files that aren't a Google export", () => {
  expect(() => importGooglePasswords("title,secret\nx,y\n", { vaultName: "x" })).toThrow(ImportError);
  expect(() => importGooglePasswords('name,url,username,password\n"open', { vaultName: "x" })).toThrow(
    expect.objectContaining({ reason: "malformed" }),
  );
});
