import { RelicRollGrader } from 'lib/relics/relicRollGrader'
import { hashRelic } from 'lib/relics/relicUtils'
import { objectHash } from 'lib/utils/objectUtils'
import {
  type BaseWorkerInput,
  WorkerCancelledError,
  workerPool,
} from 'lib/worker/workerPool'
import { WorkerType } from 'lib/worker/workerUtils'
import { type Relic } from 'types/relic'

export type EstTbpRunnerOutput = {
  LinkRope: number,
  PlanarSphere: number,
  Feet: number,
  Body: number,
  Hands: number,
  Head: number,
}

export type EstTbpWorkerInput = {
  relic: Relic,
  weights: Record<string, number>,
  workerType: WorkerType.EST_TBP,
}

export type EstTbpWorkerOutput = {
  days: number,
}

export const estbpOutputCache = new Map<string, Promise<EstTbpWorkerOutput>>()

const errorResult = Promise.resolve({ days: 0 })

export function handleWork(relic: Relic, weights: Record<string, number>): Promise<EstTbpWorkerOutput> {
  if (!relic || relic.grade !== 5) return errorResult

  RelicRollGrader.calculateRelicSubstatRolls(relic)

  const runHash = hashRun(relic, weights)
  const cached = estbpOutputCache.get(runHash)
  if (cached) return cached

  const input: EstTbpWorkerInput = { relic, weights, workerType: WorkerType.EST_TBP }
  const promise = workerPool.runTask<BaseWorkerInput, EstTbpWorkerOutput>(input).catch((error) => {
    estbpOutputCache.delete(runHash)
    if (error instanceof WorkerCancelledError) throw error
    console.warn('EstTbp worker error:', error)
    return { days: 0 }
  })

  estbpOutputCache.set(runHash, promise)
  return promise
}

function hashRun(relic: Relic, weights: Record<string, number>): string {
  const previewSubstats = relic.previewSubstats.map((substat) => ({
    stat: substat.stat,
    value: substat.value,
  }))
  return objectHash({ relic: hashRelic(relic), previewSubstats, weights: objectHash(weights) })
}
