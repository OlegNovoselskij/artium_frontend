import { useState } from "react";

import type { StudyDraft } from "@/api/types";
import { Button } from "@/components/ui/button";
import { CheckboxCard } from "@/components/ui/checkbox-card";

import { approvalIndexes, questionsCount, toggled } from "../draft-model";
import { useApproveDraft, useRejectDraft } from "../hooks";
import { DraftAnswers } from "./draft-answers";
import { QuizRequired } from "./quiz-required";

export interface DraftTarget {
  courseId: number;
  moduleId: number;
  materialId: number;
  quizId: number | null;
}

interface DraftReviewProps {
  generationId: number;
  draft: StudyDraft;
  target: DraftTarget;
}

export function DraftReview({ generationId, draft, target }: DraftReviewProps) {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const approve = useApproveDraft(target.courseId, target.materialId, target.quizId);
  const rejection = useRejectDraft(target.materialId);
  const allSelected = selected.size === draft.questions.length;
  const busy = approve.isPending || rejection.isPending;

  return (
    <section aria-labelledby="draft-questions-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="draft-questions-heading" className="text-h2">
          Questions
        </h2>
        <Button
          variant="link"
          onClick={() => {
            setSelected(new Set(allSelected ? [] : draft.questions.keys()));
          }}
        >
          {allSelected ? "Clear selection" : "Select all"}
        </Button>
      </div>
      <ol className="flex flex-col gap-3">
        {draft.questions.map((question, index) => (
          <li
            key={`${index}-${question.text}`}
            className="rounded-card border border-line bg-surface"
          >
            <CheckboxCard
              id={`draft-question-${index}`}
              label={question.text}
              className="border-0"
              checked={selected.has(index)}
              onCheckedChange={() => {
                setSelected((current) => toggled(current, index));
              }}
            />
            <DraftAnswers question={question} />
          </li>
        ))}
      </ol>
      {target.quizId === null ? (
        <QuizRequired courseId={target.courseId} moduleId={target.moduleId} />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={busy || selected.size === 0 || target.quizId === null}
          onClick={() => {
            approve.mutate({ generationId, indexes: approvalIndexes(selected) });
          }}
        >
          {approve.isPending ? "Adding to quiz" : "Add selected to quiz"}
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            void rejection.reject(generationId);
          }}
        >
          Reject draft
        </Button>
        <p aria-live="polite" className="text-small text-muted">
          {questionsCount(selected.size)} selected
        </p>
      </div>
    </section>
  );
}
