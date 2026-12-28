import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { build } from "esbuild";

async function pageFor(t) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.setContent('<div id="root"></div><button data-snow>Test</button>');
  await page.addScriptTag({
    content: (
      await build({
        stdin: {
          contents: `
      import { createElement, StrictMode, act } from "react";
      import { createRoot } from "react-dom/client";
      import { Snowfall } from "@mr_feeg/snowfall/react";
      import { createSnowfall } from "@mr_feeg/snowfall";
      window.IS_REACT_ACT_ENVIRONMENT = true;
      const root = createRoot(document.querySelector("#root"));
      window.render = async props => {
        await act(() => root.render(createElement(StrictMode,null,createElement(Snowfall,props))));
      };
      window.unmount = async () => {await act(() => root.unmount())};
      window.createSnowfall = createSnowfall;
    `,
          resolveDir: process.cwd(),
        },
        bundle: true,
        write: false,
        define: { "process.env.NODE_ENV": '"development"' },
      })
    ).outputFiles[0].text,
  });
  return page;
}

test("optional and non-finite settings use defaults, speed scales buildup", async (t) => {
  const p = await pageFor(t);
  const result = await p.evaluate(() => {
    const button = document.querySelector("button");
    const snow = createSnowfall({
      enabled: undefined,
      speed: undefined,
      wind: NaN,
      density: Infinity,
      accumulation: undefined,
    });
    snow.start();
    const count = document.querySelectorAll("[data-snowfall] span").length;
    const durations = [undefined, 0.09, 0.1, 1, 5, 5.1, NaN, Infinity].map(
      (speed) => {
        snow.update({ speed });
        return getComputedStyle(button, "::after").animationDuration;
      },
    );
    snow.stop();
    return { count, durations };
  });
  assert.deepEqual(result, {
    count: 48,
    durations: ["10s", "100s", "100s", "10s", "2s", "2s", "10s", "10s"],
  });
});

test("React Strict Mode preserves animations, resets removed props and cleans up", async (t) => {
  const p = await pageFor(t);
  const result = await p.evaluate(async () => {
    const button = document.querySelector("button");
    await render({ density: 8, color: "red", speed: 1 });
    const flake = document.querySelector("[data-snowfall] span");
    const cap = document
      .getAnimations()
      .find((a) => a.animationName === "snowfall-settle");
    cap.pause();
    cap.currentTime = 5000;
    const before = cap.effect.getComputedTiming().progress;
    await render({ density: 8, color: "blue", speed: 2, shakeOnHover: false });
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const data = {
      layers: document.querySelectorAll("[data-snowfall]").length,
      same: flake.isConnected,
      rate: flake.getAnimations()[0]?.playbackRate,
      color: getComputedStyle(flake).color,
      ice: button.style.getPropertyValue("--sf-ice"),
      progress:
        before > 0 &&
        Math.abs(cap.effect.getComputedTiming().progress - before) < 0.001,
    };
    await render({});
    data.defaults = document.querySelectorAll("[data-snowfall] span").length;
    await unmount();
    data.left = document.querySelectorAll(
      "[data-snowfall],[data-sf-cap],[data-sf-relative]",
    ).length;
    data.speed = button.style.getPropertyValue("--sf-speed");
    return data;
  });
  assert.deepEqual(result, {
    layers: 1,
    same: true,
    rate: 2,
    color: "rgb(0, 0, 255)",
    ice: "blue",
    progress: true,
    defaults: 48,
    left: 0,
    speed: "",
  });
});

test("inserting a subtree measures only new caps and handles removals", async (t) => {
  const p = await pageFor(t);
  const result = await p.evaluate(async () => {
    const wait = () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    document.body.insertAdjacentHTML(
      "beforeend",
      "<button data-snow></button>".repeat(99),
    );
    const snow = createSnowfall();
    snow.start();
    const original = Element.prototype.getBoundingClientRect;
    let reads = 0;
    Element.prototype.getBoundingClientRect = function () {
      if (this.hasAttribute("data-snow")) reads++;
      return original.call(this);
    };
    const group = document.createElement("section");
    group.innerHTML = "<button data-snow></button>";
    document.body.append(group);
    await wait();
    const added = document.querySelectorAll("[data-sf-cap]").length;
    const insertReads = reads;
    group.firstChild.removeAttribute("data-snow");
    await wait();
    const removed = !group.firstChild.hasAttribute("data-sf-cap");
    group.firstChild.setAttribute("data-snow", "");
    await wait();
    const restored = group.firstChild.hasAttribute("data-sf-cap");
    group.remove();
    await wait();
    const detached = !group.firstChild.hasAttribute("data-sf-cap");
    snow.stop();
    return { added, insertReads, removed, restored, detached };
  });
  assert.deepEqual(result, {
    added: 101,
    insertReads: 1,
    removed: true,
    restored: true,
    detached: true,
  });
});
