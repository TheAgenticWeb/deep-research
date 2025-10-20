# Cedar UI Integration for Deep Research

## Overview

This implementation adds **dynamic main content area updates** using Cedar OS state management. As the research workflow progresses, the main UI updates in real-time to show:

- Research phase and status
- Query progress with checkmarks
- Research results/sources  
- Key learnings and insights
- Final completion state

## Architecture

```
User Request
    ↓
Main Agent → Research Workflow
    ↓
Workflow monitors agent stream
    ↓
On tool calls → Update Cedar states via state setters
    ↓
Frontend Cedar states automatically re-render UI
    ↓
User sees live progress in main content area
```

## Files Created/Modified

### Backend

#### 1. **`src/backend/src/mastra/tools/cedarToolDefinitions.ts`** (NEW)
- Defines all Cedar state setter tools
- Tools for updating research phase, queries, results, learnings
- Follows Cedar + Mastra integration patterns

**Key Tools:**
- `updateResearchPhaseTool` - Controls research phase
- `addQueryTool` - Adds queries to UI
- `updateQueryStatusTool` - Updates query status (pending → in-progress → completed)
- `addResearchResultTool` - Adds sources found
- `addLearningTool` - Adds key insights
- `setFinalReportTool` - Sets final report

#### 2. **`src/backend/src/mastra/workflows/researchWorkflow.ts`** (MODIFIED)
- Integrated Cedar tool calls throughout workflow
- Updates UI at each research step:
  - Phase changes
  - Query additions
  - Query completions
  - Results found
  - Learnings extracted

**Update Flow:**
```typescript
// 1. Start research - set phase
await updateResearchPhaseTool.execute({
  context: { phase: 'initial-research', message: 'Researching...' },
  runtimeContext,
});

// 2. Agent calls webSearchTool - add query
await addQueryTool.execute({
  context: { query: queryStr, phase: currentPhase },
  runtimeContext,
});

// 3. Query starts - mark in-progress
await updateQueryStatusTool.execute({
  context: { query: queryStr, status: 'in-progress' },
  runtimeContext,
});

// 4. Query completes - mark completed + add results
await updateQueryStatusTool.execute({
  context: { query: queryStr, status: 'completed', resultCount },
  runtimeContext,
});

await addResearchResultTool.execute({
  context: { result: { title, url, content } },
  runtimeContext,
});

// 5. Learnings extracted - add to UI
await addLearningTool.execute({
  context: { learning: { learning, source, followUpQuestions } },
  runtimeContext,
});

// 6. Research complete - update phase
await updateResearchPhaseTool.execute({
  context: { phase: 'complete', message: 'Research complete!' },
  runtimeContext,
});
```

### Frontend

#### 1. **`src/components/ResearchInterface.tsx`** (NEW)
- Main research UI component
- Registers all Cedar states with custom setters
- Automatically updates when backend calls state setters
- Displays research progress, results, and learnings

**Registered States:**
- `researchPhase` - Current phase + status message
- `researchQueries` - List of queries with statuses
- `researchTree` - Hierarchical research structure
- `researchResults` - Collection of sources/results
- `researchLearnings` - Key findings/insights
- `finalReport` - Final generated report

**State Setters:**
```typescript
useRegisterState({
  key: 'researchPhase',
  value: researchPhase,
  setValue: setResearchPhase,
  stateSetters: {
    updatePhase: {
      execute: (currentState, setValue, args) => {
        setValue({ phase: args.phase, message: args.message });
      },
    },
  },
});
```

#### 2. **`src/app/page.tsx`** (MODIFIED)
- Updated to display `<ResearchInterface />` in main content
- Removed static welcome screen
- Shows live research progress

#### 3. **`src/components/ui/*`** (NEW)
- `card.tsx` - Card components for UI sections
- `badge.tsx` - Badge for phase/status indicators
- `button.tsx` - Button components

## UI Design

The UI follows the design inspiration with:

### 1. **Phase Header Card**
```tsx
┌─────────────────────────────────────┐
│ Deep Research          [Phase Badge]│
│ Current status message...           │
└─────────────────────────────────────┘
```

### 2. **Research Progress Card**
```tsx
┌─────────────────────────────────────┐
│ Research Progress    2 / 4 completed│
├─────────────────────────────────────┤
│ ✓ AI agents in email marketing      │
│   2 results found                    │
│ ⟳ Integration of AI agents...        │
│ ○ Follow-up query pending...         │
└─────────────────────────────────────┘
```

