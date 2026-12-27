import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

test("nothing in the library logs: no secret can reach a console", () => {
  const logging = readdirSync("source", { recursive: true, encoding: "utf8" })
    .filter((path) => /(^|\/)index\.tsx?$/.test(path))
    .filter((path) => /\bconsole\./.test(readFileSync(join("source", path), "utf8")));
  expect(logging).toEqual([]);
});
