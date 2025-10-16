# Deep Research System Architecture

## System Overview

This document provides a comprehensive breakdown of the agentic deep research system built with Mastra, including all agents, tools, workflows, and their interactions.

## Architecture Diagram

```mermaid
graph TB
    subgraph "User Interface"
        USER[👤 User]
    end
    
    subgraph "Workflows Layer"
        GRW[📊 Generate Report Workflow]
        RW[🔄 Research Workflow]
        
        GRW -->|contains| RW
        GRW -->|loop until approved| RW
    end
    
    subgraph "Research Workflow Steps"
        GUQ[1️⃣ Get User Query Step]
        RS[2️⃣ Research Step]
        AS[3️⃣ Approval Step]
        
        GUQ -->|suspend for input| USER
        RS -->|calls| RA
        AS -->|suspend for approval| USER
    end
    
    subgraph "Primary Agent"
        RA[🤖 Research Agent<br/>gpt-4o]
    end
    
    subgraph "Tools Used by Research Agent"
        WST[🔍 Web Search Tool]
        ERT[✅ Evaluate Result Tool]
        ELT[📚 Extract Learnings Tool]
    end
    
    subgraph "Supporting Agents"
        WSA[🌐 Web Summarization Agent<br/>gpt-4.1-mini]
        EA[⚖️ Evaluation Agent<br/>gpt-4.1]
        LEA[🎓 Learning Extraction Agent<br/>gpt-4.1]
        REPA[📝 Report Agent<br/>gpt-4.1]
    end
    
    subgraph "External Services"
        EXA[🌍 Exa API<br/>Web Search Service]
    end
    
    subgraph "Storage"
        DB[(📁 LibSQL Database<br/>mastra.db)]
    end
    
    USER -->|starts| GRW
    
    RW -->|Step 1| GUQ
    RW -->|Step 2| RS
    RW -->|Step 3| AS
    
    RA -->|uses| WST
    RA -->|uses| ERT
    RA -->|uses| ELT
    
    WST -->|calls Exa API| EXA
    WST -->|uses for summarization| WSA
    ERT -->|delegates evaluation| EA
    ELT -->|delegates extraction| LEA
    
    GRW -->|if approved| REPA
    REPA -->|generates| REPORT[📄 Final Report]
    
    GRW -.->|stores workflow state| DB
    RW -.->|stores workflow state| DB
    
    style USER fill:#e1f5ff
    style RA fill:#ff9999
    style WSA fill:#99ff99
    style EA fill:#99ff99
    style LEA fill:#99ff99
    style REPA fill:#99ff99
    style GRW fill:#ffcc99
    style RW fill:#ffcc99
    style EXA fill:#ffff99
    style DB fill:#d4d4d4
```

---

## Component Breakdown

### 🔄 Workflows

#### 1. Generate Report Workflow
**File**: `src/mastra/workflows/generateReportWorkflow.ts`

**Purpose**: Orchestrates the entire research → report generation process

**Flow**:
1. Runs `researchWorkflow` in a loop until user approves
2. Processes approved research data
3. Generates final report using Report Agent

**Steps**:
- `researchWorkflow` (nested, loops until approved)
- `processResearchResultStep` (generates report if approved)

**Input Schema**: `{}`

**Output Schema**: 
```typescript
{
  report?: string,
  completed: boolean
}
```

---

#### 2. Research Workflow
**File**: `src/mastra/workflows/researchWorkflow.ts`

**Purpose**: Interactive research process with human-in-the-loop

**Steps**:

##### Step 1: Get User Query Step
- **ID**: `get-user-query`
- **Action**: Suspends to ask user what to research
- **Output**: `{query: string}`

##### Step 2: Research Step
- **ID**: `research`
- **Action**: Executes 2-phase research using Research Agent
- **Input**: `{query: string}`
- **Output**: `{researchData: any, summary: string}`
- **Max Steps**: 15

##### Step 3: Approval Step
- **ID**: `approval`
- **Action**: Suspends to ask if research is sufficient
- **Input**: `{researchData: any, summary: string}`
- **Output**: `{approved: boolean, researchData: any}`

**Input Schema**: `{}`

**Output Schema**:
```typescript
{
  approved: boolean,
  researchData: any
}
```

---

### 🤖 Agents

#### 1. Research Agent (Primary Orchestrator)
**File**: `src/mastra/agents/researchAgent.ts`

**Model**: `openai.chat('gpt-4o')`

**Role**: Orchestrates the entire research process

**Strategy**:
- **Phase 1 - Initial Research**: 
  1. Break topic into 2 specific, focused search queries
  2. For each query, use webSearchTool to search
  3. Use evaluateResultTool to determine relevance
  4. For relevant results, use extractLearningsTool

