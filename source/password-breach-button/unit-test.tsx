// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PasswordBreachButton } from "@sharadox/credential-web-library/password-breach-button";
import type { PasswordBreachResult } from "@sharadox/credential-web-library/password-breach-check/type";

afterEach(cleanup);

const press = (name: RegExp | string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));

test("nothing is checked until the person asks; then the leaks found show, in the reader's numbers", async () => {
  const check = vi.fn(async (): Promise<PasswordBreachResult> => ({ breached: true, count: 52373976 }));
  render(<PasswordBreachButton locale="en" password="password" check={check} />);
  expect(check).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toBe("");
  await press("Check for Leaks");
  expect(check).toHaveBeenCalledWith("password");
  expect(screen.getByRole("status").textContent).toBe("Found in 52,373,976 leaks: change it.");
  expect(screen.getByRole("status").getAttribute("data-tone")).toBe("danger");
});

test("one leak, none, and a failed check (never shown as safe), in Portuguese too", async () => {
  const answers: PasswordBreachResult[] = [
    { breached: true, count: 1 },
    { breached: false, count: 0 },
    { failed: true },
  ];
  const check = vi.fn(async () => answers.shift()!);
  render(<PasswordBreachButton locale="pt" password="segredo" check={check} />);
  await press("Procurar em Fugas");
  expect(screen.getByRole("status").textContent).toBe("Encontrada em 1 fuga: altere-a.");
  await press("Procurar em Fugas");
  expect(screen.getByRole("status").textContent).toBe("Não encontrada em fugas conhecidas.");
  expect(screen.getByRole("status").getAttribute("data-tone")).toBe("success");
  await press("Procurar em Fugas");
  expect(screen.getByRole("status").textContent).toBe("Não foi possível procurar. Tente de novo daqui a pouco.");
  expect(screen.getByRole("status").getAttribute("data-tone")).toBe("neutral");
});

test("while checking, the button waits; a result is dropped once the password changes", async () => {
  let finish: (result: PasswordBreachResult) => void = () => {};
  const check = vi.fn(() => new Promise<PasswordBreachResult>((resolve) => (finish = resolve)));
  const { rerender } = render(<PasswordBreachButton locale="en" password="first" check={check} />);
  await press("Check for Leaks");
  expect(screen.getByRole("button", { name: /Check/ }).getAttribute("aria-busy")).toBe("true");
  rerender(<PasswordBreachButton locale="en" password="second" check={check} />);
  await act(async () => finish({ breached: true, count: 5 }));
  expect(screen.getByRole("status").textContent).toBe("");
  // A shown result goes when the password changes.
  check.mockImplementationOnce(async () => ({ breached: false, count: 0 }));
  await press("Check for Leaks");
  expect(screen.getByRole("status").textContent).toBe("Not found in known leaks.");
  rerender(<PasswordBreachButton locale="en" password="third" check={check} />);
  expect(screen.getByRole("status").textContent).toBe("");
});

test("says what is sent, and has no button without a password", () => {
  const { rerender } = render(<PasswordBreachButton locale="en" password="x" />);
  expect(screen.getByText(/first 5 characters of the password's SHA-1 hash/)).toBeTruthy();
  rerender(<PasswordBreachButton locale="en" password="" />);
  expect(screen.queryByRole("button")).toBeNull();
});

test("large counts read in Portuguese numbers", async () => {
  render(
    <PasswordBreachButton locale="pt" password="password" check={async () => ({ breached: true, count: 52373976 })} />,
  );
  await press("Procurar em Fugas");
  expect(screen.getByRole("status").textContent?.replace(/\s/g, " ")).toBe("Encontrada em 52 373 976 fugas: altere-a.");
});

test("a check that rejects says it couldn't check, never Not found, and the button works again", async () => {
  const check = vi.fn(async (): Promise<PasswordBreachResult> => {
    throw new TypeError("Failed to fetch");
  });
  render(<PasswordBreachButton locale="en" password="password" check={check} />);
  await press("Check for Leaks");
  expect(screen.getByRole("status").textContent).toBe("Couldn't check. Try again in a moment.");
  expect(screen.queryByText("Not found in known leaks.")).toBeNull();
  const button = screen.getByRole("button", { name: /Check/ });
  expect(button.getAttribute("aria-busy")).toBeNull();
  await press("Check for Leaks");
  expect(check).toHaveBeenCalledTimes(2);
});

test("a check that throws at once is handled the same way", async () => {
  const check = vi.fn((): Promise<PasswordBreachResult> => {
    throw new Error("crypto.subtle is undefined");
  });
  render(<PasswordBreachButton locale="pt" password="password" check={check} />);
  await press("Procurar em Fugas");
  expect(screen.getByRole("status").textContent).toBe("Não foi possível procurar. Tente de novo daqui a pouco.");
  expect(screen.getByRole("button", { name: /Procurar/ }).getAttribute("aria-busy")).toBeNull();
});
