import assert from "node:assert/strict";
import { test } from "node:test";
import { slugify } from "./slug.ts";

test("slugs are safe in a web address, whatever the name", () => {
  assert.equal(slugify("Poets & Pens"), "poets-and-pens");
  assert.equal(slugify("Beyoncé’s Hive!"), "beyonces-hive");
  assert.equal(slugify("✊🏾"), "clique");
  assert.match(slugify("a".repeat(47) + " b c"), /^[a-z0-9]+(-[a-z0-9]+)*$/);
});
