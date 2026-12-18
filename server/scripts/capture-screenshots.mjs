import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { once } from "node:events";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const output = join(process.cwd(), "docs/screenshots");
mkdirSync(output, { recursive: true });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless", "--disable-background-networking", "--no-first-run",
  "--user-data-dir=" + mkdtempSync("/private/tmp/haulbook-shots-"), "--remote-debugging-pipe",
], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
let id = 0;
let sessionId;
let buffer = "";
const pending = new Map();
chrome.stdio[4].setEncoding("utf8").on("data", chunk => {
  buffer += chunk;
  while (buffer.includes("\0")) {
    const end = buffer.indexOf("\0");
    const response = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    pending.get(response.id)?.(response);
    pending.delete(response.id);
  }
});
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    pending.set(++id, response => response.error ? reject(Error(method)) : resolve(response.result));
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true });
  return result.result?.value;
}
async function waitFor(selector) {
  for (let count = 0; count < 80; count += 1) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return;
    await wait(100);
  }
  throw Error(`Timed out waiting for ${selector}`);
}
async function save(name, width) {
  await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
  await send("Page.captureScreenshot", { format: "png" }).then(result => writeFile(join(output, name), Buffer.from(result.data, "base64")));
}
try {
  const { targetId } = await send("Target.createTarget", { url: "http://localhost:5173/#/login" });
  sessionId = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  await waitFor("#email");
  await evaluate("document.querySelector('#email').value='demo.driver@example.org'; document.querySelector('#password').value='HaulBook-Demo-2026!'; document.querySelector('form').requestSubmit()");
  await waitFor(".metrics");
  await save("dashboard-desktop.png", 1280);
  await evaluate("location.hash='#/trips'"); await wait(300); await waitFor("h1"); await save("trips-desktop.png", 1280);
  await evaluate("document.querySelector('article a')?.click()"); await wait(300); await waitFor("h1"); await save("trip-details-desktop.png", 1280);
  await evaluate("location.hash='#/pricing'"); await wait(300); await waitFor("h1"); await save("pricing-desktop.png", 1280);
  await evaluate("location.hash='#/customers'"); await wait(300); await waitFor("h1"); await save("customers-desktop.png", 1280);
  await evaluate("location.hash='#/expenses'"); await wait(300); await waitFor("h1"); await save("expenses-desktop.png", 1280);
  await evaluate("location.hash='#/reports'"); await wait(300); await waitFor(".metrics"); await save("reports-desktop.png", 1280);
  await evaluate("location.hash='#/payments'"); await wait(300); await waitFor("h1"); await save("payments-mobile.png", 390);
  await evaluate("location.hash='#/dashboard'"); await wait(300); await waitFor(".metrics"); await save("dashboard-mobile.png", 390);
  console.log("Screenshots written to docs/screenshots");
} finally {
  chrome.kill();
}
