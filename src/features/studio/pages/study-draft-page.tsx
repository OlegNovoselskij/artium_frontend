import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileText, SearchX } from "lucide-react";
import { Link, useParams } from "react-router";

import type { Lesson, Material, Program } from "@/api/types";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lessonQuery } from "@/features/learning";
import { parseId } from "@/lib/ids";

import { builderProgramQuery } from "../builder/api";
import { DraftPanel, DraftSkeleton } from "../drafts/components/draft-panel";
import { textState } from "../drafts/draft-model";
import { RunPanel } from "../quiz-runs/components/run-panel";

interface PageIds {
  courseId: number;
  lessonId: number;
  materialId: number;
}

function NotFound() {
  return (
    <div className="container-page py-10">
      <EmptyState
        icon={SearchX}
        title="File not found"
        description="This file does not exist or belongs to another course."
        action={
          <Button asChild>
            <Link to="/studio">Back to teaching</Link>
          </Button>
        }
      />
    </div>
  );
}

interface DraftViewProps {
  ids: PageIds;
  lesson: Lesson;
  material: Material;
  module: Program["modules"][number];
}

function DraftView({ ids, lesson, material, module }: DraftViewProps) {
  const text = textState(material.processing_status);
  const target = {
    courseId: ids.courseId,
    moduleId: module.id,
    materialId: material.id,
    quizId: module.quiz_id,
  };
  return (
    <div className="container-page flex max-w-4xl flex-col gap-6 py-8">
      <title>{`Study draft · ${material.title} · Atrium`}</title>
      <header>
        <Button asChild variant="link">
          <Link to={`/studio/courses/${ids.courseId}/lessons/${ids.lessonId}`}>
            <ArrowLeft aria-hidden="true" />
            Back to the lesson
          </Link>
        </Button>
        <h1 className="mt-3 text-h1">Study draft</h1>
        <p className="mt-1 break-words text-muted">
          {material.title} · {lesson.title}
        </p>
      </header>
      {text.kind === "ready" ? (
        <Tabs defaultValue="draft">
          <TabsList>
            <TabsTrigger value="draft">Study draft</TabsTrigger>
            <TabsTrigger value="agents">Quiz agents</TabsTrigger>
          </TabsList>
          <TabsContent value="draft" className="flex flex-col gap-6">
            <DraftPanel target={target} />
          </TabsContent>
          <TabsContent value="agents" className="flex flex-col gap-6">
            <RunPanel target={target} />
          </TabsContent>
        </Tabs>
      ) : (
        <EmptyState
          icon={FileText}
          title="The text of this file is not ready"
          description={
            text.kind === "unavailable"
              ? `${text.reason}. Upload another version of the file to generate a draft.`
              : "A draft needs the text of the file. Go back to the lesson to check its status."
          }
        />
      )}
    </div>
  );
}

function DraftLoader({ ids }: { ids: PageIds }) {
  const lesson = useQuery({ ...lessonQuery(ids.lessonId), staleTime: 0 });
  const program = useQuery(builderProgramQuery(ids.courseId));
  const error = lesson.error ?? program.error;

  if (lesson.data && program.data) {
    const module = program.data.modules.find((item) => item.id === lesson.data.module_id);
    const material = lesson.data.materials.find((item) => item.id === ids.materialId);
    if (!module || !material) return <NotFound />;
    return <DraftView ids={ids} lesson={lesson.data} material={material} module={module} />;
  }
  if (error) {
    return (
      <div className="container-page py-10">
        <ErrorState
          error={error}
          title="Could not load this file"
          onRetry={() => {
            void lesson.refetch();
            void program.refetch();
          }}
        />
      </div>
    );
  }
  return (
    <div className="container-page max-w-4xl py-8">
      <DraftSkeleton />
    </div>
  );
}

export function Component() {
  const params = useParams();
  const courseId = parseId(params.courseId);
  const lessonId = parseId(params.lessonId);
  const materialId = parseId(params.materialId);

  if (courseId === null || lessonId === null || materialId === null) return <NotFound />;
  return <DraftLoader ids={{ courseId, lessonId, materialId }} />;
}
