import type { SavedProject } from "../../platform/app/types";

export interface ProjectPageEntry {
  id: string;
  kind: "new" | "fork";
  title?: string;
  /** A new page that is a variation of a tab's home screen names that tab (e.g. "explore"). */
  tab?: string;
  file: string;
  forkedFrom?: {
    file: string;
    masterVersion: string;
    sha256: string;
  };
}

export interface ProjectManifest {
  schema: 1;
  id: string;
  name: string;
  product: string;
  base: string;
  createdAt: string;
  pages: ProjectPageEntry[];
}

export interface ProjectForkDrift {
  route: string;
  file: string;
  sourceFile: string;
  status: "unchanged" | "changed" | "missing";
}

export interface ProjectDocument {
  slug: string;
  project: ProjectManifest;
  setup: SavedProject | null;
  flow: unknown;
  revs: {
    project: string | null;
    setup: string | null;
    flow: string | null;
  };
  gitRevision: string | null;
  drift: ProjectForkDrift[];
  /** Reference key of the "Master changed" notice (5 letters and digits); null when nothing drifted. */
  driftRef?: string | null;
}

export interface ProjectListResponse {
  master: { version: string };
  projects: {
    slug: string;
    name: string;
    product: string;
    base: string;
    pages: number;
    broken?: string;
    example?: boolean;
    changes?: { id: string; kind: "fork" | "new"; title: string }[];
    merged?: { at: string; pages: string[] } | null;
  }[];
  /** Projects put away by the agent: kept whole in the workspace, ready to come back. */
  archived?: ProjectListResponse["projects"];
}

export class ProjectApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const HEADERS = { "x-studio-request": "1" };

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...HEADERS,
      ...(init?.headers ?? {}),
    },
  });
  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { error: text };
    }
  }
  if (!response.ok) {
    throw new ProjectApiError(
      response.status,
      typeof parsed.error === "string" ? parsed.error : `Request failed (${response.status}).`,
    );
  }
  return parsed as T;
}

export function fetchProjects(): Promise<ProjectListResponse> {
  return requestJson<ProjectListResponse>("/__studio/projects");
}

export function fetchProject(slug: string): Promise<ProjectDocument> {
  return requestJson<ProjectDocument>(`/__studio/projects/${encodeURIComponent(slug)}`);
}

export function saveProjectSetup(
  slug: string,
  value: SavedProject,
  baseRev: string | null,
): Promise<{ rev: string }> {
  return requestJson<{ rev: string }>(
    `/__studio/projects/${encodeURIComponent(slug)}/setup.json`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value, baseRev }),
    },
  );
}

export function renameProject(
  slug: string,
  name: string,
  baseRev: string | null,
): Promise<{ rev: string }> {
  return requestJson<{ rev: string }>(
    `/__studio/projects/${encodeURIComponent(slug)}/project.json`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: { name }, baseRev }),
    },
  );
}
