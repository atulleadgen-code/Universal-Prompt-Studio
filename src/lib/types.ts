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
};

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
