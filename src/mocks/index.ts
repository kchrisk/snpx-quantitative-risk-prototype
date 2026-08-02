// ============================================================
// Mocks Barrel Export
// ============================================================

// Fixtures
export { scenarios } from './fixtures/scenarios'
export { results } from './fixtures/results'
export { clues } from './fixtures/clues'
export { entities } from './fixtures/entities'
export { dataRecords } from './fixtures/data-records'
export { dataIssues } from './fixtures/data-issues'
export { formalRules, candidateRules, comparisonRefs } from './fixtures/rules'
export { regulatoryDocuments, businessTerms, caseExperiences } from './fixtures/knowledge'
export { entityAccounts, entityRelations, entityMaterials, entityImportantRecords } from './fixtures/entity-relations'

// Selectors
export {
  getScenarios,
  getScenarioById,
  getResults,
  getResultById,
  getClues,
  getClueById,
  getEntities,
  getEntityById,
  getDataRecords,
  getDataRecordById,
  getDataIssues,
  getDataIssueById,
  getFormalRules,
  getCandidateRules,
  getComparisonRefs,
  getRegulatoryDocuments,
  getBusinessTerms,
  getCaseExperiences,
  getDashboardStats,
  getEntityAccounts,
  getEntityAccountById,
  getEntityRelations,
  getEntityRelationById,
  getEntityMaterials,
  getEntityImportantRecords,
  getEntityProfile,
  getEntityListStats,
  getEntitiesByFilter,
  sortEntitiesByPriority,
  getEntityRecordChains,
  getRecordChainByRecordId,
} from './selectors'

export type {
  ResultFilter,
  ClueFilter,
  EntityFilter,
  EntityListFilter,
  DataRecordFilter,
  DataIssueFilter,
} from './selectors'
