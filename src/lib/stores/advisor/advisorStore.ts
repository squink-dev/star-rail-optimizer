import type { AdvisorOutput } from 'lib/relics/salvage/advisor'
import type { CharacterId } from 'types/character'
import { create } from 'zustand'

export enum AdvisorStatus {
  // Nothing to advise on yet: no relics, or no characters
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  READY = 'READY',
  FAILED = 'FAILED',
}

export type AdvisorStore = {
  status: AdvisorStatus,
  // Stays available while newer advice is being worked out
  output: AdvisorOutput | null,
  // Characters in use without a damage or support model
  unsupported: CharacterId[],
}

export const useAdvisorStore = create<AdvisorStore>()(() => ({
  status: AdvisorStatus.IDLE,
  output: null,
  unsupported: [],
}))
