/**
 * Global store for runtime context to be accessed across workflow executions
 * This allows workflows to access the stream controller even when invoked by agents
 */

import { RuntimeContext } from '@mastra/core/di';

// Store the current runtime context globally
let currentRuntimeContext: RuntimeContext | null = null;

export function setGlobalRuntimeContext(context: RuntimeContext) {
  currentRuntimeContext = context;
  console.log('[RuntimeContextStore] ✓ Global runtime context SET');
}

export function getGlobalRuntimeContext(): RuntimeContext | null {
  console.log('[RuntimeContextStore] Runtime context requested:', currentRuntimeContext ? '✓ Available' : '✗ NOT available');
  return currentRuntimeContext;
}

export function clearGlobalRuntimeContext() {
  currentRuntimeContext = null;
  console.log('[RuntimeContextStore] Global runtime context CLEARED');
}
