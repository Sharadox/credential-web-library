import { ItemForm } from "@sharadox/credential-web-library/item-form";
import { createTestStore, LOGIN } from "@sharadox/credential-web-library/test-fixture/credential-data";

/** A login being edited, as `ItemForm` shows it: the password with Show, Generate and Check for Leaks. */
export default function ItemFormFixture() {
  return <ItemForm locale="en" store={createTestStore()} vaultId="personal" item={LOGIN} onCancel={() => undefined} />;
}
