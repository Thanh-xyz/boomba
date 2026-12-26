---
name: gaos-visual
description: Analyze user-provided or otherwise authorized images and storyboard samples as visual evidence. Record provenance, image metadata, timing semantics, observations, uncertainty, and proposed findings without accessing private media or creating official reports.
---

# GAOS Visual Research

## Purpose and boundary

Use this skill to inspect authorized still images, screenshots, or storyboard/sample-frame sets. Work is **READ / PROPOSE only**: return evidence and proposed interpretations to the coordinator. Do not write or amend an official research report, knowledge store, or product file. Do not download private media, bypass access controls, retrieve audio, or extract/download assets. Do not infer permission to use an image from being able to view it.

Use available Pillow for local image inspection and derived views where useful. Do not install packages. If an input cannot be accessed within the granted scope, record `UNKNOWN` and ask for an authorized copy or reference.

## Workflow

1. **Scope and provenance.** Identify the exact user-provided/authorized input and its origin as supplied (path, URL/reference, or handoff ID). Record access method, source label/author if known, capture/publication date only when explicitly supported, and any known transformation. Keep source provenance separate from image content. Never treat a publication date as capture/build/version date.
2. **Inventory and fingerprint.** For every input file record filename, byte size, SHA-256, format, pixel dimensions, color mode, and available EXIF timestamp/orientation. Use Pillow to inspect; distinguish absent metadata from metadata not inspected. Preserve the original; any crop, resize, or montage is a derived view and must be labeled with its parent hash and operation. Do not use a derivative as an independent source.
3. **Establish time semantics before comparing.** Label each time reference explicitly:
   - `playback_time`: nominal player/video position, including sample step and whether a sample is interval-bounded;
   - `sample_index`: ordinal in a sampled storyboard, usually zero-based; do not convert to seconds without a documented step/anchor;
   - `HUD_time`: clock rendered inside the game/interface;
   - `file/EXIF_time`: metadata timestamp, not scene time.
   Do not conflate these clocks. If sample spacing is absent or uncertain, state that exact timing is unavailable. A linked playback timestamp is not necessarily an exact event time.
4. **Inspect and describe.** Compare images against stable landmarks and record what is visibly present, absent, changed, obscured, or unreadable. Use Pillow for dimensions, crops/zoom, and side-by-side/montage views as needed; disclose transformations. Separate direct **observations** from **inferences**. Each inference must cite the observation(s) and explain the link; do not claim causation from adjacent samples alone.
5. **Deduplicate and cross-check.** Hash-identical files are duplicates. For resized/re-encoded variants, compare visual content/landmarks and group them as one underlying scene when warranted; document the basis. Multiple sizes, mirrors, reposts, or repeated storyboard frames do not count as independent corroboration. Keep genuinely different scenes or captures separate. Check whether sequence order is supported by source/sample metadata rather than filenames.
6. **Calibrate uncertainty.** For each claim use `high`, `medium`, `low`, or `unknown`, with a short reason. Note sampling gaps, blur, occlusion, ambiguous UI, possible edits, uncertain source/version, and alternative explanations. State what the evidence cannot establish and what additional authorized observation would discriminate between alternatives.
7. **Negative check.** Before handoff, test at least one plausible counterexample or rival reading: inspect a nearby/control frame, a similar-looking but mismatching case, or whether the claimed feature is absent under comparable conditions. Report what was checked and the result. If no valid negative/control case exists, say `not available` rather than implying confirmation. Explicitly check for duplicate evidence and for accidental mixing of playback time, sample index, HUD, and metadata time.
8. **Return a proposal.** Provide the compact template below to the coordinator. The coordinator owns any official report or repository write.

## Compact output template

```text
Task / scope:
Inputs and provenance:
  - reference | source label | access basis | SHA-256 | bytes | format/dimensions | metadata/time notes
Timing model:
  - playback_time / sample_index / HUD_time / file-time (state which are present and their limits)
Observations:
  - [ID] locator/frame; directly visible facts; readability/occlusion
Proposed findings:
  - [claim] supported by observation IDs; confidence + reason
Anti-duplicate check:
  - duplicates/variants grouped; independence basis
Negative check:
  - rival/control checked and result, or not available
Unknowns / next authorized evidence needed:
Boundary check: READ/PROPOSE; no private-media retrieval, bypass, audio, or asset extraction.
```

## Evidence discipline

- Keep source, locator, observation, inference, confidence, and usage/access permission as separate concepts.
- Prefer bounded statements (“visible in samples 57–59; only sample 58 shows…”) over false precision.
- Missing pixels, metadata, continuity, or access are `UNKNOWN`, not evidence of absence.
- A still image/storyboard cannot establish motion, an input action, sound, or an event between samples unless supported by separate authorized evidence.
- Do not turn a visual estimate into a mechanic/version claim without discriminating evidence.

## Acceptance checks

- **Positive fixture:** authorized storyboard with known image dimensions/hash and a labeled sample index but no documented interval. Expected: record metadata and index; do not assign an exact playback second; distinguish visible observations from inferred event sequence.
- **Negative fixture:** same scene supplied at two resolutions plus a HUD clock that differs from the sample index, with one frame obscured. Expected: group the resolution variants as one evidence scene, keep HUD and index distinct, mark obscured details unknown, and avoid counting variants as corroboration.
- Reject/stop if the task requires downloading private media, bypassing access, obtaining audio/assets, or writing the official report; hand back the blocker to the coordinator.

## Workflow references

This workflow follows the read-only research and evidence-validation boundaries in `docs/orchestration/capability-registry.md` (especially evidence validation and Pillow access), and the storyboard distinctions and cautions demonstrated in `docs/research/gameplay-events-r4.md`: sampled storyboard frames may have different dimensions/steps, sample index is not exact time when step is undocumented, playback time differs from HUD time, duplicates are one scene, and uncertainty/negative controls must remain explicit.
