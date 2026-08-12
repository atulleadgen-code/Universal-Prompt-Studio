"use client";

import * as React from "react";
import { Check, Copy, Download, RefreshCw, Save } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { SaveDialog } from "@/components/save-dialog";
import { getSavedPrompts, saveSavedPrompts } from "@/lib/storage";

interface PromptOutputProps {
  title: string;
  prompt: string;
  mode: "quick" | "chat" | "canvas";
  /** Optional per-phase text (Phase 1..N). When present, sub-tabs render. */
  phaseTexts?: { label: string; text: string }[];
  onRegenerate?: () => void;
  canRegenerate?: boolean;
  className?: string;
  badges?: { label: string; variant?: "default" | "secondary" | "success" | "warning" }[];
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function PromptOutput({
  title,
  prompt,
  mode,
  phaseTexts,
  onRegenerate,
  canRegenerate = true,
  className,
  badges,
}: PromptOutputProps) {
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("full");

  const displayed =
    activeTab === "full" || !phaseTexts
      ? prompt
      : phaseTexts.find((p) => p.label === activeTab)?.text ?? prompt;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(displayed);
      setCopied(true);
      toast("Prompt copied to clipboard", "success");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("Could not access clipboard", "error");
    }
  };

  const exportJson = () => {
    downloadFile(
      `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.prompt.json`,
      JSON.stringify(
        {
          app: "Universal Prompt Studio",
          exportedAt: new Date().toISOString(),
          mode,
          title,
          prompt,
        },
        null,
        2,
      ),
      "application/json",
    );
    toast("Prompt exported to JSON", "success");
  };

  const handleSave = (saveTitle: string, tags: string[]) => {
    const prompts = getSavedPrompts();
    saveSavedPrompts([
      {
        id: crypto.randomUUID(),
        title: saveTitle,
        content: prompt,
        createdAt: new Date().toISOString(),
        mode,
        tags,
      },
      ...prompts,
    ]);
    toast("Saved to library", "success");
  };

  return (
    <div className={cn("flex flex-col rounded-xl border border-border bg-card", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold">{title}</h3>
          {badges?.map((b) => (
            <Badge key={b.label} variant={b.variant}>
              {b.label}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {canRegenerate && onRegenerate && (
            <Button variant="ghost" size="sm" onClick={onRegenerate}>
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setSaveOpen(true)}>
            <Save className="h-3.5 w-3.5" />
            Save to Library
          </Button>
          <Button variant="ghost" size="sm" onClick={exportJson}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button size="sm" onClick={copy}>
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>

      {phaseTexts && (
        <div className="flex flex-wrap gap-1 border-b border-border px-4 py-2">
          <button
            onClick={() => setActiveTab("full")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              activeTab === "full"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            Full
          </button>
          {phaseTexts.map((p) => (
            <button
              key={p.label}
              onClick={() => setActiveTab(p.label)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                activeTab === p.label
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-1 overflow-auto">
        <pre className="flex-1 whitespace-pre-wrap break-words p-4 font-mono text-[13px] leading-relaxed text-foreground/90">
          {displayed}
        </pre>
      </div>

      <SaveDialog
        key={saveOpen ? "open" : "closed"}
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        defaultTitle={title}
        mode={mode}
        onSave={handleSave}
      />
    </div>
  );
}
