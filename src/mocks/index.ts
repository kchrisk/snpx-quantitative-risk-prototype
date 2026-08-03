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
export {
  getFocusEntities,
  getEntityRows,
  sortFocusEntities,
  sortAllEntitiesByName,
  getEntityMonitorSummary,
  resolveEntityRowAttention,
  getScenarioDirectoryRows,
  sortScenariosForDirectory,
  getScenarioDirectorySummary,
  applyFormalResultView,
  applyTrialResultView,
  sortFormalResultsForViewing,
  sortTrialResultsForViewing,
  applyActiveClueView,
  applyClosedClueView,
  sortActiveCluesForWorkbench,
  sortClosedCluesByCloseTime,
  getActiveClueViewCounts,
  getClosedClueViewCounts,
  getSceneHandlingDistribution,
  getEntityHandlingDistribution,
  getRecentHandlingProgress,
  getWarningFocusItems,
  getRecentDisposalProgress,
  getWarningFocusReason,
} from './selectors-round2'
export {
  getScenarioDetailView,
  getResultDetailView,
  getClueDetailView,
  getCluePrimaryAction,
  getClueDefaultWorkspace,
  getEntityDetailView,
  getResultAssociatedClueId,
  getEntityActiveClues,
} from './selectors-detail'
export {
  getCurrentDataIssues,
  getHistoricalDataIssues,
  getDataIssueStats,
  sortDataIssuesByBusinessImpact,
  getIssueAffectedScenarios,
  getIssueAffectedResults,
  getIssueAffectedClues,
  getIssueImpactChain,
  getIssueCompletionChecklist,
  queryFormalRules,
  getFormalRuleById,
  queryCandidateRules,
  getCandidateRuleById,
  queryComparisonRefs,
  getComparisonRefById,
  queryRegulatoryDocuments,
  getRegulatoryDocumentById,
  getDocumentClauses,
  getClauseById,
  queryBusinessTerms,
  getBusinessTermById,
  queryCaseExperiences,
  getCaseExperienceById,
  resolveRuleForResult,
  getKnowledgeStats,
  getDashboardView,
  getTaskBoardStats,
  getPriorityTaskItems,
  getStageDistribution,
  getDeadlineBreakdown,
  getReverifyClueCount,
  getCluePriorityReason,
  getWarningDispositionStats,
  getWarningItems,
  getDisposalItems,
  getCompletedDisposalItems,
  getTempProtectionClues,
  getScenarioArchiveView,
} from './selectors-deepened'

export type {
  ResultFilter,
  ClueFilter,
  EntityFilter,
  EntityListFilter,
  DataRecordFilter,
  DataIssueFilter,
} from './selectors'
export type {
  DataIssueQuery,
  KnowledgeFilter,
  DashboardView,
  RuleVersionRef,
  DashboardScope,
} from './selectors-deepened'
export type {
  EntityFocusRow,
  ScenarioDirectoryRow,
  FormalResultView,
  TrialResultView,
  ActiveClueView,
  ClosedClueView,
  SceneHandlingRow,
  EntityHandlingRow,
  HandlingProgressRow,
} from './selectors-round2'
export type {
  ScenarioDetailView,
  ResultDetailView,
  ClueDetailView,
  EntityDetailView,
  PrimaryAction,
} from './selectors-detail'
