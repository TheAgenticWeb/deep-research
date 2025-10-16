import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

/**
 * Tool for emitting final research results to the frontend
 * This displays a comprehensive results card with findings and sources
 */
export const emitResearchResultsTool = createTool({
  id: 'emit-research-results',
  description: `Emit the final research results to display in the UI. 
  Call this at the END of your research to show the complete findings.
  This will display a beautiful results card with all learnings and sources.`,
  inputSchema: z.object({
    researchData: z.object({
      queries: z.array(z.string()).describe('All queries executed'),
      searchResults: z.array(
        z.object({
          title: z.string(),
          url: z.string(),
          relevance: z.string(),
        })
      ).describe('All search results found'),
      learnings: z.array(
        z.object({
          learning: z.string(),
          followUpQuestions: z.array(z.string()),
          source: z.string(),
        })
      ).describe('Key learnings extracted'),
      completedQueries: z.array(z.string()).describe('All completed queries'),
      phase: z.string().optional().describe('Final phase completed'),
    }).describe('Complete research data'),
    approved: z.boolean().optional().describe('Whether results are approved'),
  }),
  execute: async ({ context, runtimeContext }) => {
    try {
      const { researchData, approved } = context;
      
      const streamController = runtimeContext?.get('streamController') as ReadableStreamDefaultController<Uint8Array> | undefined;
      
      if (streamController && typeof streamController.enqueue === 'function') {
        const message = {
          type: 'research-results',
          namespace: 'mastra',
          payload: {
            researchData,
            approved: approved ?? false,
          },
        };

        const encoder = new TextEncoder();
        streamController.enqueue(encoder.encode('data: '));
        streamController.enqueue(encoder.encode(`${JSON.stringify(message)}\n\n`));
        
        console.log('Research results emitted:', { 
          learnings: researchData.learnings?.length,
          sources: researchData.searchResults?.length,
        });
      } else {
        console.log('No stream controller available, skipping results display');
      }

      return {
        success: true,
        message: 'Research results displayed successfully',
      };
    } catch (error) {
      console.error('Error emitting research results:', error);
      return {
        success: false,
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  },
});
