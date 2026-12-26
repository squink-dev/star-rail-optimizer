import { useCharacterStore } from 'lib/stores/character/characterStore'
import { CharacterPanel } from 'lib/tabs/tabRoster/CharacterPanel'
import {
  CharactersSection,
  useRoster,
} from 'lib/tabs/tabRoster/CharactersSection'
import classes from 'lib/tabs/tabRoster/RosterTab.module.css'
import { TeamsSection } from 'lib/tabs/tabRoster/TeamsSection'
import { UpgradesSection } from 'lib/tabs/tabRoster/UpgradesSection'
import {
  CharacterStatus,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import { useState } from 'react'
import type { CharacterId } from 'types/character'

/** Who the player plays, in which teams, and what they could wear instead. The salvager, leveling and farming advice all build on it. */
export function RosterTab() {
  const roster = useRoster()
  const [pickedId, setPickedId] = useState<CharacterId | null>(null)
  const { usedCharacters } = useSalvagerSession()
  const hasCharacters = useCharacterStore((s) => s.characters.length > 0)
  const selected = roster.find(({ id }) => id === pickedId) ?? roster.find(({ status }) => status === CharacterStatus.USED) ?? roster[0]

  return (
    <div className={classes.page}>
      <div className={classes.main}>
        {(hasCharacters || usedCharacters.length > 0) && <UpgradesSection />}
        <TeamsSection />
        <CharactersSection roster={roster} selectedId={selected?.id ?? null} onSelect={setPickedId} />
      </div>
      {selected && <CharacterPanel {...selected} />}
    </div>
  )
}
