import type { DraftQuestion, Material } from "@/api/types";

export const GENERATION_STATUS = {
  pending: "pending",
  queued: "queued",
  ready: "ready",
  failed: "failed",
  approved: "approved",
  rejected: "rejected",
} as const;

export type TextState =
  | { kind: "ready" }
  | { kind: "working" }
  | { kind: "unavailable"; reason: string }
  | { kind: "off" };

type TextStatus = NonNullable<Material["processing_status"]>;

const WORKING: TextState = { kind: "working" };

function unavailable(reason: string): TextState {
  return { kind: "unavailable", reason };
}

const TEXT_STATES: Record<TextStatus, TextState> = {
  pending: WORKING,
  queued: WORKING,
  done: { kind: "ready" },
  needs_ocr: unavailable("Scanned file, no text to use"),
  no_text: unavailable("No text found in the file"),
  skipped: unavailable("No text: this file type or size is not supported"),
  failed: unavailable("Text extraction failed"),
};

export function textState(status: Material["processing_status"]): TextState {
  return status ? TEXT_STATES[status] : { kind: "off" };
}

export function isExtracting(materials: readonly Material[]): boolean {
  return materials.some((material) => textState(material.processing_status).kind === "working");
}

export function isWriting(status: string): boolean {
  return status === GENERATION_STATUS.pending || status === GENERATION_STATUS.queued;
}

const QUESTION_TYPE_LABELS: Record<DraftQuestion["question_type"], string> = {
  single_choice: "Single choice",
  multiple_choice: "Multiple choice",
  open_text: "Open answer",
};

export function questionTypeLabel(type: DraftQuestion["question_type"]): string {
  return QUESTION_TYPE_LABELS[type];
}

export function questionsCount(count: number): string {
  return count === 1 ? "1 question" : `${count} questions`;
}

export function toggled(selected: ReadonlySet<number>, index: number): Set<number> {
  const next = new Set(selected);
  if (!next.delete(index)) next.add(index);
  return next;
}

export function approvalIndexes(selected: ReadonlySet<number>): number[] {
  return [...selected].sort((first, second) => first - second);
}
