import { expect, test } from "vitest";
import { parseCsv, parseCsvTable } from "@sharadox/credential-web-library/csv-parse";

test("splits records and fields, CRLF or LF, with or without a final line end", () => {
  expect(parseCsv("a,b,c\r\n1,2,3\r\n")).toEqual([
    ["a", "b", "c"],
    ["1", "2", "3"],
  ]);
  expect(parseCsv("a,b\n1,2")).toEqual([
    ["a", "b"],
    ["1", "2"],
  ]);
  expect(parseCsv("a\rb")).toEqual([["a"], ["b"]]);
  expect(parseCsv("")).toEqual([]);
});

test("reads quoted fields: commas, escaped quotes, line ends inside, empty ones", () => {
  expect(parseCsv('"a,b","say ""hi""","line\r\nnext",""\n')).toEqual([["a,b", 'say "hi"', "line\r\nnext", ""]]);
  expect(parseCsv(',,\n"",x')).toEqual([
    ["", "", ""],
    ["", "x"],
  ]);
});

test("drops a byte order mark and blank lines, keeps a quote inside an unquoted field", () => {
  expect(parseCsv('\uFEFFname,url\n\nab"c,d\n\n')).toEqual([
    ["name", "url"],
    ['ab"c', "d"],
  ]);
});

test("throws for an unterminated quote", () => {
  expect(() => parseCsv('a,"b\nc')).toThrow("unterminated quote");
  expect(() => parseCsv('"a"b')).toThrow("unexpected character after a quote");
});

test("reads a table by its header, filling missing cells and dropping extra ones", () => {
  expect(parseCsvTable(" name ,URL\nBank,https://bank.example,extra\nMail\n")).toEqual({
    header: ["name", "url"],
    records: [
      { name: "Bank", url: "https://bank.example" },
      { name: "Mail", url: "" },
    ],
  });
  expect(parseCsvTable("")).toEqual({ header: [], records: [] });
});
