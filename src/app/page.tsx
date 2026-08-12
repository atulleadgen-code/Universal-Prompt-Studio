"use client";

import * as React from "react";
import {
  FileText,
  Bot,
  LayoutGrid,
  Settings,
  Wand2,
  Library,
} from "lucide-react";
import { QuickForm } from "@/components/quick-form";
import { CoPilot } from "@/components/co-pilot";
import { CanvasBuilder } from "@/components/canvas-builder";
import { SettingsDialog } from "@/components/settings-dialog";
import { SavedLibrary } from "@/components/saved-library";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";

type Mode = "quick" | "chat" | "canvas" | "library";

const TABS: { id: Mode; label: string; icon: React.ReactNode; desc: string }[] =
  [
    {
      id: "quick",
      label: "Quick Form",
      icon: <FileText className="h-4 w-4" />,
      desc: "Fill a form — instant master prompt, 100% free, no API.",
    },
    {
      id: "chat",
      label: "AI Assistant",
      icon: <Bot className="h-4 w-4" />,
      desc: "Chat with the free Gemini Co-Pilot to craft your prompt.",
    },
    {
      id: "canvas",
      label: "Custom Canvas",
      icon: <LayoutGrid className="h-4 w-4" />,
      desc: "Drag-and-drop prompt blocks on a visual workflow canvas.",
    },
    {
      id: "library",
      label: "Library",
      icon: <Library className="h-4 w-4" />,
      desc: "Your saved prompts, backed up to JSON anytime.",
    },
  ];

export default function Home() {
  const [mode, setMode] = React.useState<Mode>("quick");
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [resetTick, setResetTick] = React.useState(0);

  const handleDataReset = () => {
    // Remount the active tab so it re-reads the emptied storage.
    setResetTick((t) => t + 1);
    setMode("quick");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg shadow-violet-500/25">
              <Wand2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight">
                Universal Prompt Studio
              </h1>
              <p className="text-xs text-muted-foreground">
                Zero-to-Enhanced AI Prompts · Phase 1 → Phase 4
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={() => setSettingsOpen(true)}>
            <Settings className="h-4 w-4" />
            Settings
          </Button>
        </div>
      </header>

      {/* Tab bar */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setMode(t.id)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all",
                  mode === t.id
                    ? "border-primary/50 bg-primary/10 shadow-sm"
                    : "border-border bg-card hover:bg-secondary/50",
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-lg",
                      mode === t.id
                        ? "bg-primary/20 text-primary"
                        : "bg-secondary text-muted-foreground",
                    )}
                  >
                    {t.icon}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-semibold",
                      mode === t.id && "text-primary",
                    )}
                  >
                    {t.label}
                  </span>
                </div>
                <span className="hidden text-xs text-muted-foreground sm:block">
                  {t.desc}
                </span>
              </button>
            ))}
          </div>

          <div className="h-0.5 w-full rounded-full bg-border/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all"
              style={{
                width:
                  mode === "quick"
                    ? "25%"
                    : mode === "chat"
                      ? "50%"
                      : mode === "canvas"
                        ? "75%"
                        : "100%",
              }}
            />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {mode === "quick" && <QuickForm key={`quick-${resetTick}`} />}
        {mode === "chat" && <CoPilot key={`chat-${resetTick}`} />}
        {mode === "canvas" && <CanvasBuilder key={`canvas-${resetTick}`} />}
        {mode === "library" && <SavedLibrary key={`library-${resetTick}`} />}
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-4 text-center text-xs text-muted-foreground sm:px-6">
        100% Free Stack — Next.js + Tailwind CSS on Vercel Hobby · Your own
        Google Gemini Free API key lives only in your browser (localStorage).
      </footer>

      <SettingsDialog
        key={settingsOpen ? "open" : "closed"}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onDataReset={handleDataReset}
      />
    </div>
  );
}