- **Phase 2 - Follow-up Research**:
  1. Collect ALL follow-up questions from Phase 1 learnings
  2. Search for each follow-up question using webSearchTool
  3. Use evaluateResultTool and extractLearningsTool
  4. **STOP after Phase 2** (no infinite loops)

**Tools**: 
- `webSearchTool`
- `evaluateResultTool`
- `extractLearningsTool`

**Output Structure**:
```typescript
{
  queries: string[],              // All search queries used
  searchResults: Array<{          // Relevant search results
    title: string,
    url: string,
    relevance: string
  }>,
  learnings: Array<{              // Extracted learnings
    learning: string,
    followUpQuestions: string[],
    source: string
  }>,
  completedQueries: string[],     // Track what was searched
  phase?: string                  // Current phase
}
```

---

#### 2. Web Summarization Agent (Supporting)
**File**: `src/mastra/agents/webSummarizationAgent.ts`

**Model**: `openai.chat('gpt-4.1-mini')` (efficient model)

**Role**: Condense web content by 80-95% while preserving key information

**Called by**: `webSearchTool`

**Summary Structure**:
- **Main Topic**: What the content is about
- **Key Insights**: 3-5 most important findings
- **Supporting Details**: Specific examples or evidence
- **Context**: Source, date, author, relevance

**Guidelines**:
- Target 200-500 words
- Maintain factual accuracy
- Focus on information density
- Preserve technical terms

---

#### 3. Evaluation Agent (Supporting)
**File**: `src/mastra/agents/evaluationAgent.ts`

**Model**: `openai.chat('gpt-4.1')`

**Role**: Judge if search results are relevant to research query

**Called by**: `evaluateResultTool`

**Evaluation Criteria**:
- Does content directly relate to query topic?
- Does it provide useful information?
- Is the source credible and authoritative?
- Is information current and accurate?

**Output**:
```typescript
{
  isRelevant: boolean,
  reason: string
}
```

---

#### 4. Learning Extraction Agent (Supporting)
**File**: `src/mastra/agents/learningExtractionAgent.ts`

**Model**: `openai.chat('gpt-4.1')`

**Role**: Extract key insights and generate 1 follow-up question

**Called by**: `extractLearningsTool`

**Focus**:
- Identify most valuable information from content
- Make learnings specific and actionable
- Generate focused follow-up questions for deeper understanding
- Consider original research query context

**Output**:
```typescript
{
  learning: string,
  followUpQuestions: string[]  // Max 1 question
}
```

---

#### 5. Report Agent (Final Stage)
**File**: `src/mastra/agents/reportAgent.ts`

**Model**: `openai.chat('gpt-4.1')`

**Role**: Synthesize research data into comprehensive, detailed report

**Called by**: `generateReportWorkflow` (after research approval)

**Style**:
- Highly detailed (user is an expert)
- Highly organized with clear structure
- Proactive and anticipatory
- Uses Markdown formatting
- Values good arguments over authorities
- Considers contrarian ideas and new technologies

---

### 🛠️ Tools

#### 1. webSearchTool
**File**: `src/mastra/tools/webSearchTool.ts`

**ID**: `web-search`

**Description**: Search the web for information on a specific query and return summarized content

**Input Schema**:
```typescript
{
  query: string  // The search query to run
}
```

**Process**:
1. Calls Exa API for web search
   - `livecrawl: 'always'` (get fresh content)
   - `numResults: 2` (retrieve 2 results)
2. For each result:
   - Skip if content < 100 characters
   - Call Web Summarization Agent to condense content
   - Fallback to truncated content if summarization fails
3. Return processed results with summaries

**Output**:
```typescript
{
  results: Array<{
    title: string,
    url: string,
    content: string  // Summarized content
  }>,
  error?: string
}
```

**Dependencies**:
- Exa API (requires `EXA_API_KEY` environment variable)
- Web Summarization Agent

---

#### 2. evaluateResultTool
**File**: `src/mastra/tools/evaluateResultTool.ts`

**ID**: `evaluate-result`

**Description**: Evaluate if a search result is relevant to the research query

**Input Schema**:
```typescript
{
  query: string,           // Original research query
  result: {                // Search result to evaluate
    title: string,
    url: string,
    content: string
  },
  existingUrls?: string[]  // URLs already processed (optional)
}
```

**Process**:
1. Check if URL already processed (if `existingUrls` provided)
2. If new URL, delegate to Evaluation Agent for assessment
3. Return relevance evaluation

**Output**:
```typescript
{
  isRelevant: boolean,
  reason: string
}
```

**Dependencies**:
- Evaluation Agent

---

