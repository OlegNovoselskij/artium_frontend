import type { Entry } from "../conversation";
import { AssistantSources } from "./assistant-sources";

const NOT_FOUND_TEXT =
  "I could not find an answer in the course materials you can open. Try rephrasing the question or naming the lesson.";

export function StudentBubble({ text }: { text: string }) {
  return (
    <li className="flex justify-end">
      <p className="max-w-[85%] whitespace-pre-wrap rounded-card bg-brand-50 px-4 py-3 text-ink">
        <span className="sr-only">You: </span>
        {text}
      </p>
    </li>
  );
}

function AssistantBubble({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <li className="rounded-card border border-line bg-surface p-4 sm:p-5">
      <p className="text-small font-semibold text-muted">{label}</p>
      {children}
    </li>
  );
}

export function AssistantMessage({ entry }: { entry: Entry }) {
  switch (entry.kind) {
    case "student":
      return <StudentBubble text={entry.text} />;
    case "answer":
      return (
        <AssistantBubble label="Assistant">
          <p className="mt-1 whitespace-pre-wrap text-ink">{entry.text}</p>
          <AssistantSources sources={entry.sources} />
        </AssistantBubble>
      );
    case "clarification":
      return (
        <AssistantBubble label="Assistant needs more detail">
          <p className="mt-1 whitespace-pre-wrap text-ink">{entry.text}</p>
        </AssistantBubble>
      );
    case "not-found":
      return (
        <AssistantBubble label="Assistant">
          <p className="mt-1 text-ink">{NOT_FOUND_TEXT}</p>
        </AssistantBubble>
      );
  }
}
