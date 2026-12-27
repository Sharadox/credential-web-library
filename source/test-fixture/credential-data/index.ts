import { vi } from "vitest";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import type { CredentialStore, StoredItem, Vault } from "@sharadox/credential-web-library/credential-store/type";

/** Every permission. */
export const ALL = { write: true, delete: true, share: true };

/** A vault of the account, any value changed. */
export const vaultOf = (vault: Partial<Vault> & { id: string; name: string }): Vault => ({
  color: null,
  description: null,
  permission: ALL,
  owner: true,
  default: false,
  invitation: false,
  rotation: false,
  ...vault,
});

export const VAULTS: Vault[] = [
  vaultOf({ id: "personal", name: "Personal", default: true }),
  vaultOf({ id: "work", name: "Work" }),
  vaultOf({ id: "family", name: "Family", owner: false, permission: { write: false, delete: false, share: false } }),
  vaultOf({ id: "team", name: "Team", owner: false, invitation: true }),
];

const NOW = new Date("2027-01-04T10:00:00.000Z");

export const LOGIN: StoredItem = {
  id: "login-1",
  vaultId: "personal",
  deleted: false,
  item: createCredentialItem(
    {
      kind: "login",
      name: "Bank of Lisbon",
      username: "ana",
      email: "ana@example.com",
      password: "hunter2",
      urls: ["https://bank.example", "android://bank.app"],
      oneTimePassword: "otpauth://totp/Bank:ana?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
      favorite: true,
      note: "Branch in Faro",
      fields: [
        { name: "Customer Number", value: "123", hidden: false },
        { name: "Memorable Word", value: "lighthouse", hidden: true },
      ],
      passwordHistory: [{ password: "older-secret", changedAt: "2026-12-01T09:00:00.000Z" }],
      attachments: [{ id: "a1", name: "contract.pdf", mediaType: "application/pdf", data: "AQID", size: 3 }],
    },
    { now: NOW },
  ),
};

export const NOTE: StoredItem = {
  id: "note-1",
  vaultId: "work",
  deleted: false,
  item: createCredentialItem({ kind: "note", name: "Alarm Code", note: "Front door: 4321\nBack: 1234" }, { now: NOW }),
};

export const CARD: StoredItem = {
  id: "card-1",
  vaultId: "personal",
  deleted: false,
  item: createCredentialItem(
    {
      kind: "card",
      name: "Visa",
      holder: "Ana Silva",
      number: "4111111111111234",
      expiryMonth: "04",
      expiryYear: "2030",
      securityCode: "987",
      pin: "5555",
      brand: "visa",
    },
    { now: NOW },
  ),
};

export const IDENTITY: StoredItem = {
  id: "identity-1",
  vaultId: "personal",
  deleted: false,
  item: createCredentialItem(
    {
      kind: "identity",
      name: "Me",
      firstName: "Ana",
      lastName: "Silva",
      email: "ana@example.com",
      taxNumber: "123456789",
      passportNumber: "P123",
      city: "Faro",
    },
    { now: NOW },
  ),
};

/** A store whose every call is a spy, answering as a working store would. */
export const createTestStore = (): { [Key in keyof CredentialStore]: ReturnType<typeof vi.fn> } & CredentialStore =>
  ({
    vaultList: vi.fn(async () => ({ vaults: VAULTS, refused: [] })),
    vaultCreate: vi.fn(async () => "new-vault"),
    vaultEnsure: vi.fn(async () => VAULTS[0]),
    vaultRename: vi.fn(async () => {}),
    vaultDelete: vi.fn(async () => {}),
    itemList: vi.fn(async () => ({ items: [LOGIN], refused: [] })),
    itemRead: vi.fn(async () => LOGIN),
    itemCreate: vi.fn(async () => "new-item"),
    itemWrite: vi.fn(async ({ item }) => ({ ...item, updatedAt: "2027-01-05T10:00:00.000Z" })),
    itemMove: vi.fn(async () => {}),
    itemDelete: vi.fn(async () => {}),
    itemRestore: vi.fn(async () => {}),
    importInto: vi.fn(async () => ({ created: 0, vaults: [] })),
    exportAll: vi.fn(async () => ({ vaults: [], refused: [] })),
  }) as never;

/** A refusal as the folder client throws it. */
export const refusal = (reason: string) => Object.assign(new Error(reason), { status: 403, reason });
