import type { AnswerSource, ChatReply } from "@/api/types";

export type Entry =
  | { kind: "student"; id: string; text: string }
  | { kind: "answer"; id: string; text: string; sources: readonly AnswerSource[] }
  | { kind: "clarification"; id: string; text: string }
  | { kind: "not-found"; id: string };

export interface Conversation {
  threadId: string | null;
  entries: readonly Entry[];
}

export const EMPTY_CONVERSATION: Conversation = { threadId: null, entries: [] };

function entryId(position: number): string {
  return `entry-${position}`;
}

function replyEntry(reply: ChatReply, id: string): Entry {
  if (reply.clarification !== "") return { kind: "clarification", id, text: reply.clarification };
  if (reply.found) return { kind: "answer", id, text: reply.answer, sources: reply.sources };
  return { kind: "not-found", id };
}

export function withExchange(
  conversation: Conversation,
  question: string,
  reply: ChatReply,
): Conversation {
  const start = conversation.entries.length;
  return {
    threadId: reply.thread_id,
    entries: [
      ...conversation.entries,
      { kind: "student", id: entryId(start), text: question },
      replyEntry(reply, entryId(start + 1)),
    ],
  };
}
