import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { buildIndexedEvidence, MAX_EVIDENCE_BYTES } from "../src/lib/indexed-evidence";

const content = "Fictional indexed note: discovery only.";
const path = "fictional/planning.md";
const retrievedAt = "2026-12-31T12:00:00.000Z";
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const row = { path, content, hash: hash(content), modified_at: "2026-12-29T12:00:00.000Z", indexed_at: "2026-12-30 12:00:00" };

describe("indexed evidence envelope", () => {
  it("preserves the indexed text, its hash, and distinct timestamps", () => {
    const r = buildIndexedEvidence(path, row, retrievedAt);
    expect(r).toEqual({ ok: true, evidence: { version: 1, provider: "the-hub", kind: "indexed-text", path,
      retrievedAt, indexedAt: "2026-12-30T12:00:00.000Z", modifiedAt: row.modified_at,
      sourceRevision: null, contentSha256: row.hash, content } });
  });
  it("fails closed for missing or mismatched path", () => {
    expect(buildIndexedEvidence(path, undefined, retrievedAt)).toEqual({ok:false,error:"artifact_not_found"});
    expect(buildIndexedEvidence("other.md", row, retrievedAt)).toEqual({ok:false,error:"artifact_not_found"});
  });
  it("rejects empty, oversized and corrupted indexed text", () => {
    expect(buildIndexedEvidence(path, {...row,content:" "}, retrievedAt)).toEqual({ok:false,error:"no_indexed_text"});
    expect(buildIndexedEvidence(path, {...row,content:"é".repeat(MAX_EVIDENCE_BYTES)}, retrievedAt)).toEqual({ok:false,error:"indexed_text_too_large"});
    expect(buildIndexedEvidence(path, {...row,hash:"0".repeat(64)}, retrievedAt)).toEqual({ok:false,error:"indexed_hash_mismatch"});
  });
  it("rejects invalid metadata and index timestamps after retrieval", () => {
    for (const invalid of [{indexed_at:"invalid"}, {indexed_at:"2027-01-01 12:00:00"}, {modified_at:"2026-02-30T12:00:00.000Z"}]) {
      expect(buildIndexedEvidence(path, {...row,...invalid}, retrievedAt)).toEqual({ok:false,error:"invalid_index_metadata"});
    }
  });
});
