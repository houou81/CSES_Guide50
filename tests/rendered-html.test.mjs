import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the CSES course roadmap", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="zh-CN">/i);
  assert.match(html, /<title>CSES 算法课刷题路线<\/title>/i);
  assert.match(html, /50 道题，把算法范式练成判断力/);
  assert.match(html, /Movie Festival/);
  assert.match(html, /Dice Combinations/);
  assert.match(html, /Download Speed/);
  assert.match(html, /查看完整题解/);
  assert.match(html, /前往 CSES/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("ships local progress and a complete 50-problem dataset", async () => {
  const [page, data, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/problems.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.equal((data.match(/^    id:/gm) ?? []).length, 50);
  assert.match(page, /localStorage\.setItem/);
  assert.match(page, /type="checkbox"/);
  assert.match(page, /navigator\.clipboard\.writeText/);
  assert.match(layout, /og\.png/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});
