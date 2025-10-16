import { createWorkflow, createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { getGlobalRuntimeContext } from '../../utils/runtimeContextStore';

// Step 1: Research
const researchStep = createStep({
  id: 'research',
  inputSchema: z.object({
    query: z.string(),
  }),
  outputSchema: z.object({
    researchData: z.any(),
    summary: z.string(),
  }),
  execute: async ({ inputData, mastra }) => {
    const { query } = inputData;

    try {
      const agent = mastra.getAgent('researchAgent');
      const researchPrompt = `Research the following topic thoroughly using the two-phase process: "${query}".

      Phase 1: Search for 2-3 initial queries about this topic
      Phase 2: Search for follow-up questions from the learnings (then STOP)

      Return findings in JSON format with queries, searchResults, learnings, completedQueries, and phase.
      
      IMPORTANT: Use the emitResearchProgressTool to send progress updates as you work through the research phases.`;

      // Get runtime context from global store
      const runtimeContext = getGlobalRuntimeContext();
      console.log('[ResearchWorkflow] Got runtime context:', runtimeContext ? '✓ Available' : '✗ NOT available');
      
      const streamController = runtimeContext?.get('streamController') as ReadableStreamDefaultController<Uint8Array> | undefined;
      
      if (runtimeContext) {
        console.log('[ResearchWorkflow] Stream controller in context:', streamController ? '✓ Yes' : '✗ No');
      }

      // Track queries and progress
      const allQueries: string[] = [];
      const completedQueries: string[] = [];
      let currentPhase = 'initial';

      // Emit initial progress
      if (streamController) {
        const encoder = new TextEncoder();
        const message = {
          type: 'research-progress',
          namespace: 'mastra',
          payload: {
            queries: allQueries,
            completedQueries: completedQueries,
            phase: currentPhase,
          },
        };
        streamController.enqueue(encoder.encode('data: '));
        streamController.enqueue(encoder.encode(`${JSON.stringify(message)}\n\n`));
        console.log('[ResearchWorkflow] ✓ Initial progress emitted');
      }

      // Use stream to monitor agent's progress
      const streamResult = await agent.stream(
        [
          {
            role: 'user',
            content: researchPrompt,
          },
        ],
        {
          maxSteps: 15,
          ...(runtimeContext ? { runtimeContext } : {}),
          output: z.object({
            queries: z.array(z.string()),
            searchResults: z.array(
              z.object({
                title: z.string(),
                url: z.string(),
                relevance: z.string(),
              }),
            ),
            learnings: z.array(
              z.object({
                learning: z.string(),
                followUpQuestions: z.array(z.string()),
                source: z.string(),
              }),
            ),
            completedQueries: z.array(z.string()),
            phase: z.string().optional(),
          }),
        },
      );

      // Monitor the stream and emit progress updates
      for await (const chunk of streamResult.fullStream) {
        if (chunk.type === 'tool-call' && streamController) {
          const toolName = chunk.payload?.toolName;
          const args = chunk.payload?.args as any;
          
          // Track webSearchTool calls as queries
          if (toolName === 'webSearchTool' && args?.query) {
            const queryStr = String(args.query);
            if (!allQueries.includes(queryStr)) {
              allQueries.push(queryStr);
              
              // Emit progress update with new query
              const encoder = new TextEncoder();
              const message = {
                type: 'research-progress',
                namespace: 'mastra',
                payload: {
                  queries: allQueries,
                  completedQueries: completedQueries,
                  phase: currentPhase,
                },
              };
              streamController.enqueue(encoder.encode('data: '));
              streamController.enqueue(encoder.encode(`${JSON.stringify(message)}\n\n`));
              console.log('[ResearchWorkflow] ✓ Query added:', queryStr);
            }
          }
        }
        
        if (chunk.type === 'tool-result' && streamController) {
          const toolName = chunk.payload?.toolName;
          const args = chunk.payload?.args as any;
          
          // Mark query as completed when webSearchTool finishes
          if (toolName === 'webSearchTool' && args?.query) {
            const queryStr = String(args.query);
            if (!completedQueries.includes(queryStr)) {
              completedQueries.push(queryStr);
              
              // Update phase if we've completed initial queries
              if (completedQueries.length > 2 && currentPhase === 'initial') {
                currentPhase = 'follow-up';
              }
              
              // Emit progress update
              const encoder = new TextEncoder();
              const message = {
                type: 'research-progress',
                namespace: 'mastra',
                payload: {
                  queries: allQueries,
                  completedQueries: completedQueries,
                  phase: currentPhase,
                },
              };
              streamController.enqueue(encoder.encode('data: '));
              streamController.enqueue(encoder.encode(`${JSON.stringify(message)}\n\n`));
              console.log('[ResearchWorkflow] ✓ Query completed:', queryStr, `(${completedQueries.length}/${allQueries.length})`);
            }
          }
        }
      }

      const result = await streamResult.object;
      console.log('[ResearchWorkflow] Research complete:', { 
        queries: result?.queries?.length,
        learnings: result?.learnings?.length 
      });

      // Emit final results
      if (streamController && result) {
        const encoder = new TextEncoder();
        const message = {
          type: 'research-results',
          namespace: 'mastra',
          payload: {
            researchData: result,
            approved: false,
          },
        };
        streamController.enqueue(encoder.encode('data: '));
        streamController.enqueue(encoder.encode(`${JSON.stringify(message)}\n\n`));
        console.log('[ResearchWorkflow] ✓ Final results emitted');
      }

      // Create a summary
      const summary = `Research completed on "${query}:" \n\n ${JSON.stringify(result, null, 2)}\n\n`;

      return {
        researchData: result,
        summary,
      };
    } catch (error: any) {
      console.log({ error });
      return {
        researchData: { error: error.message },
        summary: `Error: ${error.message}`,
      };
    }
  },
});

// Step 2: Auto-approve (agent-invoked workflows don't need user approval)
const approvalStep = createStep({
  id: 'approval',
  inputSchema: z.object({
    researchData: z.any(),
    summary: z.string(),
  }),
  outputSchema: z.object({
    approved: z.boolean(),
    researchData: z.any(),
  }),
  execute: async ({ inputData }) => {
    // Auto-approve when invoked by agent
    console.log('Research completed:', inputData.summary);
    return {
      approved: true,
      researchData: inputData.researchData,
    };
  },
});

// Define the workflow
export const researchWorkflow = createWorkflow({
  id: 'research-workflow',
  inputSchema: z.object({
    query: z.string().describe('The research topic or query'),
  }),
  outputSchema: z.object({
    approved: z.boolean(),
    researchData: z.any(),
  }),
  steps: [researchStep, approvalStep],
});

researchWorkflow.then(researchStep).then(approvalStep).commit();
