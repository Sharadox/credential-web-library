// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ItemUnverifiedNotice } from "@sharadox/credential-web-library/item-unverified-notice";

afterEach(cleanup);

test("says how many items can't be verified, never what they are, and nothing when none", () => {
  const { rerender, container } = render(<ItemUnverifiedNotice locale="en" count={1} />);
  expect(screen.getByRole("heading", { name: "1 Item Can't Be Verified" })).toBeTruthy();
  expect(
    screen.getByText(
      "It was changed, or signed by someone who isn't a member, so it isn't shown. Everything else in this vault is.",
    ),
  ).toBeTruthy();
  rerender(<ItemUnverifiedNotice locale="en" count={2} />);
  expect(screen.getByRole("heading", { name: "2 Items Can't Be Verified" })).toBeTruthy();
  expect(
    screen.getByText(
      "They were changed, or signed by someone who isn't a member, so they aren't shown. Everything else in this vault is.",
    ),
  ).toBeTruthy();
  rerender(<ItemUnverifiedNotice locale="en" count={0} />);
  expect(container.textContent).toBe("");
});

test("in Portuguese too", () => {
  const { rerender } = render(<ItemUnverifiedNotice locale="pt" count={1} />);
  expect(screen.getByRole("heading", { name: "1 Item Não Pode Ser Verificado" })).toBeTruthy();
  expect(
    screen.getByText(
      "Foi alterado, ou assinado por alguém que não é membro, por isso não é mostrado. Tudo o resto deste cofre é.",
    ),
  ).toBeTruthy();
  rerender(<ItemUnverifiedNotice locale="pt" count={4} />);
  expect(screen.getByRole("heading", { name: "4 Itens Não Podem Ser Verificados" })).toBeTruthy();
  expect(
    screen.getByText(
      "Foram alterados, ou assinados por alguém que não é membro, por isso não são mostrados. Tudo o resto deste cofre é.",
    ),
  ).toBeTruthy();
});

test("a read refused as unverified is said plainly", async () => {
  const { explainCredentialError } = await import("@sharadox/credential-web-library/credential-words");
  const { CredentialItemError } = await import("@sharadox/credential-web-library/credential-item-error");
  expect(explainCredentialError(new CredentialItemError("unverified"), "en")).toBe(
    "This item can't be verified: it was changed, or signed by someone who isn't a member.",
  );
  expect(explainCredentialError(new CredentialItemError("unverified"), "pt")).toBe(
    "Este item não pode ser verificado: foi alterado, ou assinado por alguém que não é membro.",
  );
});
