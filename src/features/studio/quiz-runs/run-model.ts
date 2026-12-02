import type { QuizRunDecision, QuizRunDraft } from "@/api/types";

export const RUN_STATUS = {
  queued: "queued",
  running: "running",
  awaitingReview: "awaiting_review",
  resuming: "resuming",
  approved: "approved",
  rejected: "rejected",
  failed: "failed",
} as const;

const WORKING_STATUSES: readonly string[] = [
  RUN_STATUS.queued,
  RUN_STATUS.running,
  RUN_STATUS.resuming,
];

export function isRunWorking(status: string): boolean {
  return WORKING_STATUSES.includes(status);
}

export type Verdict = "approve" | "change" | "drop";

export interface Choice {
  verdict: Verdict;
  comment: string;
}

export type Choices = ReadonlyMap<number, Choice>;

const DEFAULT_CHOICE: Choice = { verdict: "drop", comment: "" };

export function choiceOf(choices: Choices, index: number): Choice {
  return choices.get(index) ?? DEFAULT_CHOICE;
}

export function withChoice(choices: Choices, index: number, patch: Partial<Choice>): Choices {
  return new Map(choices).set(index, { ...choiceOf(choices, index), ...patch });
}

function verdictsOf(choices: Choices, verdict: Verdict): [number, Choice][] {
  return [...choices.entries()].filter(([, choice]) => choice.verdict === verdict);
}

export function countVerdict(choices: Choices, verdict: Verdict): number {
  return verdictsOf(choices, verdict).length;
}

export function lacksComment(choices: Choices): boolean {
  return verdictsOf(choices, "change").some(([, choice]) => choice.comment.trim() === "");
}

export function canSend(choices: Choices): boolean {
  const kept = countVerdict(choices, "approve") + countVerdict(choices, "change");
  return kept > 0 && !lacksComment(choices);
}

export function toDecision(draft: QuizRunDraft, choices: Choices): QuizRunDecision {
  const shown = new Set(draft.questions.map((question) => question.index));
  const asked = [...choices.entries()].filter(([index]) => shown.has(index));
  const approved = asked
    .filter(([, choice]) => choice.verdict === "approve")
    .map(([index]) => index)
    .sort((first, second) => first - second);
  const comments = Object.fromEntries(
    draft.last_round
      ? []
      : asked
          .filter(([, choice]) => choice.verdict === "change")
          .map(([index, choice]) => [index, choice.comment.trim()]),
  );
  return { round: draft.round, reject: false, approved, comments };
}

export function rejection(draft: QuizRunDraft): QuizRunDecision {
  return { round: draft.round, reject: true, approved: [], comments: {} };
}
