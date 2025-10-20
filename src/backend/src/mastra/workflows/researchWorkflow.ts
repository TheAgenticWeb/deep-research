import { createWorkflow, createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { getGlobalRuntimeContext } from '../../utils/runtimeContextStore';
import {
  updateResearchPhaseTool,
  addQueryTool,
  updateQueryStatusTool,
  addResearchResultTool,
  addLearningTool,
} from '../tools/cedarToolDefinitions';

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

      // Update UI: Set research phase to initial-research
      try {
        const phaseResult = await updateResearchPhaseTool.execute({
          context: { phase: 'initial-research', message: `Researching: ${query}` },
          runtimeContext,
        });
        console.log('[ResearchWorkflow] Phase updated:', phaseResult);
      } catch (error) {
        console.error('[ResearchWorkflow] Failed to update phase:', error);
      }

      // Emit initial progress (for chat panel)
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
              
              // Update UI: Add query to main content
              try {
                await addQueryTool.execute({
                  context: { query: queryStr, phase: currentPhase },
                  runtimeContext,
                });
                console.log('[ResearchWorkflow] ✓ Cedar UI: Query added:', queryStr);
              } catch (error) {
                console.error('[ResearchWorkflow] Failed to add query to UI:', error);
              }
              
              // Update UI: Set query status to in-progress
              try {
                await updateQueryStatusTool.execute({
                  context: { query: queryStr, status: 'in-progress' },
                  runtimeContext,
                });
              } catch (error) {
                console.error('[ResearchWorkflow] Failed to update query status:', error);
              }
              
              // Emit progress update with new query (for chat panel)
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
                console.log('[ResearchWorkflow] ✓ Chat progress emitted');
              }
            }
          }
        }
        
        if (chunk.type === 'tool-result' && streamController) {
          const toolName = chunk.payload?.toolName;
          const args = chunk.payload?.args as any;
          const toolResult = chunk.payload?.result as any;
          
          // Mark query as completed when webSearchTool finishes
          if (toolName === 'webSearchTool' && args?.query) {
            const queryStr = String(args.query);
            if (!completedQueries.includes(queryStr)) {
              completedQueries.push(queryStr);
              
              // Get result count from tool result
              const resultCount = toolResult?.results?.length || 0;
              
              // Update UI: Mark query as completed
              try {
                await updateQueryStatusTool.execute({
                  context: { 
                    query: queryStr, 
                    status: 'completed',
                    resultCount 
                  },
                  runtimeContext,
                });
                console.log('[ResearchWorkflow] ✓ Cedar UI: Query completed:', queryStr);
              } catch (error) {
                console.error('[ResearchWorkflow] Failed to update query status:', error);
              }
              
              // Update UI: Add research results
              if (toolResult?.results) {
                for (const res of toolResult.results.slice(0, 3)) {
                  try {
                    await addResearchResultTool.execute({
                      context: {
                        result: {
                          title: res.title || 'Untitled',
                          url: res.url || '',
                          content: res.content || '',
                          relevance: 'High',
                        },
                        queryId: queryStr,
                      },
                      runtimeContext,
                    });
                  } catch (error) {
                    console.error('[ResearchWorkflow] Failed to add result:', error);
                  }
                }
              }
              
              // Update phase if we've completed initial queries
              if (completedQueries.length > 2 && currentPhase === 'initial') {
                currentPhase = 'follow-up';
                
                // Update UI: Change phase to follow-up
                try {
                  await updateResearchPhaseTool.execute({
                    context: { phase: 'follow-up-research', message: 'Conducting follow-up research...' },
                    runtimeContext,
                  });
                } catch (error) {
                  console.error('[ResearchWorkflow] Failed to update phase:', error);
                }
              }
              
              // Emit progress update (for chat panel)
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
                console.log('[ResearchWorkflow] ✓ Chat progress: Query completed:', queryStr, `(${completedQueries.length}/${allQueries.length})`);
              }
            }
          }
          
          // Track learnings from extractLearningsTool
          if (toolName === 'extractLearningsTool' && toolResult?.learnings) {
            for (const learning of toolResult.learnings) {
              try {
                await addLearningTool.execute({
                  context: {
                    learning: {
                      learning: learning.learning || '',
                      source: learning.source || '',
                      followUpQuestions: learning.followUpQuestions || [],
                    },
                  },
                  runtimeContext,
                });
                console.log('[ResearchWorkflow] ✓ Cedar UI: Learning added');
              } catch (error) {
                console.error('[ResearchWorkflow] Failed to add learning:', error);
              }
            }
          }
        }
      }

      const result = await streamResult.object;
      console.log('[ResearchWorkflow] Research complete:', { 
        queries: result?.queries?.length,
        learnings: result?.learnings?.length 
      });

      // Update UI: Mark research as complete
      try {
        await updateResearchPhaseTool.execute({
          context: { 
            phase: 'complete', 
            message: 'Research complete! Review the findings below.' 
          },
          runtimeContext,
        });
        console.log('[ResearchWorkflow] ✓ Cedar UI: Research marked complete');
      } catch (error) {
        console.error('[ResearchWorkflow] Failed to update completion phase:', error);
      }

      // Emit final results (for chat panel)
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
        console.log('[ResearchWorkflow] ✓ Chat: Final results emitted');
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
