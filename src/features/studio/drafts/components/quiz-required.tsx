import { CircleHelp, Info } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useAddModuleQuiz } from "../hooks";

interface QuizRequiredProps {
  courseId: number;
  moduleId: number;
}

export function QuizRequired({ courseId, moduleId }: QuizRequiredProps) {
  const addQuiz = useAddModuleQuiz(courseId, moduleId);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-control bg-brand-50 px-3 py-2.5 text-brand-700">
      <Info aria-hidden="true" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1 text-small">
        This module has no quiz yet. Add one to move questions into it.
      </p>
      <Button
        size="sm"
        variant="secondary"
        disabled={addQuiz.isPending}
        onClick={() => {
          addQuiz.mutate();
        }}
      >
        <CircleHelp aria-hidden="true" />
        {addQuiz.isPending ? "Adding quiz" : "Add quiz"}
      </Button>
    </div>
  );
}
