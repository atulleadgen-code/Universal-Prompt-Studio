export const PLACEHOLDER = "____";

export type ProjectType =
  | "Web App"
  | "Mobile App"
  | "CLI Tool"
  | "AI Agent"
  | "API / Backend"
  | "Website / Landing Page"
  | "Chrome Extension"
  | "Data Pipeline"
  | "Desktop App"
  | "Other";

export const PROJECT_TYPES: ProjectType[] = [
  "Web App",
  "Mobile App",
  "CLI Tool",
  "AI Agent",
  "API / Backend",
  "Website / Landing Page",
  "Chrome Extension",
  "Data Pipeline",
  "Desktop App",
  "Other",
];

export interface QuickFormData {
  projectName: string;
  projectType: ProjectType | "";
  description: string;
  targetUsers: string;
  features: string;
  techStack: string;
  agentCount: string;
  tone: string;
  constraints: string;
  successMetric: string;
  firstRunExperience: string;
  dataModel: string;
  authSecurity: string;
  integrations: string;
  personaDetails: string;
  deployTarget: string;
}

export const EMPTY_FORM: QuickFormData = {
  projectName: "",
  projectType: "",
  description: "",
  targetUsers: "",
  features: "",
  techStack: "",
  agentCount: "3",
  tone: "",
  constraints: "",
  successMetric: "",
  firstRunExperience: "",
  dataModel: "",
  authSecurity: "",
  integrations: "",
  personaDetails: "",
  deployTarget: "",
};

/** Sentinel value used by preset selects: selected → show a free-text input. */
export const CUSTOM_OPTION = "__custom__";

export const SUCCESS_METRICS = [
  "Daily Active Users (DAU)",
  "Monthly Active Users (MAU)",
  "Retention rate",
  "Revenue / MRR",
  "Sign-ups / registrations",
  "Downloads / installs",
  "Engagement (time in app)",
  "Task completion rate",
];

export const FIRST_RUN_EXPERIENCES = [
  "Onboarding wizard",
  "Guided tutorial / tooltip tour",
  "Empty-state hints + sample data",
  "Template gallery to start from",
  "60-second interactive demo",
  "Sign-up wall first",
];

export const DATA_MODELS = [
  "PostgreSQL relational tables",
  "MongoDB document store",
  "Firebase / Firestore",
  "SQLite (local-first)",
  "Prisma + PostgreSQL",
  "Supabase (Postgres + auth)",
];

export const AUTH_SECURITY = [
  "OAuth (Google / GitHub)",
  "Email + password",
  "Magic link / passwordless",
  "JWT + RBAC",
  "Supabase Auth",
  "Firebase Auth",
  "None in v1",
];

export const INTEGRATIONS = [
  "Stripe / Razorpay (payments)",
  "SendGrid / Resend (email)",
  "OpenAI / Gemini (AI APIs)",
  "Twilio SMS",
  "Slack / Discord webhooks",
  "Google Calendar",
];

export const USER_PERSONAS = [
  "First-time beginners",
  "Busy professionals",
  "Freelancers / solo builders",
  "Small teams",
  "Enterprise admins",
  "Mobile-first users",
];

export const DEPLOY_TARGETS = [
  "Vercel",
  "Netlify",
  "AWS",
  "Railway / Fly.io",
  "Mobile stores (App Store / Play)",
];

export interface PromptPhase {
  id: string;
  label: string;
  summary: string;
  sections: { title: string; body: string }[];
}

export interface GeneratedPrompt {
  phases: PromptPhase[];
  master: string;
  placeholders: number;
}

export const TONES = [
  "Professional",
  "Friendly & Approachable",
  "Technical / Precise",
  "Enthusiastic",
  "Minimalist",
  "Educational",
];
