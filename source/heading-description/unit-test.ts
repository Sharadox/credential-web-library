import { expect, test } from "vitest";
import { checkHeadingDescriptions } from "@sharadox/interface-web-library/heading-description-check";

test("every titled card and section of the credential pieces says what it is (the owner's rule)", () => {
  expect(checkHeadingDescriptions("source", { components: ["Card", "Section"] })).toEqual([]);
});
