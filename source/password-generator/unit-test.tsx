// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { passphraseEntropy } from "@sharadox/credential-web-library/passphrase-generate";
import {
  DIGITS,
  LOWERCASE,
  passwordEntropy,
  SYMBOLS,
  UPPERCASE,
} from "@sharadox/credential-web-library/password-generate";
import { PasswordGenerator } from "@sharadox/credential-web-library/password-generator";
import { createTestClipboard } from "@sharadox/credential-web-library/test-fixture/clipboard";
import { seededCrypto } from "@sharadox/credential-web-library/test-fixture/seeded-crypto";

afterEach(cleanup);

const result = () => screen.getByRole("status", { name: "Generated Password" }).textContent!;
const check = (name: string) => act(async () => fireEvent.click(screen.getByRole("checkbox", { name })));
const type = (name: string, value: string) =>
  act(async () => fireEvent.change(screen.getByLabelText(name), { target: { value } }));
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));

const draw = async (properties: Partial<React.ComponentProps<typeof PasswordGenerator>> = {}) => {
  const clipboard = createTestClipboard();
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <PasswordGenerator locale="en" crypto={seededCrypto(7)} clipboard={clipboard} {...properties} />
      </ToastProvider>,
    ),
  );
  return clipboard;
};

test("a 20-character password of every set at first, its exact entropy and its strength", async () => {
  await draw();
  expect(result()).toHaveLength(20);
  for (const set of [LOWERCASE, UPPERCASE, DIGITS, SYMBOLS])
    expect([...result()].some((character) => set.includes(character))).toBe(true);
  expect(screen.getByText(`${Math.floor(passwordEntropy({}))} bits of entropy`)).toBeTruthy();
  expect(screen.getByText("Very Strong")).toBeTruthy();
});

test("follows every option, and never lets the last kind of character go", async () => {
  await draw();
  await type("Length", "8");
  expect(result()).toHaveLength(8);
  await check("Symbols (!#$%…)");
  await check("Uppercase (A–Z)");
  await check("Digits (0–9)");
  expect([...result()].every((character) => LOWERCASE.includes(character))).toBe(true);
  expect(screen.getByText("Weak")).toBeTruthy();
  const last = screen.getByRole("checkbox", { name: "Lowercase (a–z)" });
  expect((last as HTMLInputElement).disabled).toBe(true);
  expect(screen.getByText("Keep at least one kind of character.")).toBeTruthy();
  await check("Digits (0–9)");
  await check("Avoid Look-Alikes (0O1lI)");
  expect(result()).not.toMatch(/[0O1lI]/);
  // An emptied length keeps the last one.
  await type("Length", "");
  expect(result()).toHaveLength(8);
});

test("passphrases: words, separator, capitals and a digit", async () => {
  await draw({ defaultMode: "passphrase" });
  expect(result().split("-")).toHaveLength(5);
  await type("Words", "4");
  await type("Separator", ".");
  expect(result().split(".")).toHaveLength(4);
  await check("Capitalize Words");
  for (const word of result().split(".")) expect(word[0]).toMatch(/[A-Z]/);
  await check("Add a Digit");
  expect(result()).toMatch(/\d/);
  expect(screen.getByText(`${Math.floor(passphraseEntropy({ words: 4, digit: true }))} bits of entropy`)).toBeTruthy();
  await type("Words", "");
  expect(result().split(".")).toHaveLength(4);
});

test("switches between the two kinds, regenerates, copies with a clear, and hands the password over", async () => {
  const onUse = vi.fn();
  const clipboard = await draw({ onUse });
  const first = result();
  await press("Regenerate");
  expect(result()).not.toBe(first);
  await act(async () => fireEvent.click(screen.getByRole("tab", { name: "Passphrase" })));
  expect(result()).toContain("-");
  await press("Copy Generated Password");
  expect(clipboard.held()).toBe(result());
  await press("Use This Password");
  expect(onUse).toHaveBeenCalledWith(result());
});

test("works alone, with no store, no notifications and no Use button, in Portuguese", async () => {
  await act(async () => render(<PasswordGenerator locale="pt" crypto={seededCrypto(3)} />));
  expect(screen.getByRole("status", { name: "Palavra-passe Gerada" }).textContent).toHaveLength(20);
  expect(screen.queryByRole("button", { name: "Usar Esta Palavra-passe" })).toBeNull();
});

test("drawn on the server, no password is made until the page runs on the device", () => {
  const html = renderToString(<PasswordGenerator locale="en" crypto={seededCrypto(7)} />);
  expect(html).toContain("Generated Password");
  expect(html).not.toMatch(/<output[^>]*>[^<]+<\/output>/);
});
