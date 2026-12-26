import {
  type BuildCheckInput,
  checkBuilds,
} from 'lib/relics/salvage/buildCheck'

self.onmessage = (e: MessageEvent<BuildCheckInput>) => {
  self.postMessage(checkBuilds(e.data))
}
