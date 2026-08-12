"use client";

import * as React from "react";
import {
  KeyRound,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import {
  FREE_MODELS,
  getAPIKey,
  getModel,
  setAPIKey,
  setModel,
  resetAllData,
} from "@/lib/storage";
import { testGeminiKey } from "@/lib/gemini";

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onDataReset?: () => void;
}

export function SettingsDialog({ open, onClose, onDataReset }: SettingsDialogProps) {
  const { toast } = useToast();
  const [key, setKey] = React.useState(() => getAPIKey());
  const [model, setModelState] = React.useState(() => getModel());
  const [showKey, setShowKey] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [status, setStatus] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = React.useState(false);

  const save = () => {
    setAPIKey(key.trim());
    setModel(model);
    toast("Settings saved", "success");
    onClose();
  };

  const test = async () => {
    if (!key.trim()) {
      setStatus({ ok: false, message: "Enter an API key first." });
      return;
    }
    setTesting(true);
    setStatus(null);
    const res = await testGeminiKey(key.trim(), model);
    setStatus(res);
    if (res.ok) toast("Connected to Gemini Free API", "success");
    else toast("Connection failed", "error");
    setTesting(false);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetAllData();
    setKey("");
    setStatus(null);
    setConfirmReset(false);
    toast("All app data cleared from this browser", "info");
    onDataReset?.();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Settings"
      description="Bring your own free Google Gemini API key. It is stored only in your browser's localStorage and never sent to any other server."
    >
      <div className="space-y-5">
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          100% Free — your key works on Gemini Free Tier. No account on this app,
          no billing, no server-side storage.
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="apikey">Gemini API Key</Label>
            <Badge variant="outline">Free Tier</Badge>
          </div>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="apikey"
              type={showKey ? "text" : "password"}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="AIza..."
              className="pl-9 pr-10 font-mono"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showKey ? "Hide API key" : "Show API key"}
            >
              {showKey ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Get a free key at{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline underline-offset-2"
            >
              Google AI Studio
            </a>{" "}
            (~15 requests/min free).
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="model">Model</Label>
          <select
            id="model"
            value={model}
            onChange={(e) => setModelState(e.target.value)}
            className="flex h-9 w-full appearance-none rounded-lg border border-input bg-muted/40 px-3 py-1 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {FREE_MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            gemini-1.5-flash is the recommended free model.
          </p>
        </div>

        {status && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs ${
              status.ok
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-destructive/40 bg-destructive/10 text-destructive"
            }`}
          >
            {status.message}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="outline" onClick={test} disabled={testing}>
            {testing && <Loader2 className="h-4 w-4 animate-spin" />}
            {testing ? "Testing…" : "Test API Connection"}
          </Button>
          <Button onClick={save}>Save Settings</Button>
        </div>

        <div className="border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Danger Zone
              </div>
              <p className="text-xs text-muted-foreground">
                Deletes the API key, drafts, saved prompts and chat history from
                this browser.
              </p>
            </div>
            <Button variant="destructive" onClick={handleReset}>
              {confirmReset ? "Click again to confirm" : "Reset App / Clear Data"}
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
