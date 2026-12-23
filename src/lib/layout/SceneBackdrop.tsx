import classes from 'lib/layout/SceneBackdrop.module.css'
import { useSceneCharacter } from 'lib/layout/useSceneCharacter'
import { Assets } from 'lib/rendering/assets'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { useState } from 'react'

/** The page background: a night sky from the game with the focused character standing in it. Decorative only. */
export function SceneBackdrop() {
  const characterId = useSceneCharacter()
  const featured = useGlobalStore((s) => s.activeKey === AppPages.HOME)

  return (
    <div className={classes.scene} data-featured={featured || undefined} style={{ backgroundImage: `url(${Assets.getSceneBackground()})` }} aria-hidden='true'>
      {characterId && <SceneArt key={characterId} src={Assets.getCharacterPortraitById(characterId)} />}
      <div className={classes.shade} />
    </div>
  )
}

function SceneArt({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false)
  return <img src={src} alt='' decoding='async' className={classes.art} data-loaded={loaded || undefined} onLoad={() => setLoaded(true)} />
}
