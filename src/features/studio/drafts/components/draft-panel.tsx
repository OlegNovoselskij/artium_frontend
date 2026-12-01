import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/ui/skeleton";

import { generationQuery, generationsQuery } from "../api";
import { DraftResult } from "./draft-result";
import type { DraftTarget } from "./draft-review";
import { GenerateButton } from "./generate-button";

const LOAD_ERROR_TITLE = "Could not load the draft";

export function DraftSkeleton() {
  return (
    <div role="status" aria-label="Loading draft" className="flex flex-col gap-4">
      <Skeleton className="h-40 rounded-card" />
      <Skeleton className="h-56 rounded-card" />
    </div>
  );
}

function LatestDraft({ generationId, target }: { generationId: number; target: DraftTarget }) {
  const generation = useQuery(generationQuery(generationId));

  if (generation.data) return <DraftResult generation={generation.data} target={target} />;
  if (generation.isError) {
    return (
      <ErrorState
        error={generation.error}
        title={LOAD_ERROR_TITLE}
        onRetry={() => {
          void generation.refetch();
        }}
      />
    );
  }
  return <DraftSkeleton />;
}

export function DraftPanel({ target }: { target: DraftTarget }) {
  const generations = useQuery(generationsQuery(target.materialId));

  if (generations.isPending) return <DraftSkeleton />;
  if (generations.isError) {
    return (
      <ErrorState
        error={generations.error}
        title={LOAD_ERROR_TITLE}
        onRetry={() => {
          void generations.refetch();
        }}
      />
    );
  }
  const latest = generations.data[0];
  if (!latest) {
    return (
      <EmptyState
        icon={Sparkles}
        title="No draft yet"
        description="Generate a summary, key terms and quiz questions from the text of this file. Nothing reaches students until you add it to the quiz."
        action={<GenerateButton materialId={target.materialId} label="Generate draft" />}
      />
    );
  }
  return <LatestDraft key={latest.id} generationId={latest.id} target={target} />;
}
