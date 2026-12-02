import { describe, expect, it } from "vitest";

import type { QuizRunDraft } from "@/api/types";

import {
  canSend,
  choiceOf,
  isRunWorking,
  rejection,
  toDecision,
  withChoice,
  type Choices,
} from "./run-model";

function draft(overrides: Partial<QuizRunDraft> = {}): QuizRunDraft {
  const question = {
    topic: "Indexes",
    section: "",
    text: "Q",
    options: [],
    explanation: "E",
    quote: "quote",
  };
  return {
    round: 2,
    last_round: false,
    approved_count: 0,
    questions: [
      { ...question, index: 0 },
      { ...question, index: 2 },
      { ...question, index: 4 },
    ],
    ...overrides,
  };
}

function choose(...entries: [number, "approve" | "change" | "drop", string?][]): Choices {
  return entries.reduce<Choices>(
    (choices, [index, verdict, comment]) =>
      withChoice(choices, index, { verdict, comment: comment ?? "" }),
    new Map(),
  );
}

describe("quiz run model", () => {
  it("treats queued, running and resuming runs as being worked on", () => {
    expect(
      ["queued", "running", "resuming", "awaiting_review", "approved", "failed"].map(isRunWorking),
    ).toEqual([true, true, true, false, false, false]);
  });

  it("skips every question until the teacher chooses", () => {
    expect(choiceOf(new Map(), 3)).toEqual({ verdict: "drop", comment: "" });
  });

  it("builds the decision with the round, the approved indexes and the notes", () => {
    const choices = choose([4, "approve"], [0, "approve"], [2, "change", "  too easy  "]);
    expect(toDecision(draft(), choices)).toEqual({
      round: 2,
      reject: false,
      approved: [0, 4],
      comments: { 2: "too easy" },
    });
  });

  it("ignores notes in the last round and choices for questions that were not shown", () => {
    const choices = choose([0, "approve"], [2, "change", "note"], [9, "approve"]);
    expect(toDecision(draft({ last_round: true }), choices)).toEqual({
      round: 2,
      reject: false,
      approved: [0],
      comments: {},
    });
  });

  it("sends only when something is kept and every change has a note", () => {
    expect(canSend(new Map())).toBe(false);
    expect(canSend(choose([0, "drop"]))).toBe(false);
    expect(canSend(choose([0, "approve"]))).toBe(true);
    expect(canSend(choose([0, "approve"], [2, "change", "  "]))).toBe(false);
    expect(canSend(choose([2, "change", "harder"]))).toBe(true);
  });

  it("rejects everything for the current round", () => {
    expect(rejection(draft())).toEqual({ round: 2, reject: true, approved: [], comments: {} });
  });
});
