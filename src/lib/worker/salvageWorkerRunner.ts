import type { SalvageInput } from 'lib/relics/salvage/evaluateSalvage'
import type {
  FarmingResult,
  SalvageResult,
} from 'lib/relics/salvage/salvageTypes'
import SalvageWorker from 'lib/worker/salvageWorker.ts?worker'

export type SalvageWorkerInput = {
  generation: number,
  input: SalvageInput,
}

export type SalvageWorkerOutput = {
  generation: number,
  results: SalvageResult[],
  farming: FarmingResult[],
}

type Pending = {
  resolve: (output: SalvageWorkerOutput | null) => void,
  reject: (error: Error) => void,
}

let worker: Worker | null = null
let generation = 0
let pending: Pending | null = null

function getWorker(): Worker {
  if (!worker) {
    worker = new SalvageWorker()
    worker.onmessage = (e: MessageEvent<SalvageWorkerOutput>) => {
      if (e.data.generation !== generation) return
      pending?.resolve(e.data)
      pending = null
    }
    worker.onerror = (e) => {
      worker?.terminate()
      worker = null // Allow re-creation on next call
      pending?.reject(new Error(e.message))
      pending = null
    }
  }
  return worker
}

/** Evaluates relics off the main thread. A newer call resolves the previous one with null. */
export function evaluateSalvageAsync(input: SalvageInput): Promise<SalvageWorkerOutput | null> {
  pending?.resolve(null)
  const message: SalvageWorkerInput = { generation: ++generation, input }
  return new Promise((resolve, reject) => {
    pending = { resolve, reject }
    getWorker().postMessage(message)
  })
}
