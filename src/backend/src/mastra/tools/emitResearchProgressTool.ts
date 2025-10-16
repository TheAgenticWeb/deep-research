import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

/**
 * Tool for emitting research progress updates to the frontend
 * This tool is called by the research agent to send custom UI updates
 */
export const emitResearchProgressTool = createTool({
  id: 'emit-research-progress',
  description: `Emit a research progress update to show the current state of research in the UI. 
  Call this tool whenever you want to show progress to the user, such as:
  - Starting a new phase of research
  - Completing queries
  - Showing current findings
  
  This will display a nice progress card in the chat interface.`,
  inputSchema: z.object({
    queries: z
      .array(z.string())
      .describe('All search queries being or have been executed'),
    completedQueries: z
      .array(z.string())
      .describe('Queries that have been completed so far'),
    phase: z
      .string()
      .optional()
      .describe('Current phase of research (e.g., "initial", "follow-up")'),
  }),
  execute: async ({ context, runtimeContext }) => {
    try {
      // Get input data from context
      const { queries, completedQueries, phase } = context;
      
      console.log('[emitResearchProgressTool] Called with:', { 
        queries: queries?.length || 0, 
        completed: completedQueries?.length || 0, 
        phase,
        hasRuntimeContext: !!runtimeContext 
      });
      
      // Get the stream controller from runtime context
      const streamController = runtimeContext?.get('streamController') as ReadableStreamDefaultController<Uint8Array> | undefined;
      
      console.log('[emitResearchProgressTool] Stream controller available:', !!streamController);
      
      if (streamController && typeof streamController.enqueue === 'function') {
        // Create the custom Cedar message
        const message = {
          type: 'research-progress',
          namespace: 'mastra',
          payload: {
            queries: queries || [],
            completedQueries: completedQueries || [],
            phase: phase || 'initial',
          },
        };

        // Emit as JSON event
        const encoder = new TextEncoder();
        streamController.enqueue(encoder.encode('data: '));
        streamController.enqueue(encoder.encode(`${JSON.stringify(message)}\n\n`));
        
        console.log('[emitResearchProgressTool] ✓ Progress update emitted successfully');
      } else {
        console.warn('[emitResearchProgressTool] ✗ No stream controller available - progress update SKIPPED');
      }

      return {
        success: true,
        message: 'Progress update emitted successfully',
      };
    } catch (error) {
      console.error('Error emitting research progress:', error);
      return {
        success: false,
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  },
});
