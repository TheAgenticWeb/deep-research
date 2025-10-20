import React from "react";
import { createMessageRenderer, CustomMastraMessage } from "cedar-os";

// Define message types for Mastra streaming events
type ToolCallMessage = CustomMastraMessage<"tool-call">;
type ToolResultMessage = CustomMastraMessage<"tool-result">;
type ResearchProgressMessage = CustomMastraMessage<"research-progress">;
type ResearchResultsMessage = CustomMastraMessage<"research-results">;

/**
 * Custom renderer for tool call events
 * Shows when the agent is calling a tool
 */
export const ToolCallRenderer = createMessageRenderer<ToolCallMessage>({
  type: "tool-call",
  namespace: "mastra",
  render: (message) => {
    const toolName = message.payload?.toolName || "Unknown Tool";
    const args = message.payload?.args;

    return (
      <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-950">
        <span className="text-lg">🔧</span>
        <div className="flex-1">
          <div className="font-semibold text-blue-900 dark:text-blue-100">
            Calling: {toolName}
          </div>
          {args && (
            <div className="mt-1 text-xs text-blue-700 dark:text-blue-300">
              <pre className="overflow-x-auto">{JSON.stringify(args, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    );
  },
  validateMessage: (msg): msg is ToolCallMessage => {
    return msg.type === "tool-call" && "payload" in msg;
  },
});

/**
 * Custom renderer for tool result events
 * Shows the result of a tool call
 */
export const ToolResultRenderer = createMessageRenderer<ToolResultMessage>({
  type: "tool-result",
  namespace: "mastra",
  render: (message) => {
    const toolName = message.payload?.toolName || "Unknown Tool";
    const result = message.payload?.result;
    const isError = message.payload?.isError;

    return (
      <div
        className={`flex items-start gap-3 rounded-lg border p-3 ${
          isError
            ? "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950"
            : "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950"
        }`}
      >
        <span className="text-lg">{isError ? "❌" : "✅"}</span>
        <div className="flex-1">
          <div
            className={`font-semibold ${
              isError
                ? "text-red-900 dark:text-red-100"
                : "text-green-900 dark:text-green-100"
            }`}
          >
            {toolName} {isError ? "failed" : "completed"}
          </div>
          {result && (
            <div
              className={`mt-1 text-xs ${
                isError
                  ? "text-red-700 dark:text-red-300"
                  : "text-green-700 dark:text-green-300"
              }`}
            >
              <pre className="overflow-x-auto">{JSON.stringify(result, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    );
  },
  validateMessage: (msg): msg is ToolResultMessage => {
    return msg.type === "tool-result" && "payload" in msg;
  },
});

/**
 * Custom renderer for research progress events
 * Shows which queries are being executed during research
 */
export const ResearchProgressRenderer = createMessageRenderer<ResearchProgressMessage>({
  type: "research-progress",
  namespace: "mastra",
  render: (message) => {
    const queries = message.payload?.queries || [];
    const completedQueries = message.payload?.completedQueries || [];
    const phase = message.payload?.phase || "initial";

    const [isExpanded, setIsExpanded] = React.useState(true);

    return (
      <div className="rounded-lg border border-purple-200 bg-purple-50 dark:border-purple-800 dark:bg-purple-950">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full p-4 text-left transition-colors hover:bg-purple-100 dark:hover:bg-purple-900"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">🔍</span>
              <div className="font-semibold text-purple-900 dark:text-purple-100">
                Research in Progress ({phase} phase)
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-xs text-purple-600 dark:text-purple-400">
                {completedQueries.length} / {queries.length}
              </div>
              <span className="text-purple-600 dark:text-purple-400">
                {isExpanded ? "▼" : "▶"}
              </span>
            </div>
          </div>
        </button>
        
        {isExpanded && queries.length > 0 && (
          <div className="space-y-2 px-4 pb-4">
            <div className="text-sm font-medium text-purple-800 dark:text-purple-200">
              Executing Queries:
            </div>
            {queries.map((query: string, idx: number) => (
              <div
                key={idx}
                className={`flex items-start gap-2 rounded-md p-2 text-sm ${
                  completedQueries.includes(query)
                    ? "bg-purple-100 dark:bg-purple-900"
                    : "bg-white dark:bg-purple-950"
                }`}
              >
                <span className="text-base">
                  {completedQueries.includes(query) ? "✓" : "⏳"}
                </span>
                <span className="text-purple-700 dark:text-purple-300">{query}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  },
  validateMessage: (msg): msg is ResearchProgressMessage => {
    return msg.type === "research-progress" && "payload" in msg;
  },
});

/**
 * Custom renderer for research results
 * Shows findings, sources, and learnings from research
 */
export const ResearchResultsRenderer = createMessageRenderer<ResearchResultsMessage>({
  type: "research-results",
  namespace: "mastra",
  render: (message) => {
    const researchData = message.payload?.researchData;
    const approved = message.payload?.approved;
    
    if (!researchData) return null;

    const { searchResults = [], learnings = [], queries = [] } = researchData;

    return (
      <div className="space-y-4 rounded-lg border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-950">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <div className="font-semibold text-indigo-900 dark:text-indigo-100">
            Research Results
          </div>
          {approved !== undefined && (
            <span className={`ml-auto rounded-full px-2 py-1 text-xs font-medium ${
              approved
                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
            }`}>
              {approved ? "Approved" : "Needs Review"}
            </span>
          )}
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div>
            <div className="mb-2 text-sm font-medium text-indigo-800 dark:text-indigo-200">
              Sources Found ({searchResults.length}):
            </div>
            <div className="space-y-2">
              {searchResults.slice(0, 5).map((result: any, idx: number) => (
                <a
                  key={idx}
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-md bg-white p-2 text-sm transition-colors hover:bg-indigo-100 dark:bg-indigo-900 dark:hover:bg-indigo-800"
                >
                  <div className="font-medium text-indigo-900 dark:text-indigo-100">
                    {result.title}
                  </div>
                  <div className="text-xs text-indigo-600 dark:text-indigo-400">
                    {result.url}
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Key Learnings */}
        {learnings.length > 0 && (
          <div>
            <div className="mb-2 text-sm font-medium text-indigo-800 dark:text-indigo-200">
              Key Findings ({learnings.length}):
            </div>
            <div className="space-y-3">
              {learnings.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-md bg-white p-3 dark:bg-indigo-900"
                >
                  <div className="mb-1 text-sm text-indigo-900 dark:text-indigo-100">
                    {item.learning}
                  </div>
                  {item.source && (
                    <div className="mt-2 text-xs text-indigo-600 dark:text-indigo-400">
                      Source: <a href={item.source} target="_blank" rel="noopener noreferrer" className="underline">{item.source}</a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  },
  validateMessage: (msg): msg is ResearchResultsMessage => {
    return msg.type === "research-results" && "payload" in msg;
  },
});

/**
 * Export all message renderers
 * These will be passed to CedarCopilot in the layout
 */
export const messageRenderers = [
  // ToolCallRenderer,
  // ToolResultRenderer,
  ResearchProgressRenderer,
  ResearchResultsRenderer,
];
