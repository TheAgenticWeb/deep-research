import {
  createMastraToolForStateSetter,
  createMastraToolForFrontendTool,
} from '@cedar-os/backend';
import { streamJSONEvent } from '../../utils/streamUtils';
import { z } from 'zod';

// ============================================
// SCHEMAS
// ============================================

// Research Phase Schema
export const ResearchPhaseSchema = z.enum([
  'idle',
  'initial-research',
  'follow-up-research',
  'generating-report',
  'complete',
]);

// Query Status Schema
export const QueryStatusSchema = z.object({
  query: z.string().describe('The search query'),
  status: z.enum(['pending', 'in-progress', 'completed', 'failed']),
  timestamp: z.string().optional().describe('ISO timestamp'),
  resultCount: z.number().optional().describe('Number of results found'),
});

// Research Tree Node Schema
export const ResearchTreeNodeSchema = z.object({
  id: z.string().describe('Unique node ID'),
  label: z.string().describe('Node label/title'),
  type: z
    .enum(['root', 'query', 'result', 'learning'])
    .describe('Type of node'),
  status: z.enum(['pending', 'active', 'completed', 'failed']).optional(),
  children: z.array(z.string()).optional().describe('Array of child node IDs'),
  data: z.any().optional().describe('Additional node data'),
});

// Research Result Schema
export const ResearchResultSchema = z.object({
  title: z.string().describe('Result title'),
  url: z.string().describe('Source URL'),
  content: z.string().describe('Result content/summary'),
  relevance: z.string().optional().describe('Relevance score or description'),
});

// Learning Schema
export const LearningSchema = z.object({
  learning: z.string().describe('The key learning/insight'),
  source: z.string().describe('Source URL or reference'),
  followUpQuestions: z
    .array(z.string())
    .optional()
    .describe('Follow-up questions generated from this learning'),
});

// Research State Schema
export const UpdateResearchPhaseSchema = z.object({
  phase: ResearchPhaseSchema.describe('Current research phase'),
  message: z.string().optional().describe('Status message to display'),
});

export const AddQuerySchema = z.object({
  query: z.string().describe('The search query to add'),
  phase: z.string().optional().describe('Phase this query belongs to'),
});

export const UpdateQueryStatusSchema = z.object({
  query: z.string().describe('The query to update'),
  status: z
    .enum(['pending', 'in-progress', 'completed', 'failed'])
    .describe('New status'),
  resultCount: z.number().optional().describe('Number of results found'),
});

export const UpdateResearchTreeSchema = z.object({
  nodes: z.array(ResearchTreeNodeSchema).describe('Array of tree nodes'),
  rootId: z.string().optional().describe('ID of the root node'),
});

export const AddResearchResultSchema = z.object({
  result: ResearchResultSchema.describe('Research result to add'),
  queryId: z.string().optional().describe('Associated query ID'),
});

export const AddLearningSchema = z.object({
  learning: LearningSchema.describe('Learning to add'),
  queryId: z.string().optional().describe('Associated query ID'),
});

export const SetFinalReportSchema = z.object({
  report: z.string().describe('Final research report content'),
  metadata: z
    .object({
      totalQueries: z.number(),
      totalResults: z.number(),
      totalLearnings: z.number(),
      startTime: z.string(),
      endTime: z.string(),
    })
    .optional(),
});

// Error response schema
export const ErrorResponseSchema = z.object({
  error: z.string(),
  details: z.string().optional(),
});

// ============================================
// STATE SETTER TOOLS
// ============================================

/**
 * Update the current research phase
 * This controls which section of the UI is active/visible
 */
