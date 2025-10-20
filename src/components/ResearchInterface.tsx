'use client';

import React from 'react';
import { useRegisterState, useRegisterFrontendTool } from 'cedar-os';
import { z } from 'zod';
import ReactMarkdown from 'react-markdown';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, Circle, XCircle, ChevronRight, ChevronLeft } from 'lucide-react';

// ============================================
// TYPES
// ============================================

type ResearchPhase = 'idle' | 'initial-research' | 'follow-up-research' | 'generating-report' | 'complete';

interface QueryStatus {
  query: string;
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
  timestamp?: string;
  resultCount?: number;
}

interface ResearchTreeNode {
  id: string;
  label: string;
  type: 'root' | 'query' | 'result' | 'learning';
  status?: 'pending' | 'active' | 'completed' | 'failed';
  children?: string[];
  data?: any;
}

interface ResearchResult {
  title: string;
  url: string;
  content: string;
  relevance?: string;
}

interface Learning {
  learning: string;
  source: string;
  followUpQuestions?: string[];
}

interface FinalReport {
  report: string;
  metadata?: {
    totalQueries: number;
    totalResults: number;
    totalLearnings: number;
    startTime: string;
    endTime: string;
  };
}

// ============================================
// MAIN COMPONENT
// ============================================

export function ResearchInterface() {
  // ============================================
  // STATE REGISTRATIONS
  // ============================================

  // Research Phase State
  const [researchPhase, setResearchPhase] = React.useState<{
    phase: ResearchPhase;
    message?: string;
  }>({ phase: 'idle' });

  useRegisterState({
    key: 'researchPhase',
    description: 'Current research phase and status message',
    value: researchPhase,
    setValue: setResearchPhase,
    stateSetters: {
      updatePhase: {
        name: 'updatePhase',
        description: 'Update the current research phase',
        argsSchema: z.object({
          phase: z.enum(['idle', 'initial-research', 'follow-up-research', 'generating-report', 'complete']),
          message: z.string().optional(),
        }),
        execute: (currentState, setValue, args) => {
          console.log('[STATE SETTER] updatePhase:', args);
          setValue({ phase: args.phase, message: args.message });
        },
      },
    },
  });

  // Research Queries State
  const [researchQueries, setResearchQueries] = React.useState<QueryStatus[]>([]);

  useRegisterState({
    key: 'researchQueries',
    description: 'List of research queries with their statuses',
    value: researchQueries,
    setValue: setResearchQueries,
    stateSetters: {
      addQuery: {
        name: 'addQuery',
        description: 'Add a new query to the research queue',
        argsSchema: z.object({
          query: z.string(),
          phase: z.string().optional(),
        }),
        execute: (currentState, setValue, args) => {
          console.log('[STATE SETTER] addQuery:', args);
          const newQuery: QueryStatus = {
            query: args.query,
            status: 'pending',
            timestamp: new Date().toISOString(),
          };
          setValue([...currentState, newQuery]);
        },
      },
      updateQueryStatus: {
        name: 'updateQueryStatus',
        description: 'Update the status of a specific query',
        argsSchema: z.object({
          query: z.string(),
          status: z.enum(['pending', 'in-progress', 'completed', 'failed']),
          resultCount: z.number().optional(),
        }),
        execute: (currentState, setValue, args) => {
          console.log('[STATE SETTER] updateQueryStatus:', args);
          const updated = currentState.map((q) =>
            q.query === args.query
              ? { ...q, status: args.status, resultCount: args.resultCount }
              : q
          );
          setValue(updated);
        },
      },
    },
  });

  // Research Tree State
  const [researchTree, setResearchTree] = React.useState<{
    nodes: ResearchTreeNode[];
    rootId?: string;
  }>({ nodes: [] });

  useRegisterState({
    key: 'researchTree',
    description: 'Hierarchical tree structure of research progress',
    value: researchTree,
    setValue: setResearchTree,
    stateSetters: {
      updateTree: {
        name: 'updateTree',
        description: 'Update the research tree with new nodes',
        argsSchema: z.object({
          nodes: z.array(z.any()),
          rootId: z.string().optional(),
        }),
        execute: (currentState, setValue, args) => {
          console.log('[STATE SETTER] updateTree:', args);
          setValue({ nodes: args.nodes, rootId: args.rootId });
        },
      },
    },
  });

  // Research Results State
  const [researchResults, setResearchResults] = React.useState<ResearchResult[]>([]);

  useRegisterState({
    key: 'researchResults',
    description: 'Collection of research results and sources',
    value: researchResults,
    setValue: setResearchResults,
    stateSetters: {
      addResult: {
        name: 'addResult',
        description: 'Add a new research result to the collection',
        argsSchema: z.object({
          result: z.object({
            title: z.string(),
            url: z.string(),
            content: z.string(),
            relevance: z.string().optional(),
          }),
          queryId: z.string().optional(),
        }),
        execute: (currentState, setValue, args) => {
          console.log('[STATE SETTER] addResult:', args);
          setValue([...currentState, args.result]);
        },
      },
    },
  });

  // Research Learnings State
  const [researchLearnings, setResearchLearnings] = React.useState<Learning[]>([]);

  useRegisterState({
    key: 'researchLearnings',
    description: 'Collection of key learnings and insights',
    value: researchLearnings,
    setValue: setResearchLearnings,
    stateSetters: {
      addLearning: {
        name: 'addLearning',
        description: 'Add a new learning/insight to the collection',
        argsSchema: z.object({
          learning: z.object({
            learning: z.string(),
            source: z.string(),
            followUpQuestions: z.array(z.string()).optional(),
          }),
          queryId: z.string().optional(),
        }),
        execute: (currentState, setValue, args) => {
          console.log('[STATE SETTER] addLearning:', args);
          setValue([...currentState, args.learning]);
        },
      },
    },
  });

  // Final Report State
  const [finalReport, setFinalReport] = React.useState<FinalReport | null>(null);

  useRegisterState({
    key: 'finalReport',
    description: 'Final research report with metadata',
    value: finalReport,
    setValue: setFinalReport,
    stateSetters: {
      setReport: {
        name: 'setReport',
        description: 'Set the final research report',
        argsSchema: z.object({
          report: z.string(),
          metadata: z.object({
            totalQueries: z.number(),
            totalResults: z.number(),
            totalLearnings: z.number(),
            startTime: z.string(),
            endTime: z.string(),
          }).optional(),
        }),
        execute: (currentState, setValue, args) => {
          console.log('[STATE SETTER] setReport:', args);
          setValue(args as FinalReport);
        },
      },
    },
  });

  // ============================================
  // FRONTEND TOOLS
  // ============================================

  useRegisterFrontendTool({
    name: 'clearResearchData',
    description: 'Clear all research data and reset to initial state',
    argsSchema: z.object({}),
    execute: async () => {
      console.log('[FRONTEND TOOL] clearResearchData');
      setResearchPhase({ phase: 'idle' });
      setResearchQueries([]);
      setResearchTree({ nodes: [] });
      setResearchResults([]);
      setResearchLearnings([]);
      setFinalReport(null);
    },
  });

  useRegisterFrontendTool({
    name: 'expandTreeNode',
    description: 'Expand a tree node to show its children',
    argsSchema: z.object({
      nodeId: z.string(),
    }),
    execute: async (args) => {
      console.log('[FRONTEND TOOL] expandTreeNode:', args);
      // Tree expansion logic would go here
    },
  });

  // ============================================
  // RENDER HELPERS
  // ============================================

  const getPhaseDisplay = (phase: ResearchPhase) => {
    switch (phase) {
      case 'idle':
        return { label: 'Ready', color: 'bg-gray-500' };
      case 'initial-research':
        return { label: 'Initial Research', color: 'bg-blue-500' };
      case 'follow-up-research':
        return { label: 'Follow-up Research', color: 'bg-purple-500' };
      case 'generating-report':
        return { label: 'Generating Report', color: 'bg-amber-500' };
      case 'complete':
        return { label: 'Complete', color: 'bg-green-500' };
    }
  };

  const getStatusIcon = (status: QueryStatus['status']) => {
    switch (status) {
      case 'pending':
        return <Circle className="h-4 w-4 text-gray-400" />;
      case 'in-progress':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const phaseDisplay = getPhaseDisplay(researchPhase.phase);
  const completedQueries = researchQueries.filter((q) => q.status === 'completed').length;

  // Selected source for detailed view
  const [selectedSourceIndex, setSelectedSourceIndex] = React.useState(0);
  
  // Get learnings associated with the selected source
  const selectedSource = researchResults[selectedSourceIndex];
  const associatedLearnings = selectedSource
    ? researchLearnings.filter((l) => l.source === selectedSource.url)
    : [];

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Header with Phase Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Deep Research</CardTitle>
            <Badge className={phaseDisplay.color}>{phaseDisplay.label}</Badge>
          </div>
          {researchPhase.message && (
            <p className="text-sm text-muted-foreground">{researchPhase.message}</p>
          )}
        </CardHeader>
      </Card>

      {/* Research Progress Section */}
      {researchPhase.phase !== 'idle' && researchQueries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Research Progress</span>
              <span className="text-sm font-normal text-muted-foreground">
                {completedQueries} / {researchQueries.length} queries completed
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {researchQueries.map((query, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  {getStatusIcon(query.status)}
                  <div className="flex-1">
                    <p className="font-medium">{query.query}</p>
                    {query.resultCount !== undefined && (
                      <p className="text-sm text-muted-foreground">
                        {query.resultCount} results found
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Research Tree Visualization */}
      {researchTree.nodes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Research Structure</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {researchTree.nodes.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center gap-2 rounded-lg border p-3"
                >
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{node.label}</p>
                    <p className="text-xs text-muted-foreground">{node.type}</p>
                  </div>
                  {node.status && (
                    <Badge variant="outline" className="ml-auto">
                      {node.status}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Research Results - Single Source View */}
      {researchResults.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Research Sources</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedSourceIndex(Math.max(0, selectedSourceIndex - 1))}
                  disabled={selectedSourceIndex === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground">
                  {selectedSourceIndex + 1} / {researchResults.length}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedSourceIndex(Math.min(researchResults.length - 1, selectedSourceIndex + 1))}
                  disabled={selectedSourceIndex === researchResults.length - 1}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-[300px_1fr]">
              {/* Source List Sidebar */}
              <div className="space-y-2">
                <h3 className="mb-3 text-sm font-semibold text-muted-foreground">
                  All Sources ({researchResults.length})
                </h3>
                <div className="space-y-2">
                  {researchResults.map((result, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedSourceIndex(idx)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 ${
                        selectedSourceIndex === idx ? 'border-primary bg-muted' : ''
                      }`}
                    >
                      <p className="text-sm font-medium line-clamp-2">{result.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{result.url}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Source Details */}
              {selectedSource && (
                <div className="space-y-4">
                  <div className="rounded-lg border p-6">
                    <div className="mb-4 flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="mb-2 text-xl font-semibold">{selectedSource.title}</h3>
                        <a
                          href={selectedSource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline"
                        >
                          {selectedSource.url}
                        </a>
                      </div>
                      {selectedSource.relevance && (
                        <Badge variant="secondary">{selectedSource.relevance}</Badge>
                      )}
                    </div>
                    
                    {/* Markdown Content */}
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      <ReactMarkdown>{selectedSource.content}</ReactMarkdown>
                    </div>
                  </div>

                  {/* Associated Key Findings */}
                  {associatedLearnings.length > 0 && (
                    <div className="rounded-lg border-l-4 border-purple-500 bg-muted/50 p-4">
                      <h4 className="mb-3 font-semibold">Key Findings from This Source</h4>
                      <div className="space-y-3">
                        {associatedLearnings.map((learning, idx) => (
                          <div key={idx} className="border-b border-border pb-3 last:border-0 last:pb-0">
                            <div className="prose prose-sm max-w-none dark:prose-invert">
                              <ReactMarkdown>{learning.learning}</ReactMarkdown>
                            </div>
                            {learning.followUpQuestions && learning.followUpQuestions.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs font-semibold text-muted-foreground">Follow-up questions:</p>
                                <ul className="mt-1 space-y-1">
                                  {learning.followUpQuestions.map((q, qIdx) => (
                                    <li key={qIdx} className="text-xs text-muted-foreground">• {q}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Research Report */}
      {finalReport && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Research Report</CardTitle>
              <Button variant="outline" size="sm">
                Export Report
              </Button>
            </div>
            {finalReport.metadata && (
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span>{finalReport.metadata.totalQueries} queries</span>
                <span>{finalReport.metadata.totalResults} sources</span>
                <span>{finalReport.metadata.totalLearnings} insights</span>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown>{finalReport.report}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Idle State Message */}
      {researchPhase.phase === 'idle' && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-lg text-muted-foreground">
              Click the chat icon and ask me to research a topic to get started!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