#### 3. extractLearningsTool
**File**: `src/mastra/tools/extractLearningsTool.ts`

**ID**: `extract-learnings`

**Description**: Extract key learnings and follow-up questions from a search result

**Input Schema**:
```typescript
{
  query: string,    // Original research query
  result: {         // Search result to process
    title: string,
    url: string,
    content: string
  }
}
```

**Process**:
1. Delegate to Learning Extraction Agent
2. Extract key learning from content (up to 1500 chars)
3. Generate up to 1 follow-up question

**Output**:
```typescript
{
  learning: string,
  followUpQuestions: string[]  // Max 1 question
}
```

**Dependencies**:
- Learning Extraction Agent

---

## Data Flow Sequence

```mermaid
sequenceDiagram
    participant User
    participant Workflow as Research Workflow
    participant ResAgent as Research Agent
    participant WebTool as Web Search Tool
    participant ExaAPI as Exa API
    participant SumAgent as Summarization Agent
    participant EvalTool as Evaluate Tool
    participant EvalAgent as Evaluation Agent
    participant LearnTool as Extract Learnings Tool
    participant LearnAgent as Learning Agent
    
    User->>Workflow: Start research
    Workflow->>User: What to research?
    User->>Workflow: "Latest in quantum computing"
    
    Workflow->>ResAgent: Execute research
    
    rect rgb(240, 240, 255)
        Note over ResAgent: PHASE 1 - Initial Research
        ResAgent->>WebTool: Search "quantum computing breakthroughs 2024"
        WebTool->>ExaAPI: Perform web search (2 results)
        ExaAPI-->>WebTool: Raw results with content
        
        loop For each result
            WebTool->>SumAgent: Summarize content
            SumAgent-->>WebTool: Condensed summary (80-95% reduction)
        end
        
        WebTool-->>ResAgent: Processed results
        
        ResAgent->>EvalTool: Is result relevant?
        EvalTool->>EvalAgent: Evaluate relevance
        EvalAgent-->>EvalTool: {isRelevant: true, reason: "..."}
        EvalTool-->>ResAgent: Evaluation result
        
        ResAgent->>LearnTool: Extract learnings
        LearnTool->>LearnAgent: Analyze & extract
        LearnAgent-->>LearnTool: {learning: "...", followUpQuestions: ["..."]}
        LearnTool-->>ResAgent: Learning + follow-up question
    end
    
    rect rgb(255, 240, 240)
        Note over ResAgent: PHASE 2 - Follow-up Research
        ResAgent->>WebTool: Search follow-up questions
        Note over ResAgent,LearnAgent: Repeat evaluation & extraction process
        ResAgent->>ResAgent: STOP after Phase 2 complete
    end
    
    ResAgent-->>Workflow: Research data (JSON format)
    Workflow->>User: Is this research sufficient? [y/n]
    
    alt User approves
        User->>Workflow: Yes
        Workflow->>Workflow: Call Report Agent
        Workflow-->>User: Final comprehensive report
    else User rejects
        User->>Workflow: No
        Workflow->>Workflow: Loop back to research
    end
```

---

## Key Design Patterns

### 1. Agent Delegation Pattern
The Research Agent doesn't do everything itself. It delegates specialized tasks to focused agents:
- **Web content summarization** → Web Summarization Agent
- **Relevance evaluation** → Evaluation Agent
- **Learning extraction** → Learning Extraction Agent
- **Report generation** → Report Agent

This creates a clear separation of concerns and allows each agent to be optimized for its specific task.

### 2. Token Optimization Strategy
Web content can be extremely long. The Web Summarization Agent reduces token usage by 80-95%, making the system:
- More cost-efficient
- Faster to process
- Able to handle more sources within context limits

### 3. Human-in-the-Loop (HITL)
The workflow suspends at key decision points:
- **Query input**: User defines what to research
- **Approval gate**: User validates if research is sufficient

This keeps humans in control while letting AI do the heavy lifting.

### 4. Bounded Execution
Research explicitly stops after Phase 2 to prevent:
- Infinite loops
- Runaway costs
- Scope creep

The agent instructions clearly state: "STOP after Phase 2 - do NOT search additional follow-up questions from Phase 2 results"

### 5. Error Resilience
Every component has fallback behavior:
- If web search fails → return empty results
- If summarization fails → use truncated original content
- If evaluation fails → mark as not relevant
- If learning extraction fails → return placeholder
- If entire research fails → use agent's knowledge

### 6. Structured Output with Zod
All agent outputs use structured schemas validated with Zod, ensuring:
- Type safety
- Predictable outputs
- Easy integration between components

---

## Tech Stack

