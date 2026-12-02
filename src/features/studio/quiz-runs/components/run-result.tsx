import { CircleCheck, CircleSlash, LoaderCircle, RotateCcw, TriangleAlert } from "lucide-react";
import { Link } from "react-router";

import type { QuizRun } from "@/api/types";
import { Button } from "@/components/ui/button";
import type { DraftTarget } from "@/features/studio/drafts/components/draft-review";
import { QuizRequired } from "@/features/studio/drafts/components/quiz-required";
import { questionsCount } from "@/features/studio/drafts/draft-model";

import { useRefreshWhenApproved, useRetryRun } from "../hooks";
import { RUN_STATUS, isRunWorking } from "../run-model";
import { RunReview } from "./run-review";
import { StartRunButton } from "./start-run-button";

interface RunResultProps {
  run: QuizRun;
  target: DraftTarget;
}

const WORKING_TITLES: Record<string, string> = {
  [RUN_STATUS.queued]: "Waiting for the agents",
  [RUN_STATUS.running]: "The agents are writing questions",
  [RUN_STATUS.resuming]: "The agents are applying your decision",
};

function Working({ status }: { status: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-card border border-line bg-surface p-6"
    >
      <LoaderCircle
        aria-hidden="true"
        className="mt-1 size-5 shrink-0 animate-spin text-brand-600 motion-reduce:animate-none"
      />
      <div>
        <h2 className="text-h3">{WORKING_TITLES[status] ?? "Working"}</h2>
        <p className="mt-1 text-muted">
          This takes a few minutes. The page updates by itself, you can also leave it and come back
          later.
        </p>
      </div>
    </div>
  );
}

function Failed({ run, target }: RunResultProps) {
  const retry = useRetryRun(target.materialId);
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-6"
    >
      <TriangleAlert aria-hidden="true" className="size-5 text-danger-600" />
      <h2 className="text-h3">The run stopped</h2>
      <p className="max-w-prose text-muted">Reason: {run.error ?? "unknown error"}</p>
      {target.quizId === null ? (
        <QuizRequired courseId={target.courseId} moduleId={target.moduleId} />
      ) : null}
      <Button
        disabled={retry.isPending || target.quizId === null}
        onClick={() => {
          retry.mutate(run.id);
        }}
      >
        <RotateCcw aria-hidden="true" />
        {retry.isPending ? "Sending request" : "Retry from where it stopped"}
      </Button>
    </div>
  );
}

function Approved({ run, target }: RunResultProps) {
  const added = run.approved_question_ids?.length ?? 0;
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-6">
      <CircleCheck aria-hidden="true" className="size-5 text-success-ink" />
      <h2 className="text-h3">Questions added</h2>
      <p className="text-muted">You added {questionsCount(added)} to the quiz.</p>
      <div className="flex flex-wrap gap-3">
        {target.quizId === null ? null : (
          <Button asChild>
            <Link to={`/studio/courses/${target.courseId}/quizzes/${target.quizId}`}>
              Open quiz
            </Link>
          </Button>
        )}
        <StartRunButton materialId={target.materialId} label="Start a new run" />
      </div>
    </div>
  );
}

function Rejected({ target }: { target: DraftTarget }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-6">
      <CircleSlash aria-hidden="true" className="size-5 text-muted" />
      <h2 className="text-h3">Run ended without questions</h2>
      <p className="text-muted">Nothing from it was added to the quiz.</p>
      <StartRunButton materialId={target.materialId} label="Start a new run" />
    </div>
  );
}

export function RunResult({ run, target }: RunResultProps) {
  useRefreshWhenApproved(run, target);

  if (isRunWorking(run.status)) return <Working status={run.status} />;
  if (run.status === RUN_STATUS.approved) return <Approved run={run} target={target} />;
  if (run.status === RUN_STATUS.rejected) return <Rejected target={target} />;
  if (run.status === RUN_STATUS.awaitingReview && run.draft) {
    return (
      <>
        <p className="rounded-control bg-brand-50 px-3 py-2.5 text-small text-brand-700">
          AI agents wrote these questions and a second agent checked them, but they can still be
          wrong. Check every answer against your material before you add it.
        </p>
        <RunReview key={run.draft.round} run={run} draft={run.draft} target={target} />
      </>
    );
  }
  return <Failed run={run} target={target} />;
}
