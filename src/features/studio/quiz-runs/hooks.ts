import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";

import type { QuizRun, QuizRunDecision } from "@/api/types";
import { useConfirm } from "@/components/domain/confirm-provider";
import { courseKeys } from "@/features/course";
import { notify } from "@/lib/notify";

import { useCourseChangeRefresh } from "../hooks";
import { decideRun, retryRun, runKeys, startRun } from "./api";
import { RUN_STATUS } from "./run-model";
import { quizManageKeys } from "../quiz/api";

function useRunCache(materialId: number) {
  const queryClient = useQueryClient();
  const save = useCallback(
    (run: QuizRun) => {
      queryClient.setQueryData(runKeys.detail(run.id), run);
      return queryClient.invalidateQueries({ queryKey: runKeys.list(materialId) });
    },
    [queryClient, materialId],
  );
  const reportAndReload = useCallback(
    (error: unknown) => {
      notify.error(error);
      void queryClient.invalidateQueries({ queryKey: runKeys.all });
    },
    [queryClient],
  );
  return { save, reportAndReload };
}

export function useStartRun(materialId: number) {
  const { save, reportAndReload } = useRunCache(materialId);
  return useMutation({
    mutationFn: () => startRun(materialId),
    onSuccess: save,
    onError: reportAndReload,
  });
}

export function useDecideRun(materialId: number) {
  const { save, reportAndReload } = useRunCache(materialId);
  return useMutation({
    mutationFn: ({ runId, decision }: { runId: number; decision: QuizRunDecision }) =>
      decideRun(runId, decision),
    onSuccess: (run) => {
      notify.success("Decision sent. The agents continue with it.");
      return save(run);
    },
    onError: reportAndReload,
  });
}

export function useRejectRun(materialId: number) {
  const decision = useDecideRun(materialId);
  const confirm = useConfirm();
  const { mutate } = decision;

  const reject = useCallback(
    async (runId: number, rejected: QuizRunDecision): Promise<void> => {
      const confirmed = await confirm({
        title: "Reject all questions?",
        description:
          "None of these questions will be added and the run ends. You can start a new run afterwards.",
        confirmLabel: "Reject all",
        cancelLabel: "Keep reviewing",
        tone: "danger",
      });
      if (confirmed) mutate({ runId, decision: rejected });
    },
    [confirm, mutate],
  );

  return { reject, isPending: decision.isPending };
}

export function useRetryRun(materialId: number) {
  const { save, reportAndReload } = useRunCache(materialId);
  return useMutation({
    mutationFn: (runId: number) => retryRun(runId),
    onSuccess: save,
    onError: reportAndReload,
  });
}

export function useRefreshWhenApproved(
  run: QuizRun,
  target: { courseId: number; quizId: number | null },
) {
  const queryClient = useQueryClient();
  const refreshCourse = useCourseChangeRefresh(target.courseId);
  const { courseId, quizId } = target;
  const approved = run.status === RUN_STATUS.approved;

  useEffect(() => {
    if (!approved) return;
    if (quizId !== null) {
      void queryClient.invalidateQueries({ queryKey: quizManageKeys.detail(quizId) });
    }
    void queryClient.invalidateQueries({ queryKey: courseKeys.program(courseId) });
    refreshCourse();
  }, [approved, queryClient, refreshCourse, courseId, quizId]);
}
