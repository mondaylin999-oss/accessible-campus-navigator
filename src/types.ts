export type AccessNeed = "wheelchair" | "low-vision" | "temporary-injury" | "standard";

export interface CampusNode {
  id: string;
  name: string;
  kind: string;
  x: number;
  y: number;
  features: string[];
}

export interface CampusEdge {
  id: string;
  from: string;
  to: string;
  metres: number;
  stairs: boolean;
  slope: string;
  surface: string;
  ramp: boolean;
  lift: boolean;
  lit: boolean;
  tactile: boolean;
  label: string;
}

export interface IssueReport {
  id: string;
  edgeId: string | null;
  nodeId: string | null;
  kind: string;
  title: string;
  detail: string;
  status: string;
  createdAt: string;
}

export interface CampusPayload {
  campus: { id: string; name: string; summary: string };
  nodes: CampusNode[];
  edges: CampusEdge[];
  reports: IssueReport[];
  practiceNotice: string;
}

export interface RouteStep {
  text: string;
  edgeId: string;
  from: string;
  to: string;
  metres: number;
  warnings: string[];
}

export interface RouteResult {
  ok: boolean;
  need: AccessNeed;
  from: string;
  to: string;
  metres?: number;
  nodes: CampusNode[];
  steps: RouteStep[];
  warnings: string[];
  pathEdgeIds: string[];
  error?: string;
}
