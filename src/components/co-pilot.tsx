"use client";

import * as React from "react";
import {
  Send,
  Bot,
  User,
  Sparkles,
  Loader2,
  AlertTriangle,
  Wand2,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PromptOutput } from "@/components/prompt-output";
import { useToast } from "@/components/ui/toast";
import { callGemini, type ChatMessage } from "@/lib/gemini";
import { generatePrompt, phaseToText } from "@/lib/promptEngine";
import {
  EMPTY_FORM,
  PROJECT_TYPES,
  type QuickFormData,
} from "@/lib/types";
import { getAPIKey, getModel, useAPIKey } from "@/lib/storage";
import { cn } from "@/lib/cn";

interface Bubble {
  id: string;
  role: "user" | "bot";
  text: string;
}

const INTRO =
  "Hi! I'm your AI Co-Pilot. I'll ask you a few questions about your project and build a complete master prompt for you in the background. What is your project called, and what does it do? (one or two lines is enough)";

const WRAP_UP =
  "Perfect — that's everything I need. Your master prompt is live on the right. You can edit it, copy it, or ask the AI to enhance it.";

let lastRequestTime = 0;

async function rateLimitGuard() {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < 3500) {
    await new Promise((r) => setTimeout(r, 3500 - elapsed));
  }
  lastRequestTime = Date.now();
}

const SYSTEM_PROMPT = `You are the Universal Prompt Studio AI Co-Pilot. You help users crystallize a rough idea into a complete, production-grade AI master prompt.
- Stay brief and friendly. Ask focused follow-up questions ONLY when something is genuinely ambiguous.
- Never lecture. Use short sentences.
- If the user writes in Gujarati or any language, respond in that same language.
- When the user says "generate" / "finalize" / "done", reply with exactly the final master prompt wrapped in three backticks.
- A master prompt must contain these sections: SYSTEM ROLE, PROJECT OVERVIEW, TARGET USERS, CORE FEATURES, TECHNICAL ARCHITECTURE, PARALLEL AGENTS, EXECUTION STEPS, QUALITY BAR.
- Fill unknown details with ____ placeholders.`;

/** Offline decision-tree: ordered questions + contextual suggestion chips. */
const WIZARD: {
  key: keyof QuickFormData;
  ask: string;
  chips: string[];
}[] = [
  {
    key: "projectName",
    ask: "What is your project called? (a short working title is fine)",
    chips: ["TaskFlow AI", "My App", "Untitled Idea"],
  },
  {
    key: "projectType",
    ask: "What type of project is this?",
    chips: PROJECT_TYPES.slice(0, 5),
  },
  {
    key: "description",
    ask: "In one or two sentences, what does it do and what problem does it solve?",
    chips: [],
  },
  {
    key: "targetUsers",
    ask: "Who are the target users? Describe them like a persona.",
    chips: [],
  },
  {
    key: "successMetric",
    ask: "What is the key outcome users expect — how will you measure success? (type a metric or 'skip')",
    chips: ["Daily Active Users", "Retention rate", "Revenue / MRR", "Sign-ups"],
  },
  {
    key: "personaDetails",
    ask: "What does the primary user persona look like? (e.g. power users who love shortcuts)",
    chips: ["First-time beginners", "Busy professionals", "Enterprise admins"],
  },
  {
    key: "features",
    ask: "List your main features (one per line or separated by commas).",
    chips: [],
  },
  {
    key: "techStack",
    ask: "Any preferred tech stack? (type 'suggest' and I'll leave a placeholder)",
    chips: ["suggest", "Next.js + Supabase", "Python + FastAPI"],
  },
  {
    key: "dataModel",
    ask: "How should data be stored? (type a stack or 'suggest')",
    chips: ["PostgreSQL tables", "MongoDB documents", "Supabase (Postgres + auth)"],
  },
  {
    key: "authSecurity",
    ask: "What auth & security approach do you need?",
    chips: ["OAuth (Google / GitHub)", "Email + password", "JWT + RBAC", "None in v1"],
  },
  {
    key: "integrations",
    ask: "Which third-party integrations are needed?",
    chips: ["Stripe / Razorpay", "OpenAI / Gemini APIs", "SendGrid / Resend", "None"],
  },
  {
    key: "deployTarget",
    ask: "Where will this be deployed?",
    chips: ["Vercel", "Netlify", "AWS", "Mobile stores"],
  },
  {
    key: "agentCount",
    ask: "How many parallel AI agents should the build use? (1–10)",
    chips: ["2", "3", "5"],
  },
  {
    key: "tone",
    ask: "What tone should the final prompt use?",
    chips: ["Professional", "Technical / Precise", "Friendly"],
  },
  {
    key: "constraints",
    ask: "Any constraints or non-goals? (type 'none' to skip)",
    chips: ["none"],
  },
];

function wizardStepToKey(step: number): keyof QuickFormData {
  return WIZARD[Math.min(step, WIZARD.length - 1)].key;
}

