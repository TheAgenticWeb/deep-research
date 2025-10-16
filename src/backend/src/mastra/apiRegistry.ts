import { registerApiRoute } from '@mastra/core/server';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { z } from 'zod';
import { RuntimeContext } from '@mastra/core/di';
import { mainAgent } from './agents/mainAgent';
import { createSSEStream, handleTextStream, streamJSONEvent } from '../utils/streamUtils';
import { setGlobalRuntimeContext, clearGlobalRuntimeContext } from '../utils/runtimeContextStore';

// Chat input/output schemas
export const ChatInputSchema = z.object({
  prompt: z.string(),
  temperature: z.number().optional(),
  maxTokens: z.number().optional(),
  systemPrompt: z.string().optional(),
  streamController: z.instanceof(ReadableStreamDefaultController).optional(),
  additionalContext: z.any().optional(),
  resourceId: z.string().optional(),
  threadId: z.string().optional(),
});

export const ChatOutputSchema = z.object({
  content: z.string(),
  usage: z.any().optional(),
});

export type ChatOutput = z.infer<typeof ChatOutputSchema>;

// Helper function to convert Zod schema to OpenAPI schema
function toOpenApiSchema(schema: Parameters<typeof zodToJsonSchema>[0]) {
  return zodToJsonSchema(schema) as Record<string, unknown>;
}

/**
 * API routes for the Mastra backend
 *
 * These routes handle chat interactions between the Cedar-OS frontend
 * and the coding agent. The chat UI will automatically use these endpoints.
 *
 * - /chat/stream: Server-sent events (SSE) endpoint for streaming responses
 */
export const apiRoutes = [
  registerApiRoute('/chat/stream', {
    method: 'POST',
    openapi: {
      requestBody: {
        content: {
          'application/json': {
            schema: toOpenApiSchema(ChatInputSchema),
          },
        },
      },
    },
    handler: async (c) => {
      try {
        const body = await c.req.json();
        const {
          prompt,
          temperature,
          maxTokens,
          systemPrompt,
          additionalContext,
          resourceId,
          threadId,
        } = ChatInputSchema.parse(body);

        return createSSEStream(async (controller) => {
          console.log('Coding agent received request', { prompt, threadId, resourceId });

          // Create runtime context with additionalContext and streamController
          const runtimeContext = new RuntimeContext();
          runtimeContext.set('additionalContext', additionalContext);
          runtimeContext.set('streamController', controller);
          
          // Set global runtime context so workflows can access it
          setGlobalRuntimeContext(runtimeContext);

          const messages = [
            'User message: ' + prompt,
            'Additional context (for background knowledge): ' + JSON.stringify(additionalContext),
          ];

          let responseText = '';
          
          try {

          /**
           * Using Mastra stream for enhanced streaming capabilities.
           * stream returns a stream result that we can iterate over to get chunks
           * and properly handle different event types such as text-delta, tool calls, etc.
           */
          const streamResult = await mainAgent.stream(messages, {
            // If system prompt is provided, overwrite the default system prompt for this agent
            ...(systemPrompt ? ({ instructions: systemPrompt } as const) : {}),
            modelSettings: {
              temperature,
              maxOutputTokens: maxTokens,
            },
            runtimeContext,
            ...(threadId && resourceId
              ? {
                  memory: {
                    thread: threadId,
                    resource: resourceId,
                  },
                }
              : {}),
          });

          for await (const chunk of streamResult.fullStream) {
            if (chunk.type === 'text-delta') {
              await handleTextStream(chunk.payload.text, controller);
              responseText += chunk.payload.text;
            } else if (chunk.type === 'tool-result' || chunk.type === 'tool-call') {
              streamJSONEvent(controller, chunk.type, chunk);
            }
            // Note: Custom Cedar messages (research-progress, research-results) are emitted
            // directly by tools via the streamController in runtimeContext
          }

          const usage = await streamResult.usage;

          console.log('Coding agent response complete', {
            responseLength: responseText.length,
            usage: usage,
          });
          } finally {
            // Clear global runtime context after request completes
            clearGlobalRuntimeContext();
          }
        });
      } catch (error) {
        console.error('Error in coding agent API:', error);
        return c.json({ error: error instanceof Error ? error.message : 'Internal error' }, 500);
      }
    },
  }),
];
