import { queryOptions } from "@tanstack/react-query";

import { api } from "@/api/client";
import type { QuizRunDecision } from "@/api/types";
import { unwrap } from "@/api/unwrap";

import { isRunWorking } from "./run-model";

export const RUN_POLL_MS = 3000;

export const runKeys = {
  all: ["studio", "quiz-runs"] as const,
  list: (materialId: number) => ["studio", "quiz-runs", "material", materialId] as const,
  detail: (runId: number) => ["studio", "quiz-runs", "detail", runId] as const,
};

export function runsQuery(materialId: number) {
  return queryOptions({
    queryKey: runKeys.list(materialId),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/materials/{material_id}/quiz-runs", {
          params: { path: { material_id: materialId } },
        }),
      ),
    staleTime: 0,
  });
}

export function runQuery(runId: number) {
  return queryOptions({
    queryKey: runKeys.detail(runId),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/quiz-runs/{run_id}", {
          params: { path: { run_id: runId } },
        }),
      ),
    staleTime: 0,
    refetchInterval: (query) => {
      const run = query.state.data;
      return run && isRunWorking(run.status) ? RUN_POLL_MS : false;
    },
  });
}

export function startRun(materialId: number) {
  return unwrap(
    api.POST("/api/v1/materials/{material_id}/quiz-runs", {
      params: { path: { material_id: materialId } },
    }),
  );
}

export function decideRun(runId: number, decision: QuizRunDecision) {
  return unwrap(
    api.POST("/api/v1/quiz-runs/{run_id}/decision", {
      params: { path: { run_id: runId } },
      body: decision,
    }),
  );
}

export function retryRun(runId: number) {
  return unwrap(
    api.POST("/api/v1/quiz-runs/{run_id}/retry", {
      params: { path: { run_id: runId } },
    }),
  );
}
