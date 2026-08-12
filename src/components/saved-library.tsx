"use client";

import * as React from "react";
import {
  Library,
  Copy,
  Download,
  Trash2,
  Upload,
  FileText,
  Bot,
  LayoutGrid,
  Search,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { PromptOutput } from "@/components/prompt-output";
import {
  saveSavedPrompts,
  useSavedPrompts,
  type SavedPrompt,
} from "@/lib/storage";
import { cn } from "@/lib/cn";

const MODE_META: Record<SavedPrompt["mode"], { label: string; icon: React.ReactNode }> = {
  quick: { label: "Quick Form", icon: <FileText className="h-3.5 w-3.5" /> },
  chat: { label: "AI Assistant", icon: <Bot className="h-3.5 w-3.5" /> },
  canvas: { label: "Canvas", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
};

function downloadBackup(prompts: SavedPrompt[]) {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          app: "Universal Prompt Studio",
          exportedAt: new Date().toISOString(),
          prompts,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "universal-prompt-studio-backup.json";
  a.click();
  URL.revokeObjectURL(url);
}

const MODES: (SavedPrompt["mode"] | "all")[] = ["all", "quick", "chat", "canvas"];

export function SavedLibrary() {
  const { toast } = useToast();
  const prompts = useSavedPrompts();
  const [viewing, setViewing] = React.useState<SavedPrompt | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [modeFilter, setModeFilter] = React.useState<SavedPrompt["mode"] | "all">("all");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const filtered = prompts.filter((p) => {
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      (p.tags ?? []).some((t) => t.toLowerCase().includes(q));
    const matchMode = modeFilter === "all" || p.mode === modeFilter;
    return matchQuery && matchMode;
  });

  const remove = (id: string) => {
    const next = prompts.filter((p) => p.id !== id);
    saveSavedPrompts(next);
    toast("Prompt deleted", "info");
    if (viewing?.id === id) setViewing(null);
  };

  const copy = async (p: SavedPrompt) => {
    try {
      await navigator.clipboard.writeText(p.content);
      setCopiedId(p.id);
      setTimeout(() => setCopiedId(null), 1500);
      toast("Prompt copied to clipboard", "success");
    } catch {
      toast("Could not access clipboard", "error");
    }
  };

  const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming: SavedPrompt[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.prompts)
            ? parsed.prompts
            : [];
        const valid = incoming.filter(
          (p) => p && typeof p.title === "string" && typeof p.content === "string",
        );
        if (valid.length === 0) {
          toast("No valid prompts found in that file", "error");
          return;
        }
        const merged = [...valid, ...prompts];
        saveSavedPrompts(merged);
        toast(`Imported ${valid.length} prompt(s)`, "success");
      } catch {
        toast("Invalid JSON file", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Prompt Library</h2>
          <p className="text-sm text-muted-foreground">
            Saved locally in your browser. Back them up regularly — clearing
            browser storage deletes them.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            Import JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={importJson}
          />
          <Button
            variant="outline"
            onClick={() => downloadBackup(prompts)}
            disabled={prompts.length === 0}
          >
            <Download className="h-4 w-4" />
            Export All to JSON
          </Button>
        </div>
      </div>

      {/* Search + filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, content or tag…"
            className="pl-9"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex gap-1">
          {MODES.map((m) => (
            <button
              key={m}
              onClick={() => setModeFilter(m)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors capitalize",
                modeFilter === m
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground",
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {prompts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center border-dashed p-12 text-center">
          <Library className="h-10 w-10 text-muted-foreground/50" />
          <h3 className="mt-3 text-sm font-semibold">Nothing saved yet</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Generate a prompt in any mode and click &quot;Save to Library&quot;
            — it will appear here.
          </p>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center border-dashed p-12 text-center">
          <Search className="h-10 w-10 text-muted-foreground/50" />
          <h3 className="mt-3 text-sm font-semibold">No matches</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search term or filter.
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((p) => (
            <Card key={p.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    {MODE_META[p.mode].icon}
                    <span className="line-clamp-1">{p.title}</span>
                  </CardTitle>
                  <Badge variant="outline">{MODE_META[p.mode].label}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(p.createdAt).toLocaleString()}
                </p>
                {p.tags && p.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {p.tags.map((t) => (
                      <Badge key={t} variant="secondary">
                        #{t}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <p className="line-clamp-4 flex-1 whitespace-pre-wrap font-mono text-xs text-foreground/70">
                  {p.content}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setViewing(p)}>
                    View
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => copy(p)}>
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === p.id ? "Copied" : "Copy"}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => remove(p.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {viewing && (
        <PromptOutput
          title={viewing.title}
          prompt={viewing.content}
          mode={viewing.mode}
          className="min-h-[400px]"
          canRegenerate={false}
        />
      )}
    </div>
  );
}