### 3. **Sources Found Card**
```tsx
┌─────────────────────────────────────┐
│ Sources Found (6)                   │
├─────────────────────────────────────┤
│ ┌─────────────────────────────────┐ │
│ │ AI in Email Marketing Guide     │ │
│ │ https://example.com/...         │ │
│ │ Summary of the source...        │ │
│ │ [High Relevance]                │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

### 4. **Key Findings Card**
```tsx
┌─────────────────────────────────────┐
│ Key Findings (4)                    │
├─────────────────────────────────────┤
│ ║ AI enables personalized email... │
│ ║ Source: example.com              │
│ ║ Follow-up questions:             │
│ ║ • How do AI agents...            │
└─────────────────────────────────────┘
```

## How It Works

### Backend → Frontend Flow

1. **Workflow calls Cedar tool:**
   ```typescript
   await addQueryTool.execute({
     context: { query: 'AI agents', phase: 'initial' },
     runtimeContext,
   });
   ```

2. **Tool returns Cedar-structured response:**
   ```typescript
   {
     type: 'setState',
     stateKey: 'researchQueries',
     setterKey: 'addQuery',
     args: { query: 'AI agents', phase: 'initial' },
     _raw: { success: true }
   }
   ```

3. **Cedar intercepts response and calls state setter:**
   ```typescript
   // Frontend state setter executes automatically
   execute: (currentState, setValue, args) => {
     const newQuery = {
       query: args.query,
       status: 'pending',
       timestamp: new Date().toISOString()
     };
     setValue([...currentState, newQuery]);
   }
   ```

4. **React state updates → UI re-renders automatically**

### Key Benefits

✅ **No manual UI updates needed** - Cedar handles state synchronization  
✅ **Real-time progress** - UI updates as workflow progresses  
✅ **Automatic re-rendering** - React detects state changes  
✅ **Type-safe** - Zod schemas validate all data  
✅ **Decoupled** - Backend doesn't know about UI details  

## Testing

### 1. Install Dependencies
```bash
# Install missing packages
npm install class-variance-authority @radix-ui/react-slot lucide-react

# Build backend
cd src/backend
npm run build
```

### 2. Start Development Servers
```bash
# Terminal 1: Backend
cd src/backend
npm run dev

# Terminal 2: Frontend
npm run dev
```

### 3. Test Research Flow
1. Open application in browser
2. Click chat icon
3. Request: **"Research AI agents in email marketing"**
4. **Watch the main content area update in real-time:**
   - Phase changes to "Initial Research"
   - Queries appear with pending status
   - Queries change to in-progress when searching
   - Results appear as sources are found
   - Learnings appear as insights are extracted
   - Phase changes to "Complete" when done

### 4. Expected Logs
```bash
[ResearchWorkflow] Got runtime context: ✓ Available
[ResearchWorkflow] Phase updated: { success: true }
[ResearchWorkflow] ✓ Cedar UI: Query added: AI agents in email marketing
[ResearchWorkflow] ✓ Cedar UI: Query completed: AI agents in email marketing
[ResearchWorkflow] ✓ Cedar UI: Learning added
[ResearchWorkflow] ✓ Cedar UI: Research marked complete
```

## Troubleshooting

### Issue: UI not updating

**Check:**
1. Backend logs show Cedar tool calls succeeding
2. Frontend console shows state setter executions
3. React DevTools shows state changes
4. No TypeScript/runtime errors in console

**Solution:**
- Verify `useRegisterState` keys match tool `stateKey` values
- Ensure state setters are properly defined
- Check browser console for errors

### Issue: Missing UI components

**Solution:**
```bash
npm install class-variance-authority @radix-ui/react-slot lucide-react
```

### Issue: TypeScript errors in tools

**Solution:**
- Ensure `@cedar-os/backend` is installed
- Check import paths are correct
- Verify Zod schemas are properly defined

## Next Steps

### Enhancements
1. **Add research tree visualization** - Show hierarchical structure
2. **Add export functionality** - Export reports as PDF/Markdown
3. **Add interactive elements** - Click sources to preview, expand learnings
4. **Add animations** - Smooth transitions between phases
5. **Add progress indicators** - Loading spinners, progress bars

### Additional Features
1. **Research history** - Save/load previous research sessions
2. **Custom research parameters** - Configure depth, breadth, sources
3. **Collaborative research** - Share/comment on findings
4. **Source credibility** - Rate sources, verify facts

## Summary

This implementation demonstrates **Cedar + Mastra integration best practices**:

- ✅ Backend tools return Cedar-structured responses
- ✅ Frontend registers states with custom setters
- ✅ Automatic UI updates via state synchronization
- ✅ Real-time progress tracking
- ✅ Clean separation of concerns
- ✅ Type-safe data flow

The main content area now provides a **rich, interactive research experience** that updates dynamically as the AI agent works, matching the design inspiration provided.
