# ❄ Snowfall for JavaScript, React and Next.js

Add animated snowfall to your website with `@mr_feeg/snowfall`. Snow collects on buttons, cards and other HTML elements marked with `data-snow`. Hover over them to shake it off.

Customize the wind, speed and snowflake density, or schedule the effect for specific months. The TypeScript core has zero runtime dependencies and respects reduced motion preferences. React is an optional peer.

**[Try the live playground](https://mrfeeg.github.io/snowfall/)** · [npm package](https://www.npmjs.com/package/@mr_feeg/snowfall)

## Install

Install the public package from npm.

```sh
npm install @mr_feeg/snowfall
```

## React and Next.js

```tsx
import { Snowfall } from '@mr_feeg/snowfall/react';

export default function Home() {
  return (
    <main>
      <Snowfall enabled density={48} accumulation shakeOnHover wind={0.5} />
      <button data-snow>Play now</button>
    </main>
  );
}
```

The wrapper includes the Next.js client directive. Mount one instance in your layout. Pass an existing site setting to `enabled` to control it from your admin panel.

## Vanilla JavaScript

```js
import { createSnowfall } from '@mr_feeg/snowfall';

const snow = createSnowfall({ density: 48, accumulation: true, shakeOnHover: true });
snow.start();
// Later, change the weather or remove the effect.
snow.update({ speed: 1.4, wind: -0.5 });
// snow.stop();
```

Use a bundler or serve `docs/dist/index.js` directly and import it by URL. Add `data-snow` to buttons, cards or other elements that should collect snow. Use a wrapper if a component clips overflow, already uses `::after`, or cannot host pseudo-elements.

## Options

| Option | Default | Behavior |
| --- | --- | --- |
| enabled | true | Turn the effect on or off |
| density | 48 | 0–200 flakes, halved on screens up to 640px wide |
| speed | 1 | 0.1–5 times normal fall and buildup speed |
| wind | 0.5 | −3 to 3, negative blows left |
| color | #ffffff | CSS color for flakes and snow highlights |
| accumulation | true | Build snow caps on marked elements |
| shakeOnHover | true | Shake caps and release up to 24 particles across the page |
| seasonal | false | true selects December–February. Use [6,7,8] for June–August. Months follow the visitor’s local clock. |

Snow starts as soon as the HTML is parsed, even while images are loading. Flakes start at different heights. The overlay respects reduced motion and lets clicks pass through.

Change `color`, `speed` or `shakeOnHover` without restarting the snow. Other settings can restart buildup. Omit a setting in `update()` to keep its value, or pass `undefined` to restore its default. Non-finite numbers also use the defaults.

Call `stop()` before removing a vanilla app. The React wrapper cleans up on unmount and restores defaults for removed props.

## Development

Use Node 22 or newer. Run `npm ci`, `npx playwright install chromium` and `npm test`. Serve the docs folder with a static server to preview the demo. Commit the generated files in docs/dist after running `npm run build`. GitHub Pages serves docs from main.

## Releasing

Publish a GitHub release from a commit with an up-to-date `docs/dist`. Use a new version tag such as `v1.0.2`. The workflow runs the tests and sets the npm version from the tag in the runner only. It authenticates through npm trusted publishing.

Stable releases use `latest`. GitHub prereleases and tags like `v1.1.0-beta.1` use `next`. Drafts and tag pushes alone do not publish.

MIT licensed.
