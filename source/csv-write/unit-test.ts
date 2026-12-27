import { expect, test } from "vitest";
import { parseCsv } from "@sharadox/credential-web-library/csv-parse";
import { writeCsv } from "@sharadox/credential-web-library/csv-write";

test("writes records with CRLF, quoting only what needs it", () => {
  expect(
    writeCsv([
      ["name", "note"],
      ["Bank", 'say "hi", then\nleave'],
      [" padded", ""],
    ]),
  ).toBe('name,note\r\nBank,"say ""hi"", then\nleave"\r\n" padded",\r\n');
});

test("writes LF when asked, and nothing for no records", () => {
  expect(writeCsv([["a", "b"]], { lineEnd: "\n" })).toBe("a,b\n");
  expect(writeCsv([])).toBe("");
});

test("round-trips through parseCsv", () => {
  const rows = [
    ["a,b", '"', "\r\n", "plain"],
    ["", "é", "x y", "z"],
  ];
  expect(parseCsv(writeCsv(rows))).toEqual(rows);
});
