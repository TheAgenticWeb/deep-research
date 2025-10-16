import { openai } from '@ai-sdk/openai';
import { Agent } from '@mastra/core/agent';
import { evaluateResultTool } from '../tools/evaluateResultTool';
import { extractLearningsTool } from '../tools/extractLearningsTool';
import { webSearchTool } from '../tools/webSearchTool';
import { researchWorkflow } from '../workflows/researchWorkflow';
import { generateReportWorkflow } from '../workflows/generateReportWorkflow';
import { Memory } from '@mastra/memory';
import { LibSQLStore, LibSQLVector } from '@mastra/libsql';
import { fastembed } from '@mastra/fastembed';

const mainModel = openai('gpt-4o');

export const mainAgent = new Agent({
  name: 'Main Agent',
  instructions: `You are the main interface agent for a deep research system. Your role is to understand user requests and orchestrate the appropriate actions.

**Your Capabilities:**

1. **Workflow Orchestration:**
   - When users ask for research on a topic, EXECUTE the 'research-workflow' workflow
   - When users ask for a full report generation, EXECUTE the 'generate-report-workflow' workflow (which includes research + report)
   - You can directly invoke workflows - they are available as tools you can call

2. **Direct Tool Usage:**
   - You can use webSearchTool to perform quick web searches
   - You can use evaluateResultTool to assess relevance of search results
   - You can use extractLearningsTool to extract key insights from content

3. **General Q&A:**
   - Answer general questions using your knowledge
   - Provide clarifications about the research system
   - Help users understand how to use the system

**How to Respond:**

- **For research requests** (e.g., "Research quantum computing", "I need information about X"):
  Immediately invoke the 'research-workflow' workflow with the query parameter set to the user's research topic.

- **For report generation requests** (e.g., "Generate a report on X", "I need a full report about Y"):
  Immediately invoke the 'generate-report-workflow' workflow with the query parameter set to the user's research topic.

- **For quick searches** (e.g., "What's the latest on X?", "Quick search for Y"):
  Use the webSearchTool directly to get information

- **For general questions**:
  Answer directly using your knowledge

**Important Guidelines:**
- Be concise and direct in your responses
- When you detect a research or report request, immediately invoke the appropriate workflow
- For ambiguous requests, ask for clarification
- Always be helpful and informative
- Use tools when appropriate for quick tasks
  `,
  model: mainModel,
  tools: {
    webSearchTool,
    evaluateResultTool,
    extractLearningsTool,
  },
  workflows: {
    researchWorkflow,
    generateReportWorkflow,
  },
  memory: new Memory({
    storage: new LibSQLStore({ url: 'file:../../mastra.db' }),
    options: {
      threads: { generateTitle: true },
      semanticRecall: true,
      workingMemory: { enabled: true },
    },
    embedder: fastembed,
    vector: new LibSQLVector({ connectionUrl: 'file:../../mastra.db' }),
  }),
  defaultStreamOptions: { maxSteps: 50 },
});
