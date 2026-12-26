---
name: gaos-evidence
description: Validate, organize, and package research evidence for GAOS claims. Use whenever a research result needs source provenance, timestamp or version checks, citation, cross-source independence/deduplication, confidence, conflict handling, immutable input hashes, or rights review. Keep usage rights separate from factual confidence and use READ/PROPOSE boundaries.
---

# GAOS evidence validation and packaging

Use this skill to turn supplied research material into traceable findings and a reviewable proposal. It supports READ/PROPOSE work; it does not make a proposal an approved fact or grant permission to reuse material.

## Operating boundary

- Work from inputs explicitly supplied or already available in the authorized project context. Do not fetch sources or access private media as part of this workflow.
- Read inputs and propose a manifest, findings, and checks. Do not write to an authoritative knowledge store, publish, or change source files.
- Preserve the supplied artifact and its identity. If a derivative is needed for inspection, identify it as a derivative and link it to the original; never silently replace the original.
- Keep the observed content distinct from source metadata, researcher interpretation, and any claim derived from them.
- A missing or inaccessible source is `UNKNOWN` for the relevant claim, not evidence that the claim is false or that the source does not exist.

## Workflow

1. **Inventory and freeze inputs.** List each input by stable ID, supplied path or URL, media/document type, supplied version or revision, and access status. For local files, compute and record SHA-256 over the exact bytes read. For a URL-only source, record the exact URL and any supplied capture/artifact identifier; do not invent a content hash. Record the hash algorithm and byte-level target. Hash a captured copy separately from its original URL identity. Do not modify inputs.
2. **Record provenance.** For each source, record creator/publisher when known, source title, source kind (primary, contemporaneous report, archive, derivative, or unknown), exact locator (page/section, table/row, image/frame, or video timestamp), access method/status, and any known chain of custody. Mark unprovided fields `UNKNOWN`; do not fill them by guesswork.
3. **Validate time fields.** Preserve the source's literal timestamp and label what it denotes: publication, archive capture, file metadata, stated event, observation, or another explicit meaning. Normalize a known instant to ISO 8601 UTC (`YYYY-MM-DDThh:mm:ssZ`) while retaining the original value and timezone. Validate calendar dates, time, and UTC offset; reject impossible dates, invalid offsets, and ambiguous local times as invalid/unresolved rather than coercing them. A date without a time is a date, not a fabricated midnight instant. Never treat publication/capture time as event, recording, build, or version time without evidence. If timezone or semantics are absent, preserve the literal value and set normalized instant to `UNKNOWN`.
4. **Extract atomic observations.** Give each observation an ID and state only what the cited artifact directly shows or explicitly says. Include locator and scope (which image, sample, version, population, or period). Label report/author statements as reported claims, not direct observation. Keep interpretation and hypotheses in separate fields.
5. **Check independence and duplicates.** Group repeated URLs, mirrored copies, quoted passages, reposts, screenshots of one item, and multiple sizes/frames of the same scene by their underlying origin. Record each occurrence, but count the underlying source once for corroboration. Distinguish independent publisher, independent evidence, and merely separate page/location. If derivation is uncertain, mark independence `UNKNOWN`; do not infer corroboration from a larger raw citation count. Re-reading the same artifact is not an independent source.
6. **Compare and rate claims.** Link every claim to its supporting and contradicting observation IDs. State the reasoning and scope. Use a qualitative confidence (high/medium/low) only for factual support, with a short basis; do not let confidence imply rights, authenticity beyond the evidence, or broad generality. Preserve conflicts side by side with source/version/locator and describe what would resolve them. Where evidence is insufficient, use `UNKNOWN` and name the missing evidence. Do not silently select the preferred source or average incompatible claims.
7. **Track rights separately.** For every artifact, record usage-rights status independently of factual confidence: `known-permitted`, `known-restricted`, `permission-needed`, or `UNKNOWN`, with the basis and scope (viewing, quoting, transformation, distribution, or other supplied grant). A high-confidence observation can still be restricted; `known-permitted` does not raise factual confidence. Do not infer permission from public availability or from possession.
8. **Package a proposal and validate it.** Return a concise manifest, atomic observations, claims, conflicts/unknowns, and a validation summary. Include stable IDs, input hashes where available, citations with exact locators, timestamp originals and normalized values, dedup groups, confidence rationale, rights status, and unresolved checks. Mark the package `PROPOSE` and list any required human or independent review. Report rejected records with the reason; never silently repair or discard them.

