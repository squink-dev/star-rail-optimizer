import { evaluateSalvage } from 'lib/relics/salvage/evaluateSalvage'
import { computeFarmingPriority } from 'lib/relics/salvage/farmingPriority'
import type {
  SalvageWorkerInput,
  SalvageWorkerOutput,
} from 'lib/worker/salvageWorkerRunner'

self.onmessage = (e: MessageEvent<SalvageWorkerInput>) => {
  const { generation, input } = e.data
  const output: SalvageWorkerOutput = {
    generation,
    results: evaluateSalvage(input),
    farming: computeFarmingPriority(input.demands),
  }
  self.postMessage(output)
}
