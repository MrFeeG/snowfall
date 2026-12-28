import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Snowfall } from "@mr_feeg/snowfall/react";
import { createSnowfall } from "@mr_feeg/snowfall";

test("SSR imports are safe", () => {
  assert.equal(renderToString(createElement(Snowfall)), "");
  const s = createSnowfall();
  s.start();
  s.stop();
});

test("demo controls, caps and lifecycle", async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const image = Promise.withResolvers();
    await p.route("http://localhost/**", async (route) => {
      if (route.request().url().endsWith("/slow.png")) {
        image.resolve(route);
        return;
      }
      const file = route.request().url().endsWith(".js")
        ? "dist/index.js"
        : "index.html";
      await route.fulfill({
        body: (await readFile("docs/" + file, "utf8")).replace(
          "<body>",
          '<body><img hidden src="/slow.png">',
        ),
        contentType: file.endsWith("js") ? "text/javascript" : "text/html",
      });
    });
    await p.goto("http://localhost/", { waitUntil: "domcontentloaded" });
    const count = async (n) =>
      p.waitForFunction(
        (n) => document.querySelectorAll("[data-snowfall] span").length === n,
        n,
      );
    await count(64);
    const layer = await p.locator("[data-snowfall]").elementHandle();
    assert.equal(await p.evaluate(() => document.readyState), "interactive");
    assert.ok(await layer.evaluate((el) =>
      el.getAnimations({ subtree: true }).some((a) => a.effect.getTiming().delay < 0),
    ));
    await (await image.promise).abort();
    await p.waitForLoadState("load");
    assert.ok(await layer.evaluate((el) => el.isConnected));
    await p.click("#toggle");
    await count(0);
    await p.click("#toggle");
    await count(64);
    await p.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.animationName === "snowfall-settle")
        .forEach((a) => a.finish()),
    );
    await p.hover("#copy");
    await p.waitForSelector("[data-snowfall] i");
    await p.waitForSelector("[data-snowfall] i", { state: "detached" });
    await p.setViewportSize({ width: 390, height: 844 });
    await count(32);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await p.uncheck("#accumulation");
    await p.waitForSelector("[data-sf-cap]", { state: "detached" });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await count(0);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await count(32);
    await p.click("#toggle");
    await count(0);
    await p.evaluate(async () => {
      const { createSnowfall } = await import("/dist/index.js");
      const month = new Date().getMonth() + 1;
      window.testSnow = createSnowfall({
        density: 20,
        seasonal: [(month % 12) + 1],
      });
      window.testSnow.start();
    });
    assert.equal(await p.locator("[data-snowfall]").count(), 0);
    await p.evaluate(() =>
      window.testSnow.update({ seasonal: [new Date().getMonth() + 1] }),
    );
    await count(10);
    await p.evaluate(() => window.testSnow.update({ density: 0 }));
    assert.equal(await p.locator("[data-snowfall], [data-sf-cap]").count(), 0);
    await p.evaluate(() => window.testSnow.update({ density: 201 }));
    await count(100);
    await p.evaluate(() => window.testSnow.stop());
    await count(0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
