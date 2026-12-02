import { useState } from "react";

import type { QuizRun, QuizRunDraft } from "@/api/types";
import { Button } from "@/components/ui/button";
import type { DraftTarget } from "@/features/studio/drafts/components/draft-review";
import { QuizRequired } from "@/features/studio/drafts/components/quiz-required";
import { questionsCount } from "@/features/studio/drafts/draft-model";

import { useDecideRun, useRejectRun } from "../hooks";
import {
  canSend,
  choiceOf,
  countVerdict,
  rejection,
  toDecision,
  withChoice,
  type Choices,
} from "../run-model";
import { QuestionCard } from "./question-card";

interface RunReviewProps {
  run: QuizRun;
  draft: QuizRunDraft;
  target: DraftTarget;
}

export function RunReview({ run, draft, target }: RunReviewProps) {
  const [choices, setChoices] = useState<Choices>(new Map());
  const decision = useDecideRun(target.materialId);
  const rejected = useRejectRun(target.materialId);
  const busy = decision.isPending || rejected.isPending;
  const approved = countVerdict(choices, "approve");
  const changing = countVerdict(choices, "change");

  return (
    <section aria-labelledby="run-questions-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="run-questions-heading" className="text-h2">
          Questions, round {draft.round}
        </h2>
        {draft.approved_count > 0 ? (
          <p className="text-small text-muted">
            {questionsCount(draft.approved_count)} already approved in earlier rounds
          </p>
        ) : null}
      </div>
      <p className="rounded-control bg-brand-50 px-3 py-2.5 text-small text-brand-700">
        {draft.last_round
          ? "This is the last round. Add the questions you want; the rest are skipped."
          : "Add the questions you want. Choose Change and write a note to have a question rewritten. Questions left on Skip are not added."}
      </p>
      <ol className="flex flex-col gap-3">
        {draft.questions.map((question, position) => (
          <QuestionCard
            key={`${draft.round}-${question.index}`}
            question={question}
            position={position + 1}
            choice={choiceOf(choices, question.index)}
            lastRound={draft.last_round}
            disabled={busy}
            onChange={(patch) => {
              setChoices((current) => withChoice(current, question.index, patch));
            }}
          />
        ))}
      </ol>
      {target.quizId === null ? (
        <QuizRequired courseId={target.courseId} moduleId={target.moduleId} />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={busy || !canSend(choices) || target.quizId === null}
          onClick={() => {
            decision.mutate({ runId: run.id, decision: toDecision(draft, choices) });
          }}
        >
          {decision.isPending ? "Sending decision" : "Send decision"}
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            void rejected.reject(run.id, rejection(draft));
          }}
        >
          Reject all
        </Button>
        <p aria-live="polite" className="text-small text-muted">
          {questionsCount(approved)} to add, {changing} to rewrite
        </p>
      </div>
    </section>
  );
}
