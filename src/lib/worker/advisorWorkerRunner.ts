import type {
  AdvisorInput,
  AdvisorOutput,
} from 'lib/relics/salvage/advisor'
import AdvisorWorker from 'lib/worker/advisorWorker.ts?worker'

let worker: Worker | null = null
let cancelRunning: (() => void) | null = null

/** Works out the advice off the main thread. A newer call stops the previous one, which then resolves with null. */
export function adviseAsync(input: AdvisorInput): Promise<AdvisorOutput | null> {
  cancelAdvice()
  const current = worker ??= new AdvisorWorker()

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
    current.onmessage = (e: MessageEvent<AdvisorOutput>) => {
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

export function cancelAdvice() {
  cancelRunning?.()
}
