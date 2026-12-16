import test from "node:test";
import assert from "node:assert/strict";
import { readSettings } from "../../src/config/settings.js";
import { normalizeEmail } from "../../src/utils/normalize.js";
import { monthWindow } from "../../src/utils/dates.js";
import { toPaise } from "../../src/utils/money.js";
import { guard } from "../fixtures/application.js";

test("strict configuration and HTTPS production", () => {
  const valid = { NODE_ENV: "production", PORT: "4000", APP_ORIGIN: "https://example.org",
    MONGODB_URI: "mongodb://127.0.0.1:27017", MONGODB_DB: "haulbook" };
  assert.equal(readSettings(valid).port, 4000);
  for (const key in valid) assert.throws(() => readSettings({ ...valid, [key]: undefined }));
  for (const value of ["http://example.org", "https://example.org/path", "https://x@y.org"]) {
    assert.throws(() => readSettings({ ...valid, APP_ORIGIN: value }));
  }
});
test("test cleanup rejects shared databases", () => {
  for (const name of ["haulbook_dev", "haulbook_test", "admin", "prod"]) assert.throws(() => guard(name));
});
test("exact paise and input cap", () => {
  assert.equal(toPaise("1.15"), 115);
  assert.equal(toPaise("0.1"), 10);
  for (const value of ["-1", "1e4", "1.123", "1000000.01", null]) assert.throws(() => toPaise(value));
});
test("IST month rolls into new year", () => {
  const { start, end } = monthWindow("2026-12");
  assert.equal(start.toISOString(), "2026-11-30T18:30:00.000Z");
  assert.equal(end.toISOString(), "2026-12-31T18:30:00.000Z");
  assert.throws(() => monthWindow("2026-13"));
});
test("normalize and validate email", () => {
  assert.equal(normalizeEmail({ email: " User@Example.org " }), "user@example.org");
  for (const email of ["x@", "x..y@example.org", { $ne: null }]) assert.throws(() => normalizeEmail({ email }));
});
