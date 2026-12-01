import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import type { Generation } from "@/api/types";
import { useConfirm } from "@/components/domain/confirm-provider";
import { courseKeys } from "@/features/course";
import { notify } from "@/lib/notify";

import { useCourseChangeRefresh } from "../hooks";
import { approveGeneration, draftKeys, rejectGeneration, startGeneration } from "./api";
import { questionsCount } from "./draft-model";
import { createQuiz, quizManageKeys } from "../quiz/api";
import { defaultQuizValues, toQuizPayload } from "../quiz/quiz-schema";

function useDraftCache(materialId: number) {
  const queryClient = useQueryClient();
  const refreshList = useCallback(
    () => queryClient.invalidateQueries({ queryKey: draftKeys.list(materialId) }),
    [queryClient, materialId],
  );
  const save = useCallback(
    (generation: Generation) => {
      queryClient.setQueryData(draftKeys.detail(generation.id), generation);
      return refreshList();
    },
    [queryClient, refreshList],
  );
  const reportAndReload = useCallback(
    (error: unknown) => {
      notify.error(error);
      void queryClient.invalidateQueries({ queryKey: draftKeys.all });
    },
    [queryClient],
  );
  return { queryClient, save, reportAndReload };
}

export function useStartDraft(materialId: number) {
  const { save, reportAndReload } = useDraftCache(materialId);
  return useMutation({
    mutationFn: () => startGeneration(materialId),
    onSuccess: save,
    onError: reportAndReload,
  });
}

export function useApproveDraft(courseId: number, materialId: number, quizId: number | null) {
  const { queryClient, save, reportAndReload } = useDraftCache(materialId);
  const refreshCourse = useCourseChangeRefresh(courseId);
  return useMutation({
    mutationFn: ({ generationId, indexes }: { generationId: number; indexes: number[] }) =>
      approveGeneration(generationId, indexes),
    onSuccess: (generation, { indexes }) => {
      if (quizId !== null) {
        void queryClient.invalidateQueries({ queryKey: quizManageKeys.detail(quizId) });
      }
      void queryClient.invalidateQueries({ queryKey: courseKeys.program(courseId) });
      refreshCourse();
      notify.success(`Added ${questionsCount(indexes.length)} to the quiz.`);
      return save(generation);
    },
    onError: reportAndReload,
  });
}

export function useRejectDraft(materialId: number) {
  const { save, reportAndReload } = useDraftCache(materialId);
  const confirm = useConfirm();
  const mutation = useMutation({
    mutationFn: (generationId: number) => rejectGeneration(generationId),
    onSuccess: (generation) => {
      notify.success("Draft rejected. The quiz was not changed.");
      return save(generation);
    },
    onError: reportAndReload,
  });
  const { mutate } = mutation;

  const reject = useCallback(
    async (generationId: number): Promise<void> => {
      const confirmed = await confirm({
        title: "Reject this draft?",
        description:
          "None of its questions will be added. You can generate a new draft afterwards.",
        confirmLabel: "Reject draft",
        cancelLabel: "Keep draft",
        tone: "danger",
      });
      if (confirmed) mutate(generationId);
    },
    [confirm, mutate],
  );

  return { reject, isPending: mutation.isPending };
}

export function useAddModuleQuiz(courseId: number, moduleId: number) {
  const queryClient = useQueryClient();
  const refreshCourse = useCourseChangeRefresh(courseId);
  return useMutation({
    mutationFn: () => createQuiz(moduleId, toQuizPayload(defaultQuizValues())),
    onSuccess: () => {
      refreshCourse();
      notify.success("Quiz added to the module.");
      return queryClient.invalidateQueries({ queryKey: courseKeys.program(courseId) });
    },
    onError: notify.error,
  });
}
