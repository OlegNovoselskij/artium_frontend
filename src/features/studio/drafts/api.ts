import { queryOptions } from "@tanstack/react-query";

import { api } from "@/api/client";
import { unwrap } from "@/api/unwrap";

import { isWriting } from "./draft-model";

export const DRAFT_POLL_MS = 3000;

export const draftKeys = {
  all: ["studio", "drafts"] as const,
  list: (materialId: number) => ["studio", "drafts", "material", materialId] as const,
  detail: (generationId: number) => ["studio", "drafts", "detail", generationId] as const,
};

export function generationsQuery(materialId: number) {
  return queryOptions({
    queryKey: draftKeys.list(materialId),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/materials/{material_id}/generations", {
          params: { path: { material_id: materialId } },
        }),
      ),
    staleTime: 0,
  });
}

export function generationQuery(generationId: number) {
  return queryOptions({
    queryKey: draftKeys.detail(generationId),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/generations/{generation_id}", {
          params: { path: { generation_id: generationId } },
        }),
      ),
    staleTime: 0,
    refetchInterval: (query) => {
      const generation = query.state.data;
      return generation && isWriting(generation.status) ? DRAFT_POLL_MS : false;
    },
  });
}

export function startGeneration(materialId: number) {
  return unwrap(
    api.POST("/api/v1/materials/{material_id}/generations", {
      params: { path: { material_id: materialId } },
    }),
  );
}

export function approveGeneration(generationId: number, questionIndexes: number[]) {
  return unwrap(
    api.POST("/api/v1/generations/{generation_id}/approve", {
      params: { path: { generation_id: generationId } },
      body: { question_indexes: questionIndexes },
    }),
  );
}

export function rejectGeneration(generationId: number) {
  return unwrap(
    api.POST("/api/v1/generations/{generation_id}/reject", {
      params: { path: { generation_id: generationId } },
    }),
  );
}
