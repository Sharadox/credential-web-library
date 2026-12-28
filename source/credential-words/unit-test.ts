import { expect, test } from "vitest";
import { FolderApiError } from "@sharadox/end-to-end-encryption-web-library/folder-api-error";
import {
  CREDENTIAL_WORDS,
  dateText,
  explainCredentialError,
  explainImportSkip,
  itemCountText,
  say,
  sizeText,
} from "@sharadox/credential-web-library/credential-words";

test("every phrase is in both languages, never empty, with the same values to put in", () => {
  const walk = (node: object): void => {
    for (const value of Object.values(node) as object[]) {
      if ("en" in value && "pt" in value) {
        const { en, pt } = value as { en: string; pt: string };
        expect(en.length).toBeGreaterThan(0);
        expect(pt.length).toBeGreaterThan(0);
        const keys = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
        expect(keys(pt)).toEqual(keys(en));
      } else walk(value);
    }
  };
  walk(CREDENTIAL_WORDS);
});

test("puts values in, keeping any it wasn't given", () => {
  expect(say(CREDENTIAL_WORDS.common.copied, "pt", { seconds: 30 })).toBe("Copiado. Limpa-se em 30 s.");
  expect(say(CREDENTIAL_WORDS.common.copy, "en")).toBe("Copy {name}");
});

test("explains the reasons it knows, anything else as a general failure", () => {
  expect(explainCredentialError({ reason: "forbidden" }, "en")).toBe("You aren't allowed to do that in this vault.");
  expect(explainCredentialError({ reason: "encrypted-export" }, "pt")).toBe(
    "Esta exportação está encriptada. Exporte de novo sem palavra-passe.",
  );
  expect(explainCredentialError({ reason: "toString" }, "en")).toBe("Something went wrong. Please try again.");
  expect(explainCredentialError({ reason: 4 }, "en")).toBe("Something went wrong. Please try again.");
  expect(explainCredentialError(new Error("secret detail"), "en")).toBe("Something went wrong. Please try again.");
  expect(explainCredentialError(null, "en")).toBe("Something went wrong. Please try again.");
  expect(explainImportSkip("trashed", "en")).toBe("it was in the trash");
  expect(explainImportSkip("constructor", "pt")).toBe("não pôde ser importado");
});

test("the account system's refusals (a folder API 403 with its `refusal`) say why, in both languages", () => {
  const refused = (refusal?: string) => new FolderApiError(403, "forbidden", refusal);
  expect(explainCredentialError(refused("prohibition"), "en")).toBe(
    "Your account can't make changes right now. You can still read and export your items.",
  );
  expect(explainCredentialError(refused("prohibition"), "pt")).toBe(
    "A sua conta não pode fazer alterações de momento. Continua a poder ler e exportar os seus itens.",
  );
  expect(explainCredentialError(refused("authorization"), "en")).toBe("This Access isn't allowed to do that.");
  expect(explainCredentialError(refused("authorization"), "pt")).toBe("Este Acesso não tem permissão para fazer isso.");
  expect(explainCredentialError(refused("authentication"), "en")).toBe(
    "Confirm it's you: sign in again, then try again.",
  );
  expect(explainCredentialError(refused("authentication"), "pt")).toBe(
    "Confirme que é você: inicie sessão de novo e tente outra vez.",
  );
  expect(explainCredentialError(refused("closed"), "en")).toBe("Sharadox Credentials isn't open to your account yet.");
  expect(explainCredentialError(refused("closed"), "pt")).toBe(
    "O Sharadox Credentials ainda não está aberto à sua conta.",
  );
});

test("a refusal without `refusal`, or one the words don't know, says what it said before", () => {
  const before = "You aren't allowed to do that in this vault.";
  expect(explainCredentialError(new FolderApiError(403, "forbidden"), "en")).toBe(before);
  expect(explainCredentialError(new FolderApiError(403, "forbidden", "toString"), "en")).toBe(before);
  expect(explainCredentialError(new FolderApiError(403, "forbidden", "something-new"), "en")).toBe(before);
  expect(explainCredentialError({ reason: "forbidden", refusal: 7 }, "en")).toBe(before);
  expect(explainCredentialError(new FolderApiError(404, "not-found"), "pt")).toBe("Isso já não existe.");
});

test("counts, sizes and dates in the reader's language", () => {
  expect(itemCountText(1, "en")).toBe("1 item");
  expect(itemCountText(3, "pt")).toBe("3 itens");
  expect(sizeText(100, "en")).toBe("100 B");
  expect(sizeText(512 * 1024, "en")).toBe("512 KB");
  expect(sizeText(1.5 * 1024 * 1024, "pt")).toBe("1,5 MB");
  expect(dateText("2027-01-04T10:00:00.000Z", "en")).toBe("Jan 4, 2027");
  expect(dateText("2027-01-04T10:00:00.000Z", "pt")).toMatch(/2027/);
});

test("vaults are called vaults (cofres), as on every screen: no phrase says folder or pasta, in either language", () => {
  const found: string[] = [];
  const walk = (node: object, path: string): void => {
    for (const [key, value] of Object.entries(node) as [string, object][]) {
      if ("en" in value && "pt" in value) {
        for (const text of [(value as { en: string }).en, (value as { pt: string }).pt])
          if (/\b(folders?|pastas?)\b/i.test(text)) found.push(`${path}${key}: ${text}`);
      } else walk(value, `${path}${key}.`);
    }
  };
  walk(CREDENTIAL_WORDS, "");
  expect(found).toEqual([]);
  expect(CREDENTIAL_WORDS.vault.description).toEqual({
    en: "Safe places for your items. Each vault is end-to-end encrypted and can be shared on its own.",
    pt: "Lugares seguros para os seus itens. Cada cofre é encriptado de ponta a ponta e pode ser partilhado à parte.",
  });
});

test("a write to a vault waiting for its new key says to give it one first, in both languages", () => {
  expect(explainCredentialError(new FolderApiError(409, "rotation"), "en")).toBe("This vault needs a new key first.");
  expect(explainCredentialError(new FolderApiError(409, "rotation"), "pt")).toBe(
    "Este cofre precisa primeiro de uma nova chave.",
  );
  // Any other conflict keeps its own words.
  expect(explainCredentialError(new FolderApiError(409, "conflict"), "en")).toBe(
    "Someone changed this at the same time. Reload and try again.",
  );
});
