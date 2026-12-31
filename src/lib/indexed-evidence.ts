// A bounded snapshot of indexed text, not a live file read or proof of authority.
import { createHash } from "node:crypto";

export const MAX_EVIDENCE_BYTES = 256 * 1024;

export interface IndexedEvidenceRow {
  path: string;
  content: string;
  hash: string;
  modified_at: string;
  indexed_at: string;
}

function canonicalIso(value: string): string | null {
  if (typeof value !== "string") return null;
  const t = Date.parse(value);
  return Number.isFinite(t) && new Date(t).toISOString() === value ? value : null;
}

export function buildIndexedEvidence(path: string, row: IndexedEvidenceRow | undefined, retrievedAt: string) {
  if (!row || row.path !== path) return { ok: false as const, error: "artifact_not_found" };
  if (!row.content.trim()) return { ok: false as const, error: "no_indexed_text" };
  if (Buffer.byteLength(row.content, "utf8") > MAX_EVIDENCE_BYTES) {
    return { ok: false as const, error: "indexed_text_too_large" };
  }
  const digest = createHash("sha256").update(row.content, "utf8").digest("hex");
  if (digest !== row.hash) return { ok: false as const, error: "indexed_hash_mismatch" };
  // SQLite datetime('now') records UTC seconds; scanner records canonical ISO milliseconds.
  const indexedAt = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(row.indexed_at)
    ? canonicalIso(row.indexed_at.replace(" ", "T") + ".000Z") : null;
  const modifiedAt = canonicalIso(row.modified_at);
  if (!indexedAt || !modifiedAt || !canonicalIso(retrievedAt) || indexedAt > retrievedAt) {
    return { ok: false as const, error: "invalid_index_metadata" };
  }
  return {
    ok: true as const,
    evidence: {
      version: 1,
      provider: "the-hub",
      kind: "indexed-text",
      path: row.path,
      retrievedAt,
      indexedAt,
      modifiedAt,
      sourceRevision: null,
      contentSha256: digest,
      content: row.content,
    },
  };
}
