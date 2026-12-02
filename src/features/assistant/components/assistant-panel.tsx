import { RotateCcw, Sparkles } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

import { useAssistant } from "../hooks";
import { AssistantForm } from "./assistant-form";
import { AssistantMessages } from "./assistant-messages";

interface AssistantPanelProps {
  courseId: number;
  userId: number;
}

export function AssistantPanel({ courseId, userId }: AssistantPanelProps) {
  const { conversation, send, startOver, deleting } = useAssistant(userId, courseId);
  const started = conversation.entries.length > 0 || send.isPending;

  return (
    <section aria-labelledby="assistant-heading" className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="assistant-heading" className="text-h2">
            Course assistant
          </h2>
          <p className="mt-1 text-muted">
            Answers are written by an AI from the course materials you can open. Check the sources
            before you rely on an answer.
          </p>
        </div>
        {conversation.threadId === null ? null : (
          <Button
            variant="secondary"
            size="sm"
            disabled={deleting || send.isPending}
            onClick={() => {
              void startOver();
            }}
          >
            <RotateCcw aria-hidden="true" />
            New conversation
          </Button>
        )}
      </div>
      {started ? (
        <AssistantMessages
          entries={conversation.entries}
          pendingQuestion={send.isPending ? send.variables : null}
        />
      ) : (
        <EmptyState
          icon={Sparkles}
          title="Ask about this course"
          description="Ask in your own words. The assistant searches the materials you can open and shows where each answer comes from."
        />
      )}
      <AssistantForm pending={send.isPending} onSend={send.mutate} />
    </section>
  );
}