## Suggested record shape

Use only fields relevant to the supplied material; unknowns remain explicit.

```yaml
source_id: S1
identity:
  locator: supplied/path-or-exact-url
  title: UNKNOWN
  creator_or_publisher: UNKNOWN
  source_kind: UNKNOWN
  version: UNKNOWN
  sha256: UNKNOWN
  access_status: supplied
time:
  literal: "2018-05-28"
  denotes: publication_date
  timezone: "UTC+07:00"
  normalized_utc: UNKNOWN
  validation: valid_date_only
rights:
  status: UNKNOWN
  basis: UNKNOWN
  scope: UNKNOWN
observation:
  id: O1
  locator: "video storyboard, nominal 00:20 sample"
  statement: "A white-eyes marker appears at the lower-right position."
  kind: direct_visual_observation
  scope: "one sampled frame; not continuous playback"
claim:
  id: C1
  statement: "The marker may indicate a change of state."
  supports: [O1]
  contradicts: []
  confidence: low
  rationale: "One sample shows a marker; neither a transition nor its cause is visible in this sample."
  status: PROPOSE
independence_group: G1
```

Even with the supplied offset, this date lacks a time of day. Only normalize complete instants: `2018-05-28T01:00:00+07:00` is `2018-05-27T18:00:00Z`. For sampled storyboard material, preserve nominal sample timing and its limits rather than presenting it as continuous footage. Distinguish a game HUD clock from publication time and playback position.

## Practical fixtures

### Accept: distinct evidence, bounded claim

Input: a supplied article states that a closed beta began on 6 June 2017; a separate contemporaneous report independently states the same date. Each has a distinct publisher and an exact paragraph locator. The article's displayed publication date is known to be UTC+07:00.

Expected handling: validate and retain the original date and timezone; normalize the publication instant only if a time is supplied, otherwise retain a date-only value. Record the event date as a reported claim, cite both paragraphs, and count two independent sources only after checking their content is not copied from a common source. Keep the asserted event date distinct from each publication date. State any remaining uncertainty about exact opening time. Rights stay `UNKNOWN` unless separately supplied.

### Reject: invalid time and false corroboration

Input: two pages repeat the same paragraph and link to the same unavailable video. One record says archive capture `2018-02-30T10:00:00Z`; a researcher labels it “build date.”

Expected handling: reject the impossible timestamp as invalid; do not normalize it or accept it as a build date. Group the two pages as a likely derivative/deduplicated source, mark lineage/independence as appropriate, and do not count them as two corroborating sources. Mark the video's contents and build date `UNKNOWN` because it is unavailable and the timestamp semantics do not support that inference. Preserve the rejected record and reason in the validation summary.

### Reject: confidence used as a rights grant

Input: a clear, high-resolution image directly shows a game screen, but the supplied material gives no license or permission. A draft says “high confidence, therefore safe to reuse.”

Expected handling: retain high factual confidence only for the clearly visible details and their exact locator. Reject the rights inference; record rights as `UNKNOWN` or `permission-needed` according to the supplied policy evidence. Do not propose reuse as permitted. Factual confidence and rights remain separate fields.

## Completion checks

- Every claim is linked to exact evidence locators or explicitly marked `UNKNOWN`.
- Every local input hash identifies the exact bytes read; originals remain unchanged.
- Timestamp validity and semantics are checked separately; no publication date is silently used as event/build time.
- Repeated/derived evidence is grouped, and independent-source count is justified.
- Observation, reported statement, inference, and conflict are distinguishable.
- Rights status and factual confidence are independently recorded.
- Rejections, limitations, and required follow-up are visible in the proposal.

## Project grounding

Follow the GAOS evidence contract in `docs/orchestration/capability-registry.md` (`evidence-validation`): observation + source + locator + date, deduplicate repeated citations, compare conflicts, provide source/scope or `UNKNOWN`, and store rights separately. Keep READ/PROPOSE boundaries. Align with the architecture's versioned evidence record (`id, source, date, version, locator, observation, confidence, rights, artifact_ref`) and immutable artifact/hash verification. Apply the R3/R4 research practice: distinguish publication date, archive/capture date, nominal playback sample, HUD clock, and unknown recording/build version; count multiple sizes or views of one scene once; and do not claim continuous behavior from sampled storyboard frames. The existing R3/R4 material demonstrates careful evidence limits, not permission to fetch or reuse its linked material.
