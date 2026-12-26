# Relic salvager: feature plan

2026-12-23. Phase 1 is built (`src/lib/relics/salvage/`, `src/lib/tabs/tabSalvager/`). Numbers marked "start value" were checked against one real import with 35 loose relics, so expect to tune them further.

## Goal

After an import, tell the player:

- which relics are safe to salvage, and why
- which unfinished relics are worth leveling, and where to stop
- which domain to farm next for their teams

A wrong "keep" costs an inventory slot. A wrong "salvage" is permanent. Every tie goes to keep.

## What the app already has

| Need                                  | Existing code                                                            | Gap                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Score every relic for every character | `scoreRelicsBatch.ts`, run in `scoreRelicsWorker`                        | Ignores the relic's set completely                                                            |
| Expected value of unleveled relics    | `averagePct` in `futureScore.ts`                                         | An average hides the chance of a good outcome, so leveling advice needs the full range        |
| Good sets per character               | `simulation.relicSets` / `ornamentSets` in each character config         | 22 of 106 configs have no benchmark, so no set list (for example Ruan Mei, Gallagher, Huohuo) |
| Good main stats                       | `scoring.parts`                                                          | None                                                                                          |
| Teams the player uses                 | `savedSession.teamShowcaseSavedTeams`, optimizer teammates, saved builds | Imports contain no team data                                                                  |
| Characters the player wants           | Warp planner targets in `warpRequest`                                    | None                                                                                          |
| Lock and discard flags                | The scanner file has both                                                | Were dropped on import. Now kept, the same way as open upstream PR #2025                      |
| Finding a relic in game               | `RelicLocator.tsx`                                                       | Works on one relic at a time                                                                  |
| Real damage check                     | `Optimizer.optimize`                                                     | Tied to the optimizer tab's stores, so it needs a headless entry point                        |

## How a relic is judged

### 1. Never suggest

- Equipped on anyone
- Used in any saved build (`character.builds[].equipped`)
- Marked "keep" by the player in this tab
- Locked in game, only if the player turns that toggle on. It is off by default: in the first real import, 57 of 77 relics were locked, so it would hide most of the inventory

### 2. Fit

For each character that matters: `fit = potential x set factor`. Potential is the final score at max level. For an unfinished relic it is a range of outcomes, not one number (see "Leveling advice").

| Relic's set for that character    | Set factor (start value) |
| --------------------------------- | ------------------------ |
| In their 4-piece or ornament list | 1.0                      |
| Only useful as a 2-piece          | 0.85                     |
| Not in their list                 | 0.5                      |

A 4-piece bonus uses all four cavern slots, and an ornament bonus uses both ornament slots. There is no free off-set slot, so the set has to be a core input rather than a bonus. Off-set relics keep some value, but little.

Each character's wanted sets can be edited in the tab and are saved. Defaults come from, in order:

1. The player's own choice
2. Prydwen's recommendation, from a small checked-in file with a source link and date per character
3. The lists already in this repo
4. If there is none, every set counts as wanted, with a visible note

### 3. Bar

Each character sets a bar, and a relic is kept if it clears any one of them.

| Group                                         | Bar (start value)                                                                                                                        |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| On a team the player uses                     | Their equipped relic's `averagePct` minus 5, limited to 30-75. Use 30 if that slot is empty. A wrong set already lowers the equipped fit |
| Owned, not on a team                          | 50                                                                                                                                       |
| Planned pull (Warp planner or picked by hand) | 50                                                                                                                                       |
| Not owned, top tier                           | 65                                                                                                                                       |
| Not owned, next tier (not built)              | 75                                                                                                                                       |
| Not owned, lower tiers                        | Not considered                                                                                                                           |

The first match wins:

| Verdict      | Rule                                                                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Level up** | Unfinished, with at least a 20% chance (start value) to reach the target: the highest of the bar, what the character wears, and 40 (start value). Beating a bad relic alone isn't worth the materials |
| **Keep**     | At least a 50% chance to clear the bar. For a finished relic this means it clears it                                                                                                                  |
| **Review**   | At least a 20% chance to clear the bar, or finished and within 10 points of it                                                                                                                        |
| **Salvage**  | Everything else                                                                                                                                                                                       |

### Leveling advice

An average hides what matters for a +0 relic. One that averages 45% may still have a 30% chance to reach 65%, and that chance is the reason to roll it. So the app works out every outcome of the remaining rolls: each roll hits one of the four substats with equal chance, at low, mid or high value. If the fourth substat isn't known yet, it uses the game's substat drop weights.

For each relic worth leveling, the tab shows:

- the chance of reaching the target, and for whom
- a stop point at each +3 where stopping is possible: "At +6: continue if the score is 27% or more (about 1 of 2 rolls in CRIT Rate, CRIT DMG)"
- the first level with real information, if the fourth substat is hidden: "Go to +3, continue if it adds SPD or CRIT DMG"

A stop point is the lowest score where the remaining rolls still have the minimum chance to reach the target.