export const updateResearchPhaseTool = createMastraToolForStateSetter(
  'researchPhase',
  'updatePhase',
  UpdateResearchPhaseSchema,
  {
    description:
      'Update the current research phase to control UI state. Phases: idle → initial-research → follow-up-research → generating-report → complete',
    toolId: 'updateResearchPhase',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

/**
 * Add a new query to the research queue
 * Updates the queries list to show planned searches
 */
export const addQueryTool = createMastraToolForStateSetter(
  'researchQueries',
  'addQuery',
  AddQuerySchema,
  {
    description:
      'Add a new search query to the research queue. This will be displayed in the UI as a planned query.',
    toolId: 'addQuery',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

/**
 * Update status of an existing query
 * Marks queries as in-progress, completed, or failed
 */
export const updateQueryStatusTool = createMastraToolForStateSetter(
  'researchQueries',
  'updateQueryStatus',
  UpdateQueryStatusSchema,
  {
    description:
      'Update the status of a search query (pending → in-progress → completed/failed). Shows real-time progress in the UI.',
    toolId: 'updateQueryStatus',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

/**
 * Update the research tree visualization
 * Powers the hierarchical view of research progress
 */
export const updateResearchTreeTool = createMastraToolForStateSetter(
  'researchTree',
  'updateTree',
  UpdateResearchTreeSchema,
  {
    description:
      'Update the research tree visualization with new nodes. Used to show hierarchical research structure.',
    toolId: 'updateResearchTree',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

/**
 * Add a research result to the collection
 * Displays found sources/results in the UI
 */
export const addResearchResultTool = createMastraToolForStateSetter(
  'researchResults',
  'addResult',
  AddResearchResultSchema,
  {
    description:
      'Add a research result/source to the collection. Results are displayed in the main content area.',
    toolId: 'addResearchResult',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

/**
 * Add a learning/insight to the collection
 * Shows key findings extracted from research
 */
export const addLearningTool = createMastraToolForStateSetter(
  'researchLearnings',
  'addLearning',
  AddLearningSchema,
  {
    description:
      'Add a key learning or insight from research. Learnings are displayed as extractable knowledge.',
    toolId: 'addLearning',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

/**
 * Set the final research report
 * Displays the complete generated report
 */
export const setFinalReportTool = createMastraToolForStateSetter(
  'finalReport',
  'setReport',
  SetFinalReportSchema,
  {
    description:
      'Set the final research report content. This is displayed when research is complete.',
    toolId: 'setFinalReport',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

// ============================================
// FRONTEND TOOLS (Direct UI Manipulation)
// ============================================

/**
 * Clear all research data and reset to initial state
 * Useful for starting a new research session
 */
export const clearResearchDataTool = createMastraToolForFrontendTool(
  'clearResearchData',
  z.object({}),
  {
    description:
      'Clear all research data and reset the UI to initial state. Call this before starting a new research session.',
    toolId: 'clearResearchData',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

/**
 * Expand a tree node to show children
 * Interactive tree navigation
 */
export const expandTreeNodeTool = createMastraToolForFrontendTool(
  'expandTreeNode',
  z.object({
    nodeId: z.string().describe('ID of the node to expand'),
  }),
  {
    description:
      'Expand a node in the research tree visualization to show its children.',
    toolId: 'expandTreeNode',
    streamEventFn: streamJSONEvent,
    errorSchema: ErrorResponseSchema,
  },
);

// ============================================
// TOOL REGISTRY
// ============================================

/**
 * Registry of all Cedar-integrated tools organized by category
 */
export const CEDAR_TOOL_REGISTRY = {
  phaseManagement: {
    updateResearchPhaseTool,
  },
  queryManagement: {
    addQueryTool,
    updateQueryStatusTool,
  },
  dataCollection: {
    addResearchResultTool,
    addLearningTool,
  },
  visualization: {
    updateResearchTreeTool,
    expandTreeNodeTool,
  },
  reporting: {
    setFinalReportTool,
  },
  utilities: {
    clearResearchDataTool,
  },
};

// Export all tools as an array for easy registration with agents
export const ALL_CEDAR_TOOLS = [
  updateResearchPhaseTool,
  addQueryTool,
  updateQueryStatusTool,
  updateResearchTreeTool,
  addResearchResultTool,
  addLearningTool,
  setFinalReportTool,
  clearResearchDataTool,
  expandTreeNodeTool,
];
