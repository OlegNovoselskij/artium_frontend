import { useEffect, useRef } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import type { Entry } from "../conversation";
import { AssistantMessage, StudentBubble } from "./assistant-message";

interface AssistantMessagesProps {
  entries: readonly Entry[];
  pendingQuestion: string | null;
}

function SearchingBubble() {
  return (
    <li
      role="status"
      aria-label="The assistant is searching the course materials"
      className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <p className="text-small font-semibold text-muted">Searching the course materials</p>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
    </li>
  );
}

export function AssistantMessages({ entries, pendingQuestion }: AssistantMessagesProps) {
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [entries.length, pendingQuestion]);

  return (
    <div role="log" aria-label="Conversation" aria-live="polite">
      <ol className="flex flex-col gap-4">
        {entries.map((entry) => (
          <AssistantMessage key={entry.id} entry={entry} />
        ))}
        {pendingQuestion === null ? null : (
          <>
            <StudentBubble text={pendingQuestion} />
            <SearchingBubble />
          </>
        )}
      </ol>
      <div ref={end} />
    </div>
  );
}
