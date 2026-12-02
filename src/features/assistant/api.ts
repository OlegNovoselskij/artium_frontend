import { queryOptions } from "@tanstack/react-query";

import { api } from "@/api/client";
import { unwrap, unwrapEmpty } from "@/api/unwrap";

import { EMPTY_CONVERSATION } from "./conversation";

export const assistantKeys = {
  conversation: (userId: number, courseId: number) => ["assistant", userId, courseId] as const,
};

export function conversationQuery(userId: number, courseId: number) {
  return queryOptions({
    queryKey: assistantKeys.conversation(userId, courseId),
    queryFn: () => EMPTY_CONVERSATION,
    initialData: EMPTY_CONVERSATION,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

interface ChatMessage {
  question: string;
  courseId: number;
  threadId: string | null;
}

export function sendChatMessage({ question, courseId, threadId }: ChatMessage) {
  return unwrap(
    api.POST("/api/v1/chat", {
      body:
        threadId === null ? { question, course_id: courseId } : { question, thread_id: threadId },
    }),
  );
}

export function deleteChatThread(threadId: string) {
  return unwrapEmpty(
    api.DELETE("/api/v1/chat/{thread_id}", { params: { path: { thread_id: threadId } } }),
  );
}
