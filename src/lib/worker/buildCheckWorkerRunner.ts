import type {
  BuildCheckInput,
  NeededRelic,
} from 'lib/relics/salvage/buildCheck'
import BuildCheckWorker from 'lib/worker/buildCheckWorker.ts?worker'

let worker: Worker | null = null
let cancelRunning: (() => void) | null = null

/** Checks builds off the main thread. A newer call stops the previous one, which then resolves with null. */
export function checkBuildsAsync(input: BuildCheckInput): Promise<NeededRelic[] | null> {
  cancelBuildCheck()
  const current = worker ??= new BuildCheckWorker()

  return new Promise((resolve, reject) => {
    const stop = () => {
      current.terminate()
      worker = null
      cancelRunning = null
    }
    cancelRunning = () => {
      stop()
      resolve(null)
    }
    current.onmessage = (e: MessageEvent<NeededRelic[]>) => {
      cancelRunning = null
      resolve(e.data)
    }
    current.onerror = (e) => {
      stop()
      reject(new Error(e.message))
    }
    current.postMessage(input)
  })
}

export function cancelBuildCheck() {
  cancelRunning?.()
}
