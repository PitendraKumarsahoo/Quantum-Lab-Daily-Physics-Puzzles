// ─────────────────────────────────────────────────────────────────────────────
// Shared API types between client and server
// ─────────────────────────────────────────────────────────────────────────────

// ── Lab Module types ──────────────────────────────────────────────────────────

export type ModuleType = 'magnet' | 'laser-mirror' | 'gravity-well';

export type LabModule = {
  id: string;
  type: ModuleType;
  x: number;        // 0..1 normalised position
  y: number;
  angle: number;    // degrees, used by laser-mirror
  polarity?: 1 | -1; // +1 attract, -1 repel, used by magnet
  strength?: number; // gravity-well pull force
};

export type LabLayout = {
  seed: string;          // ISO date string "YYYY-MM-DD"
  modules: LabModule[];
};

// ── Redis KV schema (documented as types) ────────────────────────────────────
// Key: "layout:{YYYY-MM-DD}"       → JSON<LabLayout>
// Key: "layout:history"            → JSON<string[]>  (array of date strings)
// Key: "suggestions:{YYYY-MM-DD}" → JSON<Suggestion[]>

export type Suggestion = {
  id: string;
  author: string;
  commentId: string;
  moduleType: ModuleType;
  description: string;
  votes: number;
  submittedAt: string; // ISO timestamp
};

// ── HTTP response shapes ──────────────────────────────────────────────────────

export type GetLayoutResponse = {
  type: 'layout';
  layout: LabLayout;
  username: string;
  postId: string;
};

export type GetSuggestionsResponse = {
  type: 'suggestions';
  suggestions: Suggestion[];
  date: string;
};

export type SubmitSuggestionResponse = {
  type: 'suggestion-submitted';
  suggestion: Suggestion;
};

export type StabilizedResponse = {
  type: 'stabilized';
  date: string;
  username: string;
};

// Keep the old counter types used by the template's example route
export type IncrementResponse = { type: 'increment'; count: number; postId: string };
export type DecrementResponse = { type: 'decrement'; count: number; postId: string };
export type InitResponse     = { type: 'init';      count: number; postId: string; username: string };