| Component | Technology | Version |
|-----------|-----------|---------|
| Framework | Mastra | latest |
| LLM SDK | AI SDK | v5 (ai ^5.0.36) |
| LLM Provider | OpenAI | via @ai-sdk/openai ^2.0.13 |
| Search API | Exa | via exa-js ^1.8.27 |
| Storage | LibSQL | via @mastra/libsql latest |
| Schema Validation | Zod | ^3.25.76 |
| Runtime | Node.js | ≥20.9.0 |
| Language | TypeScript | ^5.8.3 |

---

## Environment Variables

```bash
# Required
EXA_API_KEY=your_exa_api_key_here
OPENAI_API_KEY=your_openai_api_key_here

# Optional (set by Mastra)
DATABASE_URL=file:../mastra.db
```

---

## File Structure

```
src/mastra/
├── agents/
│   ├── researchAgent.ts              # Primary orchestrator (gpt-4o)
│   ├── webSummarizationAgent.ts      # Content condenser (gpt-4.1-mini)
│   ├── evaluationAgent.ts            # Relevance judge (gpt-4.1)
│   ├── learningExtractionAgent.ts    # Insight extractor (gpt-4.1)
│   └── reportAgent.ts                # Report generator (gpt-4.1)
├── tools/
│   ├── webSearchTool.ts              # Exa API + summarization
│   ├── evaluateResultTool.ts         # Relevance evaluation
│   └── extractLearningsTool.ts       # Learning extraction
├── workflows/
│   ├── researchWorkflow.ts           # 3-step research process
│   └── generateReportWorkflow.ts     # Research loop + report
└── index.ts                          # Mastra instance config
```

---

## Usage Examples

### Starting a Research Session

```typescript
// The workflow suspends and asks for input
const result = await mastra.workflows.researchWorkflow.execute({});

// Resume with user query
await result.resume({ query: "Latest developments in quantum computing" });

// After research completes, approve or reject
await result.resume({ approved: true });
```

### Complete Report Generation

```typescript
// Runs research loop until approved, then generates report
const result = await mastra.workflows.generateReportWorkflow.execute({});

// Provide initial query
await result.resume({ query: "AI agent frameworks comparison" });

// Approve research when satisfied
await result.resume({ approved: true });

// Get final report
console.log(result.output.report);
```

---

## Performance Characteristics

### Token Usage
- **Without summarization**: ~50,000+ tokens per research session
- **With summarization**: ~5,000-10,000 tokens per research session
- **Reduction**: 80-95% token savings

### Timing
- Phase 1 (2 queries): ~30-60 seconds
- Phase 2 (follow-ups): ~20-40 seconds
- Report generation: ~15-30 seconds
- **Total**: ~1-2 minutes per complete research cycle

### Cost Optimization
Using different models strategically:
- **gpt-4o** (expensive): Only for complex orchestration
- **gpt-4.1-mini** (cheap): For high-volume summarization
- **gpt-4.1** (balanced): For evaluation and extraction

---

## Extension Points

### Adding New Tools
```typescript
// In researchAgent.ts
tools: {
  webSearchTool,
  evaluateResultTool,
  extractLearningsTool,
  yourNewTool,  // Add here
}
```

### Adding New Agents
```typescript
// In index.ts
agents: {
  researchAgent,
  reportAgent,
  yourNewAgent,  // Register here
}
```

### Modifying Research Phases
Edit the Research Agent's instructions to add Phase 3, change query counts, etc.

### Custom Workflow Steps
Add new steps to workflows using `createStep()` and chain them with `.then()`.

---

## Troubleshooting

### AI SDK v4 vs v5 Compatibility Error

**Error**: `Agent is using AI SDK v4 model which is not compatible with stream()`

**Solution**: Ensure you're using AI SDK v5:
```json
{
  "ai": "^5.0.36",
  "@ai-sdk/openai": "^2.0.13"
}
```

And use `.chat()` syntax:
```typescript
const model = openai.chat('gpt-4o');  // ✅ Correct
const model = openai('gpt-4o');       // ❌ Old v4 syntax
```

### Exa API Errors

**Error**: `Missing API key`

**Solution**: Set `EXA_API_KEY` in your environment or `.env` file

### Workflow Suspension Issues

If workflow suspends unexpectedly, check:
1. Is `resumeData` being passed correctly?
2. Is the suspension schema matching the resume data?
3. Are you calling `.resume()` on the workflow result?

---

## Contributing

When modifying this system:

1. **Update this document** if you change architecture
2. **Follow the delegation pattern** - don't make one agent do everything
3. **Add error handling** to all new components
4. **Test with token limits** in mind
5. **Document your reasoning** in code comments

---

## License

Apache-2.0

---

**Last Updated**: October 14, 2025
