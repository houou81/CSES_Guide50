import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const outputRoot = new URL("../out/", import.meta.url);

test("exports a GitHub Pages-ready site under the repository base path", async () => {
  const html = await readFile(new URL("index.html", outputRoot), "utf8");

  assert.match(html, /<title>CSES 算法课刷题路线<\/title>/);
  assert.equal((html.match(/class="problem-card /g) ?? []).length, 50);
  assert.match(html, /href="\/CSES_Guide50\/_next\//);
  assert.match(html, /src="\/CSES_Guide50\/_next\//);
  assert.doesNotMatch(html, /(?:href|src)="\/_next\//);
  assert.match(
    html,
    /https:\/\/houou81\.github\.io\/CSES_Guide50\/og\.png/,
  );

  await Promise.all([
    access(new URL("404.html", outputRoot)),
    access(new URL("favicon.svg", outputRoot)),
    access(new URL("og.png", outputRoot)),
  ]);
});
