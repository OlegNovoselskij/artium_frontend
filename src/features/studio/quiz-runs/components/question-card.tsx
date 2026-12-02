import { Check, X } from "lucide-react";

import type { QuizRunQuestion } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextareaField } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";

import type { Choice, Verdict } from "../run-model";

const VERDICT_LABELS: Record<Verdict, string> = {
  approve: "Add",
  change: "Change",
  drop: "Skip",
};

const FINAL_ROUND_VERDICTS: readonly Verdict[] = ["approve", "drop"];
const ALL_VERDICTS: readonly Verdict[] = ["approve", "change", "drop"];
const COMMENT_MAX_LENGTH = 1000;

interface QuestionCardProps {
  question: QuizRunQuestion;
  position: number;
  choice: Choice;
  lastRound: boolean;
  disabled: boolean;
  onChange: (patch: Partial<Choice>) => void;
}

export function QuestionCard({
  question,
  position,
  choice,
  lastRound,
  disabled,
  onChange,
}: QuestionCardProps) {
  const verdicts = lastRound ? FINAL_ROUND_VERDICTS : ALL_VERDICTS;
  const commentMissing = choice.verdict === "change" && choice.comment.trim() === "";

  return (
    <li className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-small font-semibold text-muted">Question {position}</span>
        <Badge tone="neutral" className="h-auto py-1 whitespace-normal">
          {question.topic}
        </Badge>
      </div>
      <h3 className="text-h3 break-words">{question.text}</h3>
      <ul className="flex flex-col gap-1.5">
        {question.options.map((option, optionPosition) => (
          <li key={`${optionPosition}-${option.text}`} className="flex items-start gap-2">
            {option.is_correct ? (
              <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-success-ink" />
            ) : (
              <X aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted" />
            )}
            <span>
              <span className={option.is_correct ? "font-semibold" : undefined}>{option.text}</span>
              <span className={option.is_correct ? "ml-2 text-small text-success-ink" : "sr-only"}>
                {option.is_correct ? "Correct" : "Wrong"}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-small whitespace-pre-line text-ink-soft">
        <span className="font-semibold">Explanation: </span>
        {question.explanation}
      </p>
      <figure className="rounded-control bg-sunken px-3 py-2.5">
        <blockquote className="text-small break-words text-ink-soft">{question.quote}</blockquote>
        {question.section ? (
          <figcaption className="mt-1 text-micro text-muted">From: {question.section}</figcaption>
        ) : null}
      </figure>
      <SegmentedControl
        label={`Decision for question ${position}`}
        value={choice.verdict}
        options={verdicts.map((verdict) => ({ value: verdict, label: VERDICT_LABELS[verdict] }))}
        onChange={(verdict) => {
          onChange({ verdict });
        }}
        className={cn(disabled && "pointer-events-none opacity-55")}
      />
      {choice.verdict === "change" ? (
        <TextareaField
          label="What should change"
          hint="The agents rewrite this question using your note and bring it back."
          error={commentMissing ? "Write what to change, or choose Skip." : undefined}
          maxLength={COMMENT_MAX_LENGTH}
          value={choice.comment}
          disabled={disabled}
          onChange={(event) => {
            onChange({ comment: event.target.value });
          }}
        />
      ) : null}
    </li>
  );
}
