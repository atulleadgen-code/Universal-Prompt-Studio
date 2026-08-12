import {
  PLACEHOLDER,
  type GeneratedPrompt,
  type PromptPhase,
  type QuickFormData,
} from "./types";

const list = (raw: string): string[] =>
  raw
    .split(/\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);

function or(s: string, fallback: string): string {
  return s.trim() ? s.trim() : fallback;
}

function maybeFill(s: string, fallback: string): string {
  return s.trim() ? s.trim() : `${PLACEHOLDER} (${fallback})`;
}

function countPlaceholders(text: string): number {
  return (text.match(/_+_+/g) ?? []).length;
}

/** Normalize agent count to a sane integer (1..10). */
export function parseAgentCount(raw: string): number {
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n)) return 3;
  return Math.min(10, Math.max(1, n));
}

export function generatePrompt(data: QuickFormData): GeneratedPrompt {
  const name = or(data.projectName, PLACEHOLDER);
  const type = or(data.projectType, PLACEHOLDER);
  const description = maybeFill(data.description, "describe the core idea");
  const users = maybeFill(data.targetUsers, "who are the target users?");
  const features = list(data.features);
  const stack = or(data.techStack, PLACEHOLDER);
  const tone = or(data.tone, "Professional");
  const constraints = or(data.constraints, "none specified");
  const agentCount = parseAgentCount(data.agentCount);

  const successMetric = maybeFill(data.successMetric, "success metric");
  const firstRunExperience = maybeFill(
    data.firstRunExperience,
    "what does a user see in the first 60 seconds?",
  );
  const dataModel = maybeFill(data.dataModel, "e.g. Postgres tables");
  const authSecurity = maybeFill(data.authSecurity, "e.g. OAuth, RBAC");
  const integrations = maybeFill(
    data.integrations,
    "e.g. payment, email, AI APIs",
  );
  const personaDetails = maybeFill(
    data.personaDetails,
    "user persona details",
  );
  const deployTarget = maybeFill(data.deployTarget, "e.g. Vercel");

  const featuresList =
    features.length > 0
      ? features.map((f, i) => `${i + 1}. ${f}`).join("\n")
      : `1. ${PLACEHOLDER} (core feature #1)\n2. ${PLACEHOLDER} (core feature #2)\n3. ${PLACEHOLDER} (core feature #3)`;

  const agentNames = [
    "Frontend Agent",
    "Backend Agent",
    "QA Agent",
    "Data Agent",
    "Design Agent",
  ];
  const agents = Array.from(
    { length: agentCount },
    (_, i) =>
      `${i + 1}. ${PLACEHOLDER} (e.g. ${agentNames[i] ?? `Specialist Agent ${i + 1}`}) — owns: ${PLACEHOLDER}`,
  ).join("\n");

  const phase1: PromptPhase = {
    id: "phase1",
    label: "Phase 1 — Raw Idea",
    summary: "The unrefined product concept, stated as-is.",
    sections: [
      {
        title: "Project Snapshot",
        body: [
          `Project name: ${name}`,
          `Project type: ${type}`,
          `One-liner: ${description}`,
        ].join("\n"),
      },
    ],
  };

  const phase2: PromptPhase = {
    id: "phase2",
    label: "Phase 2 — Requirement Expansion",
    summary: "The raw idea exploded into users, features and experience.",
    sections: [
      {
        title: "Target Audience",
        body: `Who uses this and why:\n- ${users}\n- Key outcome they expect: ${successMetric}`,
      },
      {
        title: "Core Features",
        body: featuresList,
      },
      {
        title: "Experience & Tone",
        body: `Overall tone: ${tone}\nFirst-run experience: ${firstRunExperience}`,
      },
    ],
  };

  const phase3: PromptPhase = {
    id: "phase3",
    label: "Phase 3 — Technical Blueprint",
    summary: "Architecture, stack and constraints behind the build.",
    sections: [
      {
        title: "Tech Stack",
        body: stack === PLACEHOLDER
          ? `${PLACEHOLDER} (e.g. Next.js + Tailwind CSS + Supabase)`
          : stack,
      },
      {
        title: "Architecture Notes",
        body: [
          `Data model / persistence: ${dataModel}`,
          `Auth & security: ${authSecurity}`,
          `Third-party integrations: ${integrations}`,
        ].join("\n"),
      },
      {
        title: "Constraints & Non-Goals",
        body:
          constraints === "none specified"
            ? `- ${PLACEHOLDER} (hard requirement #1)\n- ${PLACEHOLDER} (hard requirement #2)`
            : constraints,
      },
    ],
  };

  const phase4sections = [
    {
      title: "SYSTEM ROLE",
      body: `You are a senior ${type === PLACEHOLDER ? "software" : type} architect and engineering lead. You break ambiguous requests into precise, executable specs, ask clarifying questions when needed, and produce production-grade plans.`,
    },
    {
      title: "PROJECT OVERVIEW",
      body: `Build "${name}", a ${type}. Core idea: ${description}. Success is measured by ${successMetric}.`,
    },
    {
      title: "TARGET USERS",
      body: `Primary audience: ${users}. Design decisions must serve: ${personaDetails}.`,
    },
    {
      title: "CORE FEATURES",
      body: `${featuresList}\n\nEach feature must include: purpose, user flow, acceptance criteria, and edge cases.`,
    },
    {
      title: "TECHNICAL ARCHITECTURE",
      body: `Stack: ${stack}.\n- Directory / module structure: ${PLACEHOLDER}\n- State management & data flow: ${PLACEHOLDER}\n- API surface: ${PLACEHOLDER}\n- Error handling & observability: ${PLACEHOLDER}`,
    },
    {
      title: "PARALLEL AGENTS",
      body: `Spin up ${agentCount} specialist agents working in parallel:\n${agents}\nEach reports status back before integration.`,
    },
    {
      title: "EXECUTION STEPS",
      body: [
        `1. Clarify: ${PLACEHOLDER} (list open questions)`,
        `2. Scaffold: project skeleton + config (${stack})`,
        `3. Implement Phase 1 core loop: ${PLACEHOLDER} (smallest useful version)`,
        `4. Add features in dependency order: ${PLACEHOLDER}`,
        `5. Harden: edge cases, errors, performance`,
        `6. Ship: docs, deploy target ${deployTarget}`,
      ].join("\n"),
    },
    {
      title: "QUALITY BAR",
      body: `Deliverables must be ${tone.toLowerCase()} and production-ready. Tone: ${tone}. Constraints: ${constraints}.`,
    },
  ];

  const phase4: PromptPhase = {
    id: "phase4",
    label: "Phase 4 — Master Prompt",
    summary: "The complete, ready-to-use enhanced prompt.",
    sections: phase4sections,
  };

  const master = [phase1, phase2, phase3, phase4]
    .flatMap((p) =>
      p.sections.map(
        (s) => `## ${p.id === "phase4" ? s.title : `${p.label} / ${s.title}`}\n${s.body}`,
      ),
    )
    .join("\n\n");

  return {
    phases: [phase1, phase2, phase3, phase4],
    master,
    placeholders: countPlaceholders(master),
  };
}

export function phaseToText(phase: PromptPhase): string {
  return [
    `# ${phase.label}`,
    phase.summary,
    "",
    ...phase.sections.map((s) => `## ${s.title}\n${s.body}`),
  ].join("\n\n");
}
