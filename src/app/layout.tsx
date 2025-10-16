"use client";

import "./globals.css";
import { CedarCopilot } from "cedar-os";
import { messageRenderers } from "@/cedar/messageRenderers";
// import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <title>Deep Research Assistant</title>
        <meta
          name="description"
          content="AI-powered deep research assistant with interactive workflows"
        />
      </head>
      <body>
        <CedarCopilot
          userId={'Test User'}
          threadId={'Test Thread'}
          llmProvider={{
            provider: "mastra",
            baseURL: process.env.NEXT_PUBLIC_MASTRA_BASE_URL || "http://localhost:4111",
          }}
          messageRenderers={messageRenderers}
        >
          {children}
        </CedarCopilot>
      </body>
    </html>
  );
}
