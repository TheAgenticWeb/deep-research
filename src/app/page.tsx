"use client";

import { SidePanelCedarChat } from '@/cedar/components/chatComponents/SidePanelCedarChat';
import { DebuggerPanel } from '@/cedar/components/debugger';
import { ResearchInterface } from '@/components/ResearchInterface';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto py-8">
        <ResearchInterface />
      </div>
      <DebuggerPanel />
      <SidePanelCedarChat />
    </div>
  );
}