export function CoPilot() {
  const { toast } = useToast();
  const hasKey = Boolean(useAPIKey().trim());
  const [bubbles, setBubbles] = React.useState<Bubble[]>([
    { id: "intro", role: "bot", text: INTRO },
  ]);
  const [input, setInput] = React.useState("");
  const [wizardStep, setWizardStep] = React.useState(0);
  const [wizardDone, setWizardDone] = React.useState(false);
  const [form, setForm] = React.useState<QuickFormData>(EMPTY_FORM);
  const [busy, setBusy] = React.useState(false);
  const [offlineFallback, setOfflineFallback] = React.useState(!hasKey);
  const [freeChat, setFreeChat] = React.useState(false);
  const [enhancedPrompt, setEnhancedPrompt] = React.useState<string | null>(null);
  const [enhancing, setEnhancing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [chatHistory, setChatHistory] = React.useState<ChatMessage[]>([]);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const result = React.useMemo(
    () => generatePrompt(form),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form.projectName, form.projectType, form.description, form.targetUsers, form.features, form.techStack, form.agentCount, form.tone, form.constraints, form.successMetric, form.firstRunExperience, form.dataModel, form.authSecurity, form.integrations, form.personaDetails, form.deployTarget],
  );

  const phaseTexts = React.useMemo(
    () =>
      result.phases.map((p) => ({
        label: p.label.split("—")[0].trim(),
        text: phaseToText(p),
      })),
    [result],
  );

  const append = (role: "user" | "bot", text: string) =>
    setBubbles((b) => [...b, { id: crypto.randomUUID(), role, text }]);

  const switchToWizard = (reason: string) => {
    setOfflineFallback(true);
    setFreeChat(false);
    setError(null);
    if (wizardStep === 0) {
      setWizardStep(1);
      append("bot", `${reason} Let's continue with a quick offline interview instead.`);
      append("bot", WIZARD[1].ask);
    }
  };

  const sendToGemini = async (text: string, history: ChatMessage[]) => {
    await rateLimitGuard();
    const res = await callGemini(getAPIKey(), getModel(), history, {
      systemPrompt: SYSTEM_PROMPT,
    });
    if (res.rateLimited) {
      setError(
        "Rate limit reached (429). Automatically switching to the offline interview wizard so you can keep going for free.",
      );
      setBubbles((b) => [
        ...b,
        {
          id: crypto.randomUUID(),
          role: "bot",
          text: "I hit the free-tier rate limit. Switching to the offline interview wizard so we can finish without waiting.",
        },
      ]);
      switchToWizard("");
      return { text: "", aborted: true };
    }
    if (res.error) {
      setError(res.error);
      setBubbles((b) => [
        ...b,
        {
          id: crypto.randomUUID(),
          role: "bot",
          text: "I'm having trouble reaching Gemini. Switching to the offline interview wizard so you're not blocked.",
        },
      ]);
      switchToWizard("");
      return { text: "", aborted: true };
    }
    return { text: res.text, aborted: false };
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setError(null);
    append("user", text);

    // ---------- Free chat (Gemini) ----------
    if (freeChat) {
      setBusy(true);
      const history = [...chatHistory, { role: "user" as const, text }];
      setChatHistory(history);
      const res = await sendToGemini(text, history);
      setBusy(false);
      if (res.aborted) return;
      append("bot", res.text);
      setChatHistory([...history, { role: "model", text: res.text }]);
      return;
    }

    // ---------- Gemini-assisted interview ----------
    if (hasKey && !offlineFallback) {
      setBusy(true);
      const history = [...chatHistory, { role: "user" as const, text }];
      setChatHistory(history);
      if (text.toLowerCase().includes("generate")) {
        const res = await sendToGemini(text, history);
        setBusy(false);
        if (res.aborted) return;
        append("bot", res.text);
        const match = res.text.match(/```(?:[a-z]*)\n([\s\S]*?)\n```/);
        if (match) setEnhancedPrompt(match[1].trim());
        setChatHistory([...history, { role: "model", text: res.text }]);
        return;
      }
      const res = await sendToGemini(text, history);
      setBusy(false);
      if (res.aborted) return;
      append("bot", res.text);
      setChatHistory([...history, { role: "model", text: res.text }]);
      return;
    }

    // ---------- Offline decision-tree wizard ----------
    if (wizardDone) {
      append(
        "bot",
        "You've finished the interview. Your master prompt is live on the right — copy it, save it, or hit Enhance with AI.",
      );
      return;
    }
    const step = wizardStep;
    const currentKey = wizardStepToKey(step);
    const t = text.toLowerCase().trim();
    const value =
      currentKey === "techStack" || currentKey === "dataModel"
        ? t.includes("suggest") || t === "skip"
          ? ""
          : text
        : t === "none" || t === "skip" || t === "no"
          ? ""
          : text;
    const next: QuickFormData = { ...form, [currentKey]: value };
    setForm(next);

    if (step < WIZARD.length - 1) {
      const n = step + 1;
      setWizardStep(n);
      append("bot", WIZARD[n].ask);
    } else {
      setWizardDone(true);
      append("bot", WRAP_UP);
    }
  };

  const quickAnswer = (chip: string) => {
    setInput(chip);
  };

  const enhanceWithAI = async () => {
    const key = getAPIKey();
    if (!key.trim()) {
      toast("Add a free Gemini API key in Settings to use Enhance", "error");
      setOfflineFallback(false);
      return;
    }
    setEnhancing(true);
    setError(null);
    await rateLimitGuard();
    const res = await callGemini(
      key,
      getModel(),
      [
        {
          role: "user",
          text: `Rewrite and polish this AI master prompt. Keep every section (SYSTEM ROLE, PROJECT OVERVIEW, TARGET USERS, CORE FEATURES, TECHNICAL ARCHITECTURE, PARALLEL AGENTS, EXECUTION STEPS, QUALITY BAR). Keep ____ placeholders where details are missing. Make it ready to paste into any AI chat. Output the prompt only, in markdown.\n\n---\n${result.master}`,
        },
      ],
      { temperature: 0.5 },
    );
    setEnhancing(false);
    if (res.error) {
      if (res.rateLimited) {
        toast("Rate limit reached (429) — try again in a moment", "error");
      } else {
        setError(res.error);
      }
      return;
    }
    setEnhancedPrompt(res.text);
    toast("Prompt enhanced with Gemini", "success");
  };

  React.useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [bubbles, busy, enhancedPrompt]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-4">
        <Card className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <div>
                <div className="text-sm font-semibold">AI Co-Pilot</div>
                <div className="text-xs text-muted-foreground">
                  {freeChat
                    ? "Free chat with Gemini"
                    : offlineFallback
                      ? "Offline interview wizard · no API needed"
                      : "Free Gemini 1.5 Flash · ~15 req/min"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {offlineFallback ? (
                <Badge variant="warning">
                  <WifiOff className="h-3 w-3" /> Offline Wizard
                </Badge>
              ) : hasKey ? (
                <Badge variant="success">AI Enabled</Badge>
              ) : (
                <Badge variant="warning">Offline Mode</Badge>
              )}
              {hasKey && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFreeChat((c) => !c);
                    setOfflineFallback(false);
                  }}
                  title="Toggle free-form AI chat"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  {freeChat ? "Interview" : "Free Chat"}
                </Button>
              )}
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex h-[420px] flex-col gap-3 overflow-y-auto p-4"
          >
            {bubbles.map((b) => (
              <div
                key={b.id}
                className={`flex items-end gap-2 ${
                  b.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {b.role === "bot" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    b.role === "user"
                      ? "rounded-br-md bg-primary text-primary-foreground"
                      : "rounded-bl-md bg-secondary text-secondary-foreground",
                  )}
                >
                  {b.text}
                </div>
                {b.role === "user" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Thinking…
              </div>
            )}
          </div>

          {error && (
            <div className="mx-4 mb-2 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick-answer chips for the offline wizard */}
          {offlineFallback && !wizardDone && !freeChat && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {WIZARD[Math.min(wizardStep, WIZARD.length - 1)].chips.map(
                (c) => (
                  <button
                    key={c}
                    onClick={() => quickAnswer(c)}
                    className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                  >
                    {c}
                  </button>
                ),
              )}
            </div>
          )}

          <div className="border-t border-border p-3">
            <div className="flex items-end gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={
                  freeChat
                    ? "Chat freely with your AI assistant…"
                    : offlineFallback
                      ? "Answer the question, or type 'generate' to finalize…"
                      : "Answer the question, or type 'generate' to finalize…"
                }
                rows={2}
                className="min-h-[56px] flex-1"
              />
              <Button onClick={handleSend} disabled={busy || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={enhanceWithAI}
                disabled={enhancing}
              >
                {enhancing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Enhance with AI
              </Button>
              {hasKey && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => switchToWizard("Switching to the offline interview.")}
                >
                  <WifiOff className="h-3.5 w-3.5" />
                  Use Offline Wizard
                </Button>
              )}
              <span className="text-xs text-muted-foreground">
                A short delay is applied automatically to respect the free API
                rate limit.
              </span>
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="lg:sticky lg:top-6 lg:h-[calc(100vh-7rem)]">
          <PromptOutput
            title={`${form.projectName.trim() || "Your Project"} — Master Prompt`}
            prompt={enhancedPrompt ?? result.master}
            mode="chat"
            phaseTexts={phaseTexts}
            className="h-full"
            badges={[
              {
                label: enhancedPrompt ? "AI Enhanced" : "Live",
                variant: enhancedPrompt ? "success" : "default",
              },
              { label: "Phase 1→4" },
            ]}
            onRegenerate={enhancedPrompt ? enhanceWithAI : undefined}
            canRegenerate={Boolean(enhancedPrompt)}
          />
        </div>
      </div>
    </div>
  );
}
