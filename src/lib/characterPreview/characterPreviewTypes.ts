import type {
  ScoringConfigType,
  SimulationMetadata,
} from 'types/metadata'

export type SimulationMetadataOverride = {
  teammates?: SimulationMetadata['teammates'],
  deprioritizeBuffs?: boolean,
}

export type SimulationMetadataOverrides = Partial<Record<ScoringConfigType, SimulationMetadataOverride>>
