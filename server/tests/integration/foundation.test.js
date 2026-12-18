import test from "node:test";
import assert from "node:assert/strict";
import { initializeIndexes } from "../../src/config/indexes.js";
import { fixture } from "../fixtures/application.js";

test("all 14 indexes are idempotent with correct keys, uniqueness and TTL", async t => {
  const { db } = await fixture(t);
  await initializeIndexes(db);
  const expected = {
    users: ["email_1"],
    sessions: ["tokenHash_1", "expiresAt_1"],
    vehicles: ["userId_1"],
    customers: ["userId_1_phoneNormalized_1", "userId_1_name_1"],
    trips: ["userId_1_routeKey_1_loadCategory_1_status_1_completedAt_-1__id_1", "userId_1_scheduledAt_-1", "userId_1_status_1_scheduledAt_1",
      "userId_1_customerId_1_scheduledAt_-1", "userId_1_status_1_completedAt_1", "userId_1_payments.paidAt_1"],
    expenses: ["userId_1_expenseAt_1", "userId_1_tripId_1"],
  };
  for (const [collection, names] of Object.entries(expected)) {
    const indexes = (await db.collection(collection).indexes()).filter(i => i.name !== "_id_");
    assert.deepEqual(indexes.map(i => i.name).sort(), names.sort());
    for (const index of indexes) {
      assert.equal(!!index.unique, ["email_1","tokenHash_1","userId_1","userId_1_phoneNormalized_1"].includes(index.name));
      assert.equal(index.expireAfterSeconds, index.name === "expiresAt_1" ? 0 : undefined);
    }
  }
});
test("health, request tracing, API errors and disconnected database", async t => {
  const { request, db } = await fixture(t);
  const ready = await request("health");
  assert.equal(ready.status, 200);
  assert.ok(ready.headers.get("x-request-id"));
  assert.deepEqual(await ready.json(), { data: { status: "ready" } });
  assert.equal((await request("missing")).status, 404);
  for (const [body, status] of [["{", 400], [JSON.stringify({ x: "x".repeat(65536) }), 413]]) {
    const response = await request("missing", { method: "POST", body, headers: { "Content-Type": "application/json" } });
    assert.equal(response.status, status);
    assert.ok((await response.json()).error.code);
  }
  t.mock.method(db, "command", async () => { throw Error("private failure"); });
  const failed = await request("health");
  assert.equal(failed.status, 503);
  assert.equal((await failed.json()).error.code, "DATABASE_UNAVAILABLE");
});
