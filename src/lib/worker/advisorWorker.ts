import {
  advise,
  type AdvisorInput,
} from 'lib/relics/salvage/advisor'

self.onmessage = (e: MessageEvent<AdvisorInput>) => {
  self.postMessage(advise(e.data))
}
