import { useQuery } from "@tanstack/react-query";
import { Bot } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { DraftSkeleton } from "@/features/studio/drafts/components/draft-panel";
import type { DraftTarget } from "@/features/studio/drafts/components/draft-review";
import { QuizRequired } from "@/features/studio/drafts/components/quiz-required";

import { runQuery, runsQuery } from "../api";
import { RunResult } from "./run-result";
import { StartRunButton } from "./start-run-button";

const LOAD_ERROR_TITLE = "Could not load the quiz run";

function LatestRun({ runId, target }: { runId: number; target: DraftTarget }) {
  const run = useQuery(runQuery(runId));

  if (run.data) return <RunResult run={run.data} target={target} />;
  if (run.isError) {
    return (
      <ErrorState
        error={run.error}
        title={LOAD_ERROR_TITLE}
        onRetry={() => {
          void run.refetch();
        }}
      />
    );
  }
  return <DraftSkeleton />;
}

export function RunPanel({ target }: { target: DraftTarget }) {
  const runs = useQuery(runsQuery(target.materialId));

  if (runs.isPending) return <DraftSkeleton />;
  if (runs.isError) {
    return (
      <ErrorState
        error={runs.error}
        title={LOAD_ERROR_TITLE}
        onRetry={() => {
          void runs.refetch();
        }}
      />
    );
  }
  const latest = runs.data[0];
  if (!latest) {
    return (
      <div className="flex flex-col gap-4">
        {target.quizId === null ? (
          <QuizRequired courseId={target.courseId} moduleId={target.moduleId} />
        ) : null}
        <EmptyState
          icon={Bot}
          title="No quiz run yet"
          description="AI agents read this file, write quiz questions with a quote from the text, and check them. You decide which questions reach the quiz and can ask for rewrites. Nothing reaches students without your approval."
          action={
            <StartRunButton
              materialId={target.materialId}
              label="Write quiz questions"
              disabled={target.quizId === null}
            />
          }
        />
      </div>
    );
  }
  return <LatestRun key={latest.id} runId={latest.id} target={target} />;
}
