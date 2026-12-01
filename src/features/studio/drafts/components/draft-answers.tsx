import { Check, X } from "lucide-react";

import type { DraftQuestion } from "@/api/types";

import { questionTypeLabel } from "../draft-model";

export function DraftAnswers({ question }: { question: DraftQuestion }) {
  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-4">
      <p className="text-small font-semibold text-muted">
        {questionTypeLabel(question.question_type)}
      </p>
      {question.options.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {question.options.map((option, position) => (
            <li key={`${position}-${option.text}`} className="flex items-start gap-2">
              {option.is_correct ? (
                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-success-ink" />
              ) : (
                <X aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted" />
              )}
              <span>
                <span className={option.is_correct ? "font-semibold" : undefined}>
                  {option.text}
                </span>
                <span
                  className={option.is_correct ? "ml-2 text-small text-success-ink" : "sr-only"}
                >
                  {option.is_correct ? "Correct" : "Wrong"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-small whitespace-pre-line text-ink-soft">
        <span className="font-semibold">Explanation: </span>
        {question.explanation}
      </p>
    </div>
  );
}
