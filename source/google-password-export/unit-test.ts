import { expect, test } from "vitest";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { exportGooglePasswords } from "@sharadox/credential-web-library/google-password-export";
import { importGooglePasswords } from "@sharadox/credential-web-library/google-password-import";

test("writes logins as Chrome's CSV, one row each with its first address, and leaves other kinds out", () => {
  const items = [
    createCredentialItem({
      kind: "login",
      name: "Bank",
      username: "ana",
      password: 'p,"w',
      urls: ["https://bank.example", "https://bank.example/other"],
      note: "line\nnext",
    }),
    createCredentialItem({ kind: "login", name: "Mail", email: "ana@mail.example", password: "pw" }),
    createCredentialItem({ kind: "note", name: "Note" }),
  ];
  const csv = exportGooglePasswords(items);
  expect(csv).toBe(
    'name,url,username,password,note\nBank,https://bank.example,ana,"p,""w","line\nnext"\nMail,,ana@mail.example,pw,\n',
  );
  const back = importGooglePasswords(csv, { vaultName: "Chrome" }).vaults[0]!.items;
  expect(back.map((item) => item.kind === "login" && [item.name, item.username, item.password, item.urls])).toEqual([
    ["Bank", "ana", 'p,"w', ["https://bank.example"]],
    ["Mail", "ana@mail.example", "pw", []],
  ]);
});
