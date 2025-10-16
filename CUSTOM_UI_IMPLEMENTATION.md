# Custom UI Components for Research Results

## Overview
This implementation adds custom message renderers to display research progress and results in a visually appealing way, replacing the generic "Thinking..." message.

## Architecture

### Frontend Components (`src/cedar/messageRenderers.tsx`)

#### 1. ResearchProgressRenderer
Shows real-time progress during research execution:
- **Displays**: Current phase (initial/follow-up)
- **Shows**: List of queries being executed
- **Updates**: Completion status with checkmarks
- **Visual**: Purple-themed card with progress counter

#### 2. ResearchResultsRenderer
Shows final research results:
- **Sources Section**: Displays all found sources with clickable links
- **Key Findings**: Shows learnings extracted from research
- **Approval Status**: Badge showing if results are approved
- **Visual**: Indigo-themed card with organized sections

### Backend Tools

#### 1. emitResearchProgressTool (`src/backend/src/mastra/tools/emitResearchProgressTool.ts`)
- Called by research agent to send progress updates
- Emits custom Cedar messages of type `research-progress`
- Accessed via runtime context's stream controller
- Updates UI in real-time as queries complete

#### 2. emitResearchResultsTool (`src/backend/src/mastra/tools/emitResearchResultsTool.ts`)
- Called at the end of research to display final results
- Emits custom Cedar messages of type `research-results`
- Shows comprehensive findings with sources and learnings

## How It Works

### Message Flow
1. User sends research request via chat
2. Main agent invokes research workflow
3. Research agent starts executing:
   - Calls `emitResearchProgressTool` at start
   - Updates progress after each query completion
   - Calls `emitResearchResultsTool` at the end
4. Custom messages are streamed to frontend
5. Cedar OS intercepts messages and routes to appropriate renderers
6. UI updates automatically with custom components

### Message Structure

**Research Progress Message:**
```typescript
{
  type: 'research-progress',
  namespace: 'mastra',
  payload: {
    queries: string[],           // All planned queries
    completedQueries: string[],  // Queries completed so far
    phase: 'initial' | 'follow-up'
  }
}
```

**Research Results Message:**
```typescript
{
  type: 'research-results',
  namespace: 'mastra',
  payload: {
    researchData: {
      queries: string[],
      searchResults: Array<{
        title: string,
        url: string,
        relevance: string
      }>,
      learnings: Array<{
        learning: string,
        followUpQuestions: string[],
        source: string
      }>,
      completedQueries: string[],
      phase?: string
    },
    approved: boolean
  }
}
```

## Integration with Cedar OS

Following Cedar OS best practices:
- Custom message types use `namespace: 'mastra'`
- Renderers validate message types with type guards
- Messages are emitted through stream controller in runtime context
- Frontend automatically renders based on message type

## Updated Agent Instructions

The research agent now:
1. Calls `emitResearchProgressTool` at phase transitions
2. Updates progress after completing each query
3. Calls `emitResearchResultsTool` with final data
4. Provides real-time visibility into research process

## Benefits

1. **User Experience**: Users see what's happening instead of generic "Thinking..."
2. **Transparency**: Clear visibility into research phases and progress
3. **Professional UI**: Organized, color-coded cards for different types of information
4. **Interactive**: Clickable source links for easy navigation
5. **Real-time**: Updates stream as research progresses

## Testing

To test the implementation:
1. Start the backend: `cd src/backend && npm run dev`
2. Start the frontend: `npm run dev`
3. Open the application and request research on any topic
4. Observe the custom UI components appearing in the chat panel

## Future Enhancements

Potential improvements:
- Add collapse/expand for detailed findings
- Include confidence scores for learnings
- Add export functionality for results
- Show estimated time remaining during progress
- Add filtering/sorting for sources
