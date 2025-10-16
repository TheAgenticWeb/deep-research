"use client";

import { SidePanelCedarChat } from '@/cedar/components/chatComponents/SidePanelCedarChat';
import { DebuggerPanel } from '@/cedar/components/debugger';



export default function Home() {
  return (
    <div>
      <div className="flex h-screen w-full items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="max-w-4xl px-8 text-center">
          <h1 className="mb-4 text-5xl font-bold text-gray-900 dark:text-white">
            Deep Research Assistant
          </h1>
          <p className="mb-8 text-xl text-gray-700 dark:text-gray-300">
            AI-powered research assistant with interactive workflows. Ask me to research any topic
            and I'll explore, evaluate, and generate comprehensive reports.
          </p>
          <div className="rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
            <h2 className="mb-3 text-2xl font-semibold text-gray-800 dark:text-gray-200">
              How to use
            </h2>
            <ul className="space-y-2 text-left text-gray-600 dark:text-gray-400">
              <li className="flex items-start">
                <span className="mr-2">1.</span>
                <span>Click the chat icon to start a conversation</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">2.</span>
                <span>Ask me to research a topic (e.g., "Research quantum computing")</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">3.</span>
                <span>Review findings and approve or request more research</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">4.</span>
                <span>Get a comprehensive markdown report</span>
              </li>
            </ul>
          </div>
        </div>
      <DebuggerPanel />
      </div>
      <SidePanelCedarChat />
    </div>
  );
}
