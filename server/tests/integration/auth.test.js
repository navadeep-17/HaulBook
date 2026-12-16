import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture, origin } from "../fixtures/application.js";
import { tokenHash } from "../../src/utils/password.js";

const account = { name: "Test Driver", email: " Driver@example.org ", password: randomUUID() };
const login = { email: "driver@example.org", password: account.password };

async function setup(t, options) {
  const { db, request } = await fixture(t, options);
  const post = (path, body, headers = {}) => request("auth/" + path, {
    method: "POST", body: JSON.stringify(body),
    headers: { origin, "Content-Type": "application/json", ...headers },
  });
  const me = cookie => request("auth/me", { headers: { cookie } });
  async function signIn(cookie = "", values = login) {
    const res = await post("login", values, { cookie });
    assert.equal(res.status, 200);
    const header = res.headers.get("set-cookie");
    assert.ok(/HttpOnly/.test(header) && /SameSite=Lax/.test(header) && /Path=\//.test(header));
    assert.ok(header.includes("Max-Age=604800"));
    assert.equal(header.includes("Secure"), !!options?.isProduction);
    return { cookie: header.split(";")[0], ...(await res.json()).data };
  }
  return { db, post, me, signIn, request };
}

test("registration normalizes email, protects secrets and rejects duplicates", async t => {
  const { db, post } = await setup(t);
  const response = await post("register", account);
  assert.equal(response.status, 201);
  assert.equal(response.headers.has("set-cookie"), false);
  const { data } = await response.json();
  assert.deepEqual(Object.keys(data).sort(), ["email", "id", "name"]);
  assert.equal(data.email, login.email);
  const duplicate = await post("register", { ...account, email: login.email });
  assert.equal(duplicate.status, 409);
  assert.equal((await duplicate.json()).error.code, "EMAIL_EXISTS");
  await post("register", { ...account, email: "second@example.org" });
  const [a, b] = await db.collection("users").find().toArray();
  assert.ok(a.passwordSalt.length >= 32 && a.passwordSalt !== b.passwordSalt);
  assert.ok(!a.password && a.passwordHash !== b.passwordHash);
});

test("production cookie, hashed session, restoration, rotation and logout", async t => {
  const { db, post, me, signIn } = await setup(t, { isProduction: true, appOrigin: origin });
  await post("register", account);
  const first = await signIn();
  const session = await db.collection("sessions").findOne();
  assert.ok(session.tokenHash === tokenHash(first.cookie.split("=")[1]) && !session.token);
  const current = await signIn(first.cookie);
  assert.equal((await me(first.cookie)).status, 401);
  const restored = await me(current.cookie);
  assert.equal(restored.status, 200);
  assert.equal(restored.headers.get("cache-control"), "no-store");
  const { data } = await restored.json();
  assert.ok(data.csrfToken === current.csrfToken && data.user.id === current.user.id);
  const out = await post("logout", {}, { cookie: current.cookie, "X-CSRF-Token": current.csrfToken });
  assert.equal(out.status, 204);
  assert.ok(out.headers.get("set-cookie").includes("Expires=Thu, 01 Jan 1970"));
  assert.equal((await me(current.cookie)).status, 401);
  assert.equal(await db.collection("sessions").countDocuments(), 0);
});

test("expired sessions denied before TTL cleanup", async t => {
  const { db, post, me, signIn } = await setup(t);
  await post("register", account);
  const { cookie } = await signIn();
  await db.collection("sessions").updateOne({}, { $set: { expiresAt: new Date(0) } });
  const res = await me(cookie);
  assert.equal(res.status, 401);
  assert.equal((await res.json()).error.code, "SESSION_EXPIRED");
});

test("missing sessions, incorrect credentials and unknown email return 401", async t => {
  const { post, me } = await setup(t);
  assert.equal((await me("")).status, 401);
  assert.equal((await post("logout", {})).status, 401);
  await post("register", account);
  const wrong = await post("login", { ...login, password: randomUUID() });
  const unknown = await post("login", { ...login, email: "unknown@example.org" });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(await wrong.json(), await unknown.json());
});

test("reject foreign or absent Origin, missing, wrong or cross-session CSRF", async t => {
  const { request, post, me, signIn } = await setup(t);
  for (const path of ["register", "login", "logout"]) {
    assert.equal((await request("auth/" + path, { method: "POST" })).status, 403);
    assert.equal((await post(path, {}, { origin: origin + ".invalid" })).status, 403);
  }
  await post("register", account);
  const { cookie } = await signIn();
  const other = await signIn();
  for (const headers of [{}, { "X-CSRF-Token": "bad" }, { "X-CSRF-Token": other.csrfToken }]) {
    const response = await post("logout", {}, { cookie, ...headers });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "CSRF_INVALID");
  }
  assert.equal((await me(cookie)).status, 200);
});

test("invalid payloads and IP limit before scrypt", async t => {
  const { post } = await setup(t);
  const invalid = [{ userId: "abc" }, { password: "short" }, { email: { $gt: "" } }, { name: " " }];
  for (let i = 0; i < 50; i++) {
    assert.equal((await post("register", { ...account, ...invalid[i % 4] })).status, 400);
  }
  assert.equal((await post("login", login)).status, 429);
});

test("normalized email limit shared across authentication attempts", async t => {
  const { post } = await setup(t);
  for (let i = 0; i < 10; i++) assert.equal((await post("login", login)).status, 401);
  assert.equal((await post("register", account)).status, 429);
});

test("two owners receive only their own identity and independent sessions", async t => {
  const { post, me, signIn } = await setup(t);
  const second = { ...login, email: "another@example.org", password: randomUUID() };
  await post("register", account);
  await post("register", { ...second, name: "Another Driver" });
  const a = await signIn();
  const b = await signIn("", second);
  assert.notEqual(a.user.id, b.user.id);
  for (const session of [a, b]) {
    const { data } = await (await me(session.cookie)).json();
    assert.deepEqual(data.user, session.user);
  }
  assert.equal((await post("logout", {}, { cookie: a.cookie, "X-CSRF-Token": a.csrfToken })).status, 204);
  assert.equal((await me(b.cookie)).status, 200);
});
