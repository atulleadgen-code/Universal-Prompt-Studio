"use client";

import * as React from "react";
import { Zap, FilePlus2, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PromptOutput } from "@/components/prompt-output";
import { useToast } from "@/components/ui/toast";
import { generatePrompt, phaseToText } from "@/lib/promptEngine";
import {
  EMPTY_FORM,
  PROJECT_TYPES,
  TONES,
  type QuickFormData,
} from "@/lib/types";
import {
  getSavedDrafts,
  saveSavedDrafts,
  useSavedDrafts,
} from "@/lib/storage";

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function QuickForm() {
  const { toast } = useToast();
  const [form, setForm] = React.useState<QuickFormData>(EMPTY_FORM);
  const drafts = useSavedDrafts();
  const [showDrafts, setShowDrafts] = React.useState(true);

  // Pure-JS generation is synchronous → the preview updates on every keystroke.
  const result = React.useMemo(() => generatePrompt(form), [form]);

  const set =
    (k: keyof QuickFormData) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const saveDraft = () => {
    const current = getSavedDrafts();
    saveSavedDrafts([form, ...current]);
    toast("Draft saved in this browser", "success");
  };

  const loadDraft = (draft: QuickFormData) => {
    setForm(draft);
    toast("Draft loaded", "info");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Form */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              Quick Form — type and watch the live preview update
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Project name">
              <Input
                value={form.projectName}
                onChange={set("projectName")}
                placeholder="e.g. TaskFlow AI"
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Project type">
                <Select value={form.projectType} onChange={set("projectType")}>
                  <option value="">Select a type…</option>
                  {PROJECT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Parallel agents">
                <div className="relative">
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={form.agentCount}
                    onChange={set("agentCount")}
                    placeholder="3"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    agents
                  </span>
                </div>
              </Field>
            </div>

            <Field label="Raw idea / description">
              <Textarea
                value={form.description}
                onChange={set("description")}
                placeholder="Describe your idea in one or two sentences, as roughly as you like. Blanks become ____ placeholders automatically."
                rows={3}
              />
            </Field>

            <Field label="Target users">
              <Input
                value={form.targetUsers}
                onChange={set("targetUsers")}
                placeholder="e.g. Freelance designers who juggle many clients"
              />
            </Field>

            <Field label="Core features">
              <Textarea
                value={form.features}
                onChange={set("features")}
                placeholder={"One per line:\nUser auth & profiles\nDrag-drop kanban board\nAutomated client invoicing"}
                rows={4}
              />
            </Field>

            <Field label="Tech stack (optional)">
              <Input
                value={form.techStack}
                onChange={set("techStack")}
                placeholder="e.g. Next.js + Tailwind + Supabase"
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Tone">
                <Select value={form.tone} onChange={set("tone")}>
                  <option value="">Select a tone…</option>
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="Constraints / non-goals (optional)">
              <Textarea
                value={form.constraints}
                onChange={set("constraints")}
                placeholder="e.g. Must work offline; no payments in v1; support dark mode"
                rows={2}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button variant="outline" onClick={saveDraft}>
                <FilePlus2 className="h-4 w-4" />
                Save Draft
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowDrafts((s) => !s)}
              >
                <FolderOpen className="h-4 w-4" />
                Drafts ({drafts.length})
              </Button>
              <span className="text-xs text-muted-foreground">
                {result.placeholders} placeholders auto-inserted · runs 100% in
                your browser
              </span>
            </div>
          </CardContent>
        </Card>

        {showDrafts && drafts.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-muted-foreground">
                <FolderOpen className="h-4 w-4" />
                Saved Drafts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {drafts.slice(0, 8).map((d, i) => (
                <button
                  key={i}
                  onClick={() => loadDraft(d)}
                  className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors hover:bg-secondary/50"
                >
                  <span className="truncate font-medium">
                    {d.projectName || "Untitled draft"}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {d.projectType || "—"}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Live Preview Panel */}
      <div className="lg:sticky lg:top-6 lg:h-[calc(100vh-7rem)]">
        <PromptOutput
          title={`${form.projectName.trim() || "Your Project"} — Master Prompt`}
          prompt={result.master}
          mode="quick"
          phaseTexts={result.phases.map((p) => ({
            label: p.label.split("—")[0].trim(),
            text: phaseToText(p),
          }))}
          className="h-full"
          badges={[
            { label: "Live", variant: "success" },
            { label: "100% Free", variant: "default" },
          ]}
        />
      </div>
    </div>
  );
}
