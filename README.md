# ❄ Snowfall

Interactive snow for vanilla JavaScript, React and Next.js. The TypeScript core has zero runtime dependencies. React is an optional peer.

**[Try the live playground](https://mrfeeg.github.io/snowfall/)** · [Download v1.0.0](https://github.com/MrFeeG/snowfall/releases/tag/v1.0.0)

## Install

Use the GitHub release archive. This version is distributed through GitHub.

```sh
npm install https://github.com/MrFeeG/snowfall/releases/download/v1.0.0/winiswin-snowfall-1.0.0.tgz
```

## React and Next.js

```tsx
import { Snowfall } from '@winiswin/snowfall/react';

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
import { createSnowfall } from '@winiswin/snowfall';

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

Snow starts after page load, respects reduced motion and ignores pointer input. Updating options restarts buildup. Call `stop()` before removing a vanilla app. The React wrapper cleans up on unmount.

## Development

Use Node 22 or newer. Run `npm ci`, `npx playwright install chromium` and `npm test`. Serve the docs folder with a static server to preview the demo. Commit the generated files in docs/dist after running `npm run build`. GitHub Pages serves docs from main.

MIT licensed.
