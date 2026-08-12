"use client";

import * as React from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeProps,
  type Connection,
  type OnNodesChange,
  type OnEdgesChange,
  type NodeMouseHandler,
} from "@xyflow/react";
import {
  ShieldCheck,
  Compass,
  Users,
  ListChecks,
  Cpu,
  Network,
  Bot,
  ListOrdered,
  Gauge,
  Loader2,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileJson,
  Plus,
  EyeOff,
  Eye,
  SquarePen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PromptOutput } from "@/components/prompt-output";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { PLACEHOLDER } from "@/lib/types";

interface BlockData {
  label: string;
  body: string;
  color: string;
  enabled: boolean;
}

const toBlockData = (d: Record<string, unknown>): BlockData =>
  d as unknown as BlockData;

export interface CanvasBlockDef {
  type: string;
  label: string;
  description: string;
  color: string;
  template: string;
  icon: React.ReactNode;
}

const BLOCKS: CanvasBlockDef[] = [
  {
    type: "systemRole",
    label: "System Role",
    description: "Define the AI's expertise and constraints.",
    color: "#a78bfa",
    template:
      "You are a senior architect and engineering lead. You break ambiguous requests into precise specs, ask clarifying questions, and deliver production-grade plans.",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  {
    type: "context",
    label: "Project Context",
    description: "The core idea and success metric.",
    color: "#38bdf8",
    template:
      `Build ${PLACEHOLDER}, a ${PLACEHOLDER}. Core idea: ${PLACEHOLDER}. Success is measured by ${PLACEHOLDER} (KPI).`,
    icon: <Compass className="h-4 w-4" />,
  },
  {
    type: "users",
    label: "Target Users",
    description: "Who uses it and why.",
    color: "#34d399",
    template: `Primary audience: ${PLACEHOLDER}. Design for persona: ${PLACEHOLDER}.`,
    icon: <Users className="h-4 w-4" />,
  },
  {
    type: "features",
    label: "Core Features",
    description: "Features with acceptance criteria.",
    color: "#fbbf24",
    template: `Features:\n1. ${PLACEHOLDER}\n2. ${PLACEHOLDER}\n3. ${PLACEHOLDER}\nEach with purpose, user flow, acceptance criteria, edge cases.`,
    icon: <ListChecks className="h-4 w-4" />,
  },
  {
    type: "stack",
    label: "Tech Stack",
    description: "Libraries, framework, infrastructure.",
    color: "#f472b6",
    template: `Stack: ${PLACEHOLDER}. Structure: ${PLACEHOLDER}. State/data flow: ${PLACEHOLDER}. API surface: ${PLACEHOLDER}.`,
    icon: <Cpu className="h-4 w-4" />,
  },
  {
    type: "architecture",
    label: "Architecture",
    description: "Modules, data model, security.",
    color: "#818cf8",
    template: `Architecture:\n- Data model: ${PLACEHOLDER}\n- Auth & security: ${PLACEHOLDER}\n- Integrations: ${PLACEHOLDER}\n- Error handling & observability: ${PLACEHOLDER}`,
    icon: <Network className="h-4 w-4" />,
  },
  {
    type: "agents",
    label: "Parallel Agents",
    description: "Specialist sub-agents working in parallel.",
    color: "#2dd4bf",
    template: `Spin up parallel agents:\n1. ${PLACEHOLDER} (e.g. Frontend Agent)\n2. ${PLACEHOLDER} (e.g. Backend Agent)\n3. ${PLACEHOLDER} (e.g. QA Agent)\nEach reports status before integration.`,
    icon: <Bot className="h-4 w-4" />,
  },
  {
    type: "steps",
    label: "Execution Steps",
    description: "Ordered build sequence.",
    color: "#fb923c",
    template: `Steps:\n1. ${PLACEHOLDER}\n2. ${PLACEHOLDER}\n3. ${PLACEHOLDER}\n4. ${PLACEHOLDER}`,
    icon: <ListOrdered className="h-4 w-4" />,
  },
  {
    type: "quality",
    label: "Quality Bar",
    description: "Tone, constraints, acceptance bar.",
    color: "#e879f9",
    template: `Deliverables must be ${PLACEHOLDER} (tone) and production-ready. Constraints: ${PLACEHOLDER}.`,
    icon: <Gauge className="h-4 w-4" />,
  },
];

function BlockNodeComponent({ data, selected }: NodeProps) {
  const d = toBlockData(data);
  return (
    <div
      className={cn(
        "w-60 rounded-xl border bg-popover shadow-lg transition-all",
        selected && "ring-2 ring-primary/70",
        !d.enabled && "opacity-50 grayscale",
      )}
      style={{ borderColor: `${d.color}55` }}
    >
      <div
        className="flex items-center gap-2 rounded-t-xl border-b px-3 py-2 text-xs font-semibold"
        style={{
          background: `${d.color}1a`,
          color: d.color,
          borderColor: `${d.color}33`,
        }}
      >
        {BLOCKS.find((b) => b.type === d.label)?.icon ?? (
          <SquarePen className="h-3.5 w-3.5" />
        )}
        <span className="truncate">
          {BLOCKS.find((b) => b.type === d.label)?.label ?? d.label}
        </span>
        {!d.enabled && <EyeOff className="ml-auto h-3.5 w-3.5" />}
      </div>
      <div className="max-h-40 overflow-auto whitespace-pre-wrap p-3 text-[11px] leading-relaxed text-foreground/80">
        {d.body}
      </div>
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { block: BlockNodeComponent };

function makeNode(
  type: string,
  x: number,
  y: number,
  overrides?: Partial<BlockData>,
): Node {
  const def = BLOCKS.find((b) => b.type === type);
  return {
    id: `${type}-${crypto.randomUUID().slice(0, 6)}`,
    type: "block",
    position: { x, y },
    data: {
      label: type,
      body: def?.template ?? `Custom block. ${PLACEHOLDER}`,
      color: def?.color ?? "#94a3b8",
      enabled: true,
      ...overrides,
    },
  };
}

function CanvasInner() {
  const { toast } = useToast();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selected, setSelected] = React.useState<Node | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const [customLabel, setCustomLabel] = React.useState("");
  const [customBody, setCustomBody] = React.useState("");
  const wrapperRef = React.useRef<HTMLDivElement>(null);

  // Seed default blocks once on mount (avoid hydration mismatch).
  React.useEffect(() => {
    const defs: { t: string; x: number; y: number }[] = [
      { t: "systemRole", x: 40, y: 120 },
      { t: "context", x: 340, y: 120 },
      { t: "steps", x: 640, y: 120 },
      { t: "quality", x: 940, y: 120 },
    ];
    setNodes(defs.map((d) => makeNode(d.t, d.x, d.y)));
  }, [setNodes]);

  const enabledCount = nodes.filter((n) => toBlockData(n.data).enabled).length;

  // Real-time live preview — recomputed on every node/edge change.
  const compiled = React.useMemo(() => {
    const ordered = [...nodes].sort((a, b) => a.position.x - b.position.x);
    return ordered
      .filter((n) => toBlockData(n.data).enabled && toBlockData(n.data).body.trim())
      .map((n) => {
        const d = toBlockData(n.data);
        const def = BLOCKS.find((b) => b.type === d.label);
        return `## ${def?.label ?? d.label}\n${d.body}`;
      })
      .join("\n\n");
  }, [nodes]);

  const onConnect = (conn: Connection) => {
    setEdges((eds) => addEdge({ ...conn, animated: true }, eds));
  };

  const onNodeClick: NodeMouseHandler = (_: unknown, node: Node) =>
    setSelected(node);

  const onPaneClick = () => setSelected(null);

  const onDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData("application/ups-block", type);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(true);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const type = e.dataTransfer.getData("application/ups-block");
    if (!type) return;
    const bounds = wrapperRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const x = e.clientX - bounds.left - 120;
    const y = e.clientY - bounds.top - 40;
    const node = makeNode(type, Math.max(0, x), Math.max(0, y));
    setNodes((nds) => [...nds, node]);
    setSelected(node);
    toast("Block added to canvas", "info");
  };

  const onDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as HTMLElement | null)) {
      setDragOver(false);
    }
  };

  const updateBody = (body: string) => {
    if (!selected) return;
    const d = toBlockData(selected.data);
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selected.id
          ? { ...n, data: { ...toBlockData(n.data), body } }
          : n,
      ),
    );
    setSelected({ ...selected, data: { ...d, body } });
  };

  const toggleSelected = () => {
    if (!selected) return;
    const d = toBlockData(selected.data);
    const enabled = !d.enabled;
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selected.id
          ? { ...n, data: { ...toBlockData(n.data), enabled } }
          : n,
      ),
    );
    setSelected({ ...selected, data: { ...d, enabled } });
    toast(enabled ? "Section enabled" : "Section disabled", "info");
  };

  const removeSelected = () => {
    if (!selected) return;
    setNodes((nds) => nds.filter((n) => n.id !== selected.id));
    setEdges((eds) =>
      eds.filter((e) => e.source !== selected.id && e.target !== selected.id),
    );
    setSelected(null);
  };

  const moveSelected = (dir: -1 | 1) => {
    if (!selected) return;
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selected.id
          ? {
              ...n,
              position: { x: n.position.x, y: n.position.y + dir * 24 },
            }
          : n,
      ),
    );
  };

  const addCustomBlock = () => {
    const label = customLabel.trim() || "Custom Section";
    const body = customBody.trim() || `${PLACEHOLDER} (describe this section)`;
    const node = makeNode("custom", 40 + nodes.length * 24, 40, {
      label,
      body,
    });
    setNodes((nds) => [...nds, node]);
    setSelected(node);
    setCustomLabel("");
    setCustomBody("");
    toast("Custom block added", "success");
  };

  const exportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: "Universal Prompt Studio",
            exportedAt: new Date().toISOString(),
            nodes: nodes.map((n) => ({
              id: n.id,
              type: toBlockData(n.data).label,
              body: toBlockData(n.data).body,
              enabled: toBlockData(n.data).enabled,
              position: n.position,
            })),
            edges,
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
    a.download = "prompt-canvas.json";
    a.click();
    URL.revokeObjectURL(url);
    toast("Canvas exported to JSON", "success");
  };

  const selectedData = selected ? toBlockData(selected.data) : null;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[240px_minmax(0,1fr)]">
        {/* Palette */}
        <div className="space-y-3">
          <Card className="p-3">
            <div className="mb-2 text-xs font-semibold text-muted-foreground">
              Prompt Blocks — drag onto canvas
            </div>
            <div className="grid grid-cols-1 gap-2">
              {BLOCKS.map((b) => (
                <div
                  key={b.type}
                  draggable
                  onDragStart={(e) => onDragStart(e, b.type)}
                  className="group cursor-grab rounded-lg border border-border bg-muted/40 p-2.5 transition-colors hover:bg-secondary/60 active:cursor-grabbing"
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span style={{ color: b.color }}>{b.icon}</span>
                    {b.label}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                    {b.description}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-3">
            <div className="mb-2 text-xs font-semibold text-muted-foreground">
              Custom Block
            </div>
            <div className="space-y-2">
              <Input
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Section label"
              />
              <Textarea
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                placeholder="Section content (____ for gaps)"
                rows={3}
              />
              <Button size="sm" className="w-full" onClick={addCustomBlock}>
                <Plus className="h-3.5 w-3.5" />
                Add Custom Block
              </Button>
            </div>
          </Card>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={exportJson}>
              <FileJson className="h-3.5 w-3.5" />
              Export JSON
            </Button>
            <Badge variant="secondary">{enabledCount} sections live</Badge>
          </div>
        </div>

        {/* Canvas + inspector */}
        <div className="space-y-4">
          <div
            ref={wrapperRef}
            className={cn(
              "h-[480px] overflow-hidden rounded-xl border transition-colors",
              dragOver ? "border-primary/60 bg-primary/5" : "border-border",
            )}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange as OnNodesChange<Node>}
              onEdgesChange={onEdgesChange as OnEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
              nodeTypes={nodeTypes}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background gap={20} />
              <Controls />
              <MiniMap
                nodeColor={(n) => toBlockData(n.data)?.color ?? "#a78bfa"}
                maskColor="rgba(9,9,11,0.7)"
              />
            </ReactFlow>
          </div>

          {selected && selectedData && (
            <Card className="p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: selectedData.color }}
                  />
                  <span className="text-sm font-semibold capitalize">
                    {selectedData.label.replace(/([A-Z])/g, " $1")}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleSelected}
                    aria-label={selectedData.enabled ? "Disable" : "Enable"}
                  >
                    {selectedData.enabled ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => moveSelected(-1)}
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => moveSelected(1)}
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={removeSelected}
                    aria-label="Delete block"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <Textarea
                value={selectedData.body}
                onChange={(e) => updateBody(e.target.value)}
                rows={6}
                className="font-mono text-xs"
              />
              <div className="mt-2 text-xs text-muted-foreground">
                {selectedData.enabled
                  ? "Section is included in the compiled prompt."
                  : "Section is disabled and excluded from the prompt."}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Live Preview Panel */}
      <Card>
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Loader2 className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Live Preview</h3>
          <span className="text-xs text-muted-foreground">
            updates in real time as you rearrange, toggle, or edit blocks
          </span>
        </div>
        <CardContent className="p-4">
          {compiled ? (
            <PromptOutput
              title="Canvas — Master Prompt"
              prompt={compiled}
              mode="canvas"
              className="border-0"
              badges={[
                { label: `${enabledCount} blocks`, variant: "default" },
                { label: "Ordered left → right", variant: "secondary" },
              ]}
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
              <p className="text-sm text-muted-foreground">
                Drop some blocks onto the canvas to build your prompt.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function CanvasBuilder() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
