import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toApiError } from "@/api/errors";
import { useConfirm } from "@/components/domain/confirm-provider";
import { notify } from "@/lib/notify";

import { assistantKeys, conversationQuery, deleteChatThread, sendChatMessage } from "./api";
import { EMPTY_CONVERSATION, withExchange, type Conversation } from "./conversation";

const HTTP_NOT_FOUND = 404;

export function useAssistant(userId: number, courseId: number) {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { data: conversation } = useQuery(conversationQuery(userId, courseId));
  const key = assistantKeys.conversation(userId, courseId);

  const send = useMutation({
    mutationFn: (question: string) =>
      sendChatMessage({ question, courseId, threadId: conversation.threadId }),
    onSuccess: (reply, question) => {
      queryClient.setQueryData<Conversation>(key, (current = EMPTY_CONVERSATION) =>
        withExchange(current, question, reply),
      );
    },
    onError: (error) => {
      if (toApiError(error).status === HTTP_NOT_FOUND) {
        queryClient.setQueryData<Conversation>(key, EMPTY_CONVERSATION);
      }
    },
  });

  const removeThread = useMutation({
    mutationFn: deleteChatThread,
    onSuccess: () => {
      queryClient.setQueryData<Conversation>(key, EMPTY_CONVERSATION);
      notify.success("Conversation deleted.");
    },
    onError: notify.error,
  });
  const { mutate: deleteThread } = removeThread;

  const startOver = async (): Promise<void> => {
    const { threadId } = conversation;
    if (threadId === null) return;
    const confirmed = await confirm({
      title: "Start a new conversation?",
      description: "This conversation will be deleted and the assistant will not remember it.",
      confirmLabel: "Delete and start over",
      cancelLabel: "Keep conversation",
      tone: "danger",
    });
    if (confirmed) deleteThread(threadId);
  };

  return { conversation, send, startOver, deleting: removeThread.isPending };
}
