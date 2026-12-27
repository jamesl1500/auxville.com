import assert from "node:assert/strict";
import { test } from "node:test";
import { localPath } from "./paths.ts";
import { DEFAULT_THEME, PRESETS, parseTheme, readabilityWarnings, themeStyle } from "./theme.ts";

test("every preset survives parsing and is readable", () => {
  for (const { name, theme } of Object.values(PRESETS)) {
    assert.deepEqual(parseTheme(theme), theme, name);
    assert.deepEqual(readabilityWarnings(theme), [], name);
  }
});

test("CSS injection falls back to the default theme", () => {
  const theme = parseTheme({
    page: "red;background:url(//evil)",
    font: "constructor",
    pattern: "toString",
    image: '../x"); }',
  });
  assert.deepEqual(theme, DEFAULT_THEME);
  assert.ok(!JSON.stringify(themeStyle(theme)).includes("evil"));
});

test("missing or malformed themes become the default", () => {
  for (const value of [null, undefined, {}, [], "x", 3]) {
    assert.deepEqual(parseTheme(value), DEFAULT_THEME);
  }
});

test("next paths stay on this site", () => {
  assert.equal(localPath("/crib/ava?x=1"), "/crib/ava?x=1");
  for (const value of ["//evil.com", "/\\evil.com", "https://evil.com", "", null]) {
    assert.equal(localPath(value), "/home");
  }
});
