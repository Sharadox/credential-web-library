import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { ItemPanel } from "@sharadox/credential-web-library/item-panel";
import type { StoredItem } from "@sharadox/credential-web-library/credential-store/type";
import {
  CARD,
  createTestStore,
  IDENTITY,
  NOTE,
  VAULTS,
} from "@sharadox/credential-web-library/test-fixture/credential-data";

/** A login as a person saves one: a web address, a one-time password, a note. */
const LOGIN: StoredItem = {
  id: "login-phone",
  vaultId: "personal",
  deleted: false,
  item: createCredentialItem(
    {
      kind: "login",
      name: "Final Check Site",
      username: "final-check-user@example.org",
      password: "final-check-password",
      urls: ["https://final-check.example", "https://accounts.final-check.example/sign-in?return=/settings/security"],
      oneTimePassword: "otpauth://totp/Final:ana?secret=JBSWY3DPEHPK3PXP",
      note: "Recovery codes are in the safe.",
    },
    { now: new Date("2027-01-04T10:00:00.000Z") },
  ),
};

/** Every kind of item, read-only, as `ItemPanel` shows it: the fields' layout on every screen. */
export default function ItemPanelFixture() {
  const store = createTestStore();
  return (
    <>
      {[LOGIN, CARD, NOTE, IDENTITY].map((item) => (
        <section key={item.id} aria-label={item.item.name}>
          <ItemPanel locale="en" store={store} item={item} vaults={VAULTS} back={{ href: "/items" }} />
        </section>
      ))}
    </>
  );
}
