# Main Agent Guide

## Overview

The `mainAgent` serves as the primary interface between users and the deep research system. It intelligently routes requests to workflows, tools, or provides direct responses.

## Capabilities

### 1. Workflow Orchestration

The agent can recommend which workflow to execute based on user intent:

- **Research Workflow**: For research-only requests
  - Example: "Research quantum computing"
  - Triggers: `researchWorkflow`

- **Report Generation Workflow**: For full report requests
  - Example: "Generate a report on climate change"
  - Triggers: `generateReportWorkflow`

### 2. Direct Tool Usage

The agent has access to individual tools for quick operations:

- `webSearchTool`: Quick web searches
- `evaluateResultTool`: Assess relevance of results
- `extractLearningsTool`: Extract insights from content

### 3. General Q&A

- Answer questions about the system
- Provide clarifications
- Offer guidance on how to use features

## Usage Examples

### Example 1: Research Request
```
User: "Research the latest developments in AI agents"
Agent: "I'll start the research workflow for you. This will perform a systematic two-phase research process on: latest developments in AI agents"
USE_WORKFLOW: researchWorkflow
```

### Example 2: Report Generation
```
User: "Create a comprehensive report on blockchain technology"
Agent: "I'll start the report generation workflow. This will research the topic and generate a comprehensive report on: blockchain technology"
USE_WORKFLOW: generateReportWorkflow
```

### Example 3: Quick Search
```
User: "What's the latest on GPT-5?"
Agent: [Uses webSearchTool directly and returns results]
```

### Example 4: General Question
```
User: "How does the research system work?"
Agent: [Provides explanation using its knowledge]
```

## Integration

The `mainAgent` is registered in the Mastra instance and can be accessed via:

```typescript
const agent = mastra.getAgent('mainAgent');
const response = await agent.generate([
  {
    role: 'user',
    content: 'Your query here'
  }
]);
```

## Architecture

```
User Request
     ↓
Main Agent (Decision Layer)
     ↓
├── Workflow Router → researchWorkflow / generateReportWorkflow
├── Tool Executor → webSearchTool / evaluateResultTool / extractLearningsTool
└── Direct Response → General Q&A
```

## Key Features

- **Smart Routing**: Automatically determines the best approach for each request
- **Tool Access**: Can use individual tools for quick operations
- **Workflow Awareness**: Understands when to invoke complete workflows
- **Context Aware**: Asks for clarification when needed
- **Helpful**: Provides guidance and explanations

## Notes

- The agent cannot directly invoke workflows but will indicate which workflow should be run
- For ambiguous requests, the agent will ask clarifying questions
- The agent prioritizes using the appropriate level of resource (tool vs workflow) based on the request complexity
