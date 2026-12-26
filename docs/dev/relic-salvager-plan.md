# Relic advice: how it works

Last updated 2026-12-26. The app advises on relics in the background and shows the results on two pages: **Teams** (who is played, and better relics for them) and **Salvager** (what to level, salvage and farm).

A wrong "keep" costs an inventory slot. A wrong "salvage" is permanent. Close calls go to the player.

## Where things are

| Part                                 | Code                                                     |
| ------------------------------------ | -------------------------------------------------------- |
| Everything in one call, in a worker  | `salvage/advisor.ts`, `worker/advisorWorker.ts`          |
| Collecting the input from the stores | `salvage/prepareAdvisor.ts`, `salvage/buildScenarios.ts` |
| When to run, and the notification    | `stores/advisor/AdvisorWatcher.tsx`                      |
| Results for the pages                | `stores/advisor/advisorStore.ts`                         |
| Simulated drops and rolls            | `salvage/dropSimulation.ts`, `salvage/dropQuantiles.ts`  |
| Value of a relic and of a set bonus  | `salvage/gearValue.ts`                                   |
| All outcomes of the remaining rolls  | `salvage/rollOutlook.ts`                                 |
| Pages                                | `tabs/tabRoster/`, `tabs/tabSalvager/`                   |

The steps build on each other, in this order: what to wear now, what to level next, what to keep, what to farm. So a good relic that sits unused in the inventory is suggested first and never farmed for again.

The settings are saved in the session under `relicSalvager`, for the player's characters and teams too.

## Characters

| Group           | Who                                                       | What for                                                           |
| --------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| I play them     | Picked by the player. Until then, everyone wearing relics | Better relics, leveling, farming, keeping                          |
| Want to get     | Picked by the player, not owned yet                       | The same at half priority, unless turned off. Relics are set aside |
| Own, don't play | The rest of the owned characters                          | Only good drops are kept, by tier                                  |
| Don't have      | Everyone else, behind a toggle that is on by default      | The same                                                           |
| Ignored         | Picked by the player, and T5                              | Nothing                                                            |

- "Build first" doubles a character's weight and gives them first pick of relics.
- A character is on one team at most. Relics can only be worn once, so a second team would only blur which build to optimize for. Teams set the buffs for the damage model. Without one, the teammates from the optimizer count, then typical ones.
- The rest of the optimizer's settings for a character count too: main stats, sets, and minimum and maximum stats.

## Units

Everything is measured in units of the app's relic score. A maxed 5★ main stat is 64.8 and perfect substats are about 58. One unit is worth about 0.2% of a character's damage (measured with the damage model on 10 characters). A 4-piece bonus counts as 64 units, a 2-piece as 22, an ornament bonus as 54.

## How good is good

Fixed percentages of a perfect relic don't work. Simulated drops (111 characters, 4,000 for each of their main stats) showed that only 1% of finished drops reach 65% of a perfect relic for the median character, 0.2% reach 75%, and none reach 85%.

So the bar is a share of drops with the same main stat for that character: 0.1 means among the best 10%.

| For                | Best share of drops |
| ------------------ | ------------------- |
| Want to get        | 20%                 |
| T0, T0.5           | 10%                 |
| T1, T1.5           | 5%                  |
| T2 to T4           | 2%                  |
| Only a 2-piece set | Half of the above   |

"Keep more" doubles the shares, "salvage more" halves them. The player can change them under Advanced.

For characters in use the bar is what they wear, or what the app suggests they wear. It rises with their gear.

## Potential

An average hides what matters for a +0 relic, so every outcome of the remaining rolls is worked out: each roll hits one of the four substats with equal chance, at low, mid or high value. A hidden fourth substat uses the game's drop weights. The result is a chance to beat the bar.

The chance a relic needs grows with its level, because the later levels cost far more EXP: 20% at +0 and +3, 30% at +6, 45% at +9, 65% at +12.

## Verdicts

- **Level next:** the best use of relic EXP for characters in use and planned ones, one relic per slot. Empty slots come first, then relics that can beat what is worn. Without a possible failure on the way it still stops at +9 and +12, because the last levels cost the most EXP. Otherwise it has checks on the way ("go on only if at least 1 of 2 upgrades went into CRIT Rate, CRIT DMG").
- **Quick tests:** promising drops that aren't the best use of relic EXP, mostly for characters nobody plays, to +3 or +6 only. After that they are kept or salvaged, but never leveled further.
- **Keep:** suggested or set aside for someone, good enough, promising, or needed for a best build.
- **Your call:** close to what is worn, or from a set newer than the lists in this app.
- **Salvage:** everything else.

Limits, so that the inventory doesn't fill up:

- 5 relics with the same set, slot and main stat per character. For characters in use, 4 per slot.
- 100 tested relics for all characters nobody plays, the best ones.

Safety nets: relics kept by hand or in saved builds, locked relics (toggle, off by default because nearly everything is locked in game), exceptional rolls (best 0.5% of drops), the last relic with a rare main stat, and relics without which a best build would be more than 2% worse.

## Better relics

For each character in use, the best loadout from relics at +9 or higher that nobody else in use wears. It has to be at least 3% better. Speed breakpoints are kept, and swaps that add less than 0.5% are left out. Damage dealers are judged by the damage model and the relic score, supports mostly by the relic score.

It runs shortly after relics, characters or settings change, never while the optimizer runs. New suggestions show a notification, and the Teams page always shows their number in the navigation.

## Farming

A week is played out 120 times, day by day, with 240 Trailblaze Power a day. Each day goes to the domain that improves the characters most, and switching has to be at least 25% better. Upgrades found on one day raise the bar for the next. Relics from the leveling plan that will very likely work out count as worn. Main stats that rarely drop are suggested for crafting instead.

## Checked with simulations

Following all advice for 20 simulated weeks of farming with a mid-game inventory (about 88 drops a week) left about 200 loose relics with "balanced", where the numbers level off, and about 325 with "keep more". With the earlier limits of 3 and 30, "balanced" stayed near 120. Without a limit on tested relics the pile keeps growing. A smaller version of this is a test.

## Sources

- Tiers and sets are read by hand from Prydwen: `characterTiers.ts` and the file of set recommendations, each with a date. A test fails if a character has no tier. Characters newer than the list count as T0.
- Do not fetch Prydwen from the app. The site returned HTTP 403 to an automated request, its robots.txt disallows `/api/`, and its reuse terms are unconfirmed.
