# Star Rail Optimizer

Find the best relics for your Honkai: Star Rail characters, and decide which ones to salvage. Everything runs in the browser and is stored there.

**[Open the app](https://squink-dev.github.io/star-rail-optimizer/)**

- **Optimizer**: searches your relics for the best build for a character and team, on the GPU when available. It can start from the recommended stats and Prydwen's recommended sets.
- **Characters**: your roster, with builds, scores and a DPS benchmark for each character.
- **Relics**: every relic you own, with filters and a score per character.
- **Salvager**: which relics to salvage, level or keep, when to stop leveling, and which domains to farm first.
- **Showcase, Benchmarks, Calculators, Warps**: look up a player, generate benchmark builds, and plan stats and warps.

## Getting your relics in

Scan your account with [Reliquary Archiver](https://github.com/IceDynamix/reliquary-archiver) and open the file on the Import page. The page lists the other options too.

## Running it

Needs Node 26 (see `.nvmrc`).

```
npm install
npm start
```

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `npm run typecheck` | Rebuilds the translation types and checks types |
| `npm run vitest`    | Unit tests                                      |
| `npm run lint`      | Lint                                            |
| `npm test`          | Browser tests                                   |
| `npm run build`     | Production build in `dist`                      |

The recommended sets live in `src/lib/sets/recommendations/prydwenBuilds.ts`. They were collected from Prydwen's character guides by hand, so they need updating when new characters or guides come out.

## Credits

This is a modified version of [Fribbels' Star Rail Optimizer](https://github.com/fribbels/hsr-optimizer), used under the MIT license (see `LICENSE.md`). The optimizer, the scoring and the damage calculations are theirs and their contributors' work.

Upstream credits: Floods (i18n, features and maintenance), IceDynamix (Reliquary Archiver and Estimated TBP), Emma (Reliquary Archiver and live import), Dim (data files), Jingna Zhang (UI design and direction), Kel-Z (relic scanner), Enka.Network (showcase API).

Recommended sets come from [Prydwen](https://www.prydwen.gg/star-rail/). Honkai: Star Rail and its artwork belong to HoYoverse. This project isn't affiliated with any of them.