### 4. Safety nets

- **Last usable piece** (toggle, on by default): for each character on a team or planned, and each slot they haven't filled with a wanted set and main stat, keep their best relic that has both, even below the bar. It needs a fit of at least 20 (start value). If a team character wears nothing in the slot, any set counts, at half that fit.
- **Exceptional rolls:** keep anything with `averagePct` of 80 or more for any character, whatever its set. This covers future characters.
- **Duplicates** (toggle, off by default): suggest a relic if at least 3 others with the same set, slot and main stat beat it for every character that wants it.

### 5. Simulation as a veto (phase 3)

Simulate only characters on used teams, and only to rescue relics:

1. Run the optimizer over all relics, including those marked Salvage.
2. If a Salvage relic appears in a build within 2% of the best one, move it to Keep and show that build.

Simulation never moves a relic towards Salvage. A relic's damage value depends on the other five pieces, so a poor result in one build doesn't prove the relic is bad.

## Farming priority

For each domain, simulate a fixed set of drops (same random seed each time, so the order doesn't jump around) and score every drop for every character on the player's teams.

- A drop counts as an upgrade if its fit beats the equipped relic by at least 5 points (start value).
- One relic helps one character, so each drop counts only for whoever gains most.
- Domains are ranked by average gain per run. Each shows runs per upgrade, who benefits, and their weakest slots.
- A drop must also reach a fit of 40, and only drops from sets a character wants count. Without these two rules every domain looked about equally good in the real import.
- Empty slots and wrong sets count as large gains, so undergeared teams rise to the top.

Teams are made in the tab. Teams saved in the Team Showcase tab can be copied in. With no teams, characters wearing relics count as used.

## Tier list

- `topTierCharacters.ts` lists the characters that are T0 in at least one endgame mode, with the date it was read. Update both by hand.
- A toggle (off by default) judges relics for the ones the player doesn't own. They need a fit of 65. They can turn Salvage into Keep or Review, but never cause Level up.
- Ignored and planned characters are left out, so the player can override any of them.
- Do not fetch Prydwen from the app. The set lists were read by hand in a browser. The site returned HTTP 403 to an automated request, its robots.txt disallows `/api/`, and its reuse terms are unconfirmed.
- Tiers only affect characters the player doesn't own. Phase 1 works without them.

## Tab layout

- **Top:** counts for each verdict, a strictness slider that shifts all bars, and the toggles. A salvage goal ("I need N Relic Remains") comes in phase 2.
- **Teams:** the player's teams, planned pulls, and the wanted sets per character.
- **Relics:** a grid with the verdict and a reason, such as "Best fit: Acheron 31%, needs 60%". Selecting a relic shows its best characters, its stop points, the locator and a Keep button.
- **Farming:** the ranked domains.

The app can't change the game's inventory, so the output is a checklist. Locator positions count newer relics, so work from oldest to newest, or mark relics as discarded in game first. Either way the remaining positions stay correct.

## Phases

**Phase 1: useful on its own**

1. Import and save lock and discard flags. Follow PR #2025's approach.
2. Editable set lists, with Prydwen defaults for 33 character entries so far (`prydwenSets.ts`). Others use this repo's lists.
3. `lib/relics/salvage/`: pure functions for verdicts, leveling advice and farming priority, with unit tests, run in a worker.
4. New tab with teams, relics and farming.
5. Save teams, sets, toggles and manual keeps in the save file.
6. Calibrate the start values on a real import.

**Phase 2**

- Tier file for characters the player doesn't own (done)
- Salvage goal and oldest-first checklist

**Phase 3**

- Headless optimizer run and the simulation veto

## Tests that matter

- Equipped, saved-build and manually kept relics are never suggested, nor locked ones when that toggle is on
- The average of the simulated outcomes matches the app's existing `averagePct`
- A strong +0 relic is marked Level up, not Salvage
- Passing a stop point means the chance is still above the minimum, and one step below it is not
- A right-set relic beats the same relic with a wrong set
- With "last usable piece" on, no used character loses their only option
- Raising strictness never makes a verdict more generous
- Missing lock data (older imports, manual relics) shows a warning
- Not done yet. Calibration: apply the suggestions to a real import, rerun the optimizer for each used character, and confirm the best build is unchanged

## Risks

- **Teams are not in the import.** With no teams, characters wearing relics count as used, and the tab says so.
- **Stale imports.** Not handled yet: show the age of the last import above the results.
- **Domain list.** The set pairs in `farmingDomains.ts` come from a wiki, and about half were confirmed by a second source. New sets must be added by hand; a test fails if one is missing.
- **Set lists go out of date.** Characters without a list should count every set as wanted, with a visible note.
- **Upstream.** Pull requests from unvouched contributors are closed automatically, and an issue must be confirmed first. In 2024 a similar Prydwen-based proof of concept (PR #454) got the reply that set "worth" needs a maintainable source and that Prydwen's accuracy was a concern.
