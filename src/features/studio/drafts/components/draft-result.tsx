import { CircleCheck, CircleSlash, LoaderCircle, TriangleAlert } from "lucide-react";
import { Link } from "react-router";

import type { Generation } from "@/api/types";
import { Button } from "@/components/ui/button";

import { GENERATION_STATUS, isWriting, questionsCount } from "../draft-model";
import { DraftOverview } from "./draft-overview";
import { DraftReview, type DraftTarget } from "./draft-review";
import { GenerateButton } from "./generate-button";

interface DraftResultProps {
  generation: Generation;
  target: DraftTarget;
}

function Writing() {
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
        <h2 className="text-h3">Writing the draft</h2>
        <p className="mt-1 text-muted">
          This page updates by itself. You can also leave it and come back later.
        </p>
      </div>
    </div>
  );
}

function Failed({ generation, materialId }: { generation: Generation; materialId: number }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-6"
    >
      <TriangleAlert aria-hidden="true" className="size-5 text-danger-600" />
      <h2 className="text-h3">The draft was not created</h2>
      <p className="max-w-prose text-muted">Reason: {generation.error ?? "unknown error"}</p>
      <GenerateButton materialId={materialId} label="Try again" />
    </div>
  );
}

function Approved({ generation, target }: DraftResultProps) {
  const added = generation.approved_question_ids?.length ?? 0;
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-6">
      <CircleCheck aria-hidden="true" className="size-5 text-success-ink" />
      <h2 className="text-h3">Draft approved</h2>
      <p className="text-muted">You added {questionsCount(added)} from this draft to the quiz.</p>
      <div className="flex flex-wrap gap-3">
        {target.quizId === null ? null : (
          <Button asChild>
            <Link to={`/studio/courses/${target.courseId}/quizzes/${target.quizId}`}>
              Open quiz
            </Link>
          </Button>
        )}
        <GenerateButton materialId={target.materialId} label="Generate new draft" />
      </div>
    </div>
  );
}

function Rejected({ materialId }: { materialId: number }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-6">
      <CircleSlash aria-hidden="true" className="size-5 text-muted" />
      <h2 className="text-h3">Draft rejected</h2>
      <p className="text-muted">Nothing from it was added to the quiz.</p>
      <GenerateButton materialId={materialId} label="Generate new draft" />
    </div>
  );
}

export function DraftResult({ generation, target }: DraftResultProps) {
  if (isWriting(generation.status)) return <Writing />;
  if (generation.status === GENERATION_STATUS.approved) {
    return <Approved generation={generation} target={target} />;
  }
  if (generation.status === GENERATION_STATUS.rejected) {
    return <Rejected materialId={target.materialId} />;
  }
  if (generation.status === GENERATION_STATUS.ready && generation.content) {
    return (
      <>
        <p className="rounded-control bg-brand-50 px-3 py-2.5 text-small text-brand-700">
          An AI model wrote this draft and it can be wrong. Check every answer against your material
          before you add it.
        </p>
        <DraftOverview draft={generation.content} />
        <DraftReview
          key={generation.id}
          generationId={generation.id}
          draft={generation.content}
          target={target}
        />
      </>
    );
  }
  return <Failed generation={generation} materialId={target.materialId} />;
}
