# Setup Instructions - Cedar UI Integration

## Quick Start

### 1. Install Dependencies

```bash
# Install frontend dependencies (includes UI components)
npm install

# Install backend dependencies
npm run backend:install
```

### 2. Build Backend

```bash
cd src/backend
npm run build
```

### 3. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd src/backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### 4. Test the Integration

1. Open browser to `http://localhost:3000`
2. Click the chat icon (bottom right)
3. Type: **"Research AI agents in email marketing"**
4. **Watch the magic happen:**
   - Main content area shows "Deep Research" with phase badge
   - "Research Progress" card appears showing queries
   - Queries update from pending → in-progress → completed
   - "Sources Found" card populates with research results
   - "Key Findings" card shows extracted learnings
   - Phase badge changes: Initial Research → Follow-up Research → Complete

## What You Should See

### Main Content Area Updates

#### 1. **Initial State (Before Research)**
```
┌──────────────────────────────────────┐
│ Deep Research            [Ready]     │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Click the chat icon and ask me to    │
│ research a topic to get started!     │
└──────────────────────────────────────┘
```

#### 2. **During Research**
```
┌──────────────────────────────────────┐
│ Deep Research    [Initial Research]  │
│ Researching: AI agents in email...   │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Research Progress       2 / 4 queries│
├──────────────────────────────────────┤
│ ✓ AI agents in email marketing       │
│   2 results found                     │
│ ⟳ Integration of AI agents with...   │
│ ○ Follow-up questions about...       │
│ ○ Best practices for...              │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Sources Found (3)                    │
├──────────────────────────────────────┤
│ ┌────────────────────────────────┐  │
│ │ AI in Email Marketing Guide    │  │
│ │ https://example.com/...        │  │
│ │ AI uses ML to personalize...   │  │
│ │ [High]                         │  │
│ └────────────────────────────────┘  │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Key Findings (2)                     │
├──────────────────────────────────────┤
│ ║ AI enables personalized email      │
│ ║ Source: example.com                │
│ ║ Follow-up questions:               │
│ ║ • How do AI agents integrate?      │
└──────────────────────────────────────┘
```

#### 3. **After Completion**
```
┌──────────────────────────────────────┐
│ Deep Research          [Complete]    │
│ Research complete! Review below.     │
└──────────────────────────────────────┘

[All cards showing final state]
```

## Backend Logs to Watch

```bash
[RuntimeContextStore] ✓ Global runtime context SET
[ResearchWorkflow] Got runtime context: ✓ Available
[ResearchWorkflow] Stream controller in context: ✓ Yes
[ResearchWorkflow] Phase updated: { success: true }
[ResearchWorkflow] ✓ Cedar UI: Query added: AI agents in email marketing
[ResearchWorkflow] ✓ Cedar UI: Query completed: AI agents in email marketing
[ResearchWorkflow] ✓ Cedar UI: Learning added
[ResearchWorkflow] ✓ Cedar UI: Research marked complete
```

## Frontend Console Logs

```bash
[STATE SETTER] updatePhase: { phase: 'initial-research', message: '...' }
[STATE SETTER] addQuery: { query: 'AI agents in email marketing', phase: 'initial' }
[STATE SETTER] updateQueryStatus: { query: '...', status: 'completed', resultCount: 2 }
[STATE SETTER] addResult: { result: { title: '...', url: '...', ... } }
[STATE SETTER] addLearning: { learning: { learning: '...', source: '...', ... } }
```

## Features Implemented

### ✅ Real-Time UI Updates
- Phase indicators update automatically
- Query progress tracked live
- Results appear as they're found
- Learnings displayed instantly

### ✅ Cedar State Management
- **5 registered states** with custom setters
- **6 Cedar tools** for backend → frontend communication
- Automatic state synchronization
- Type-safe data flow

### ✅ Modern UI Components
- Shadcn-style cards, badges, buttons
- Responsive design
- Dark mode support
- Loading indicators
- Status icons (pending, in-progress, completed, failed)

### ✅ Workflow Integration
- Monitors research agent tool calls
- Emits UI updates at each step
- Tracks progress comprehensively
- Handles errors gracefully

## File Structure

```
src/
├── app/
│   └── page.tsx                          # Main page with ResearchInterface
├── backend/
│   └── src/
│       ├── mastra/
│       │   ├── tools/
│       │   │   └── cedarToolDefinitions.ts  # Cedar state setter tools
│       │   └── workflows/
│       │       └── researchWorkflow.ts   # Integrated workflow
│       └── utils/
│           └── runtimeContextStore.ts    # Global context store
└── components/
    ├── ResearchInterface.tsx            # Main UI component
    └── ui/
        ├── card.tsx                     # Card components
        ├── badge.tsx                    # Badge component
        └── button.tsx                   # Button component
```

## Troubleshooting

### UI Not Updating

**Check:**
1. Backend shows `[ResearchWorkflow] ✓ Cedar UI:` logs
2. Frontend console shows `[STATE SETTER]` logs
3. No errors in browser console
4. React DevTools shows state changes

**Fix:**
- Clear browser cache
- Restart both dev servers
- Check network tab for SSE events
- Verify state keys match tool definitions

### Build Errors

**Fix:**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Rebuild backend
cd src/backend
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Missing Types

**Fix:**
```bash
npm install --save-dev @types/node @types/react @types/react-dom
```

## Testing Different Research Topics

Try these prompts to test the system:

1. **Short research:**
   - "Research quantum computing basics"
   
2. **Specific topic:**
   - "Research AI agents in customer service automation"
   
3. **Trending topic:**
   - "Research latest developments in large language models"

## Next Development Steps

1. **Add research tree visualization**
   - Hierarchical view of queries → results → learnings
   
2. **Add export functionality**
   - Export as PDF, Markdown, JSON
   
3. **Add interactive elements**
   - Click sources to preview
   - Expand/collapse learnings
   - Filter by relevance
   
4. **Add animations**
   - Smooth phase transitions
   - Result fade-ins
   - Progress bar animations

5. **Add customization**
   - Configure research depth
   - Set number of queries
   - Choose research focus areas

## Support

If you encounter issues:

1. Check backend logs for Cedar tool execution
2. Check frontend console for state updates
3. Verify all dependencies are installed
4. Ensure both servers are running
5. Review `CEDAR_UI_INTEGRATION.md` for detailed architecture

## Success Criteria

✅ Main content area shows research interface  
✅ Phase changes during research lifecycle  
✅ Queries appear and update status in real-time  
✅ Results populate as sources are found  
✅ Learnings display with follow-up questions  
✅ Backend logs show Cedar tool calls  
✅ Frontend logs show state setter executions  
✅ No TypeScript or runtime errors  

**You're all set!** 🎉
