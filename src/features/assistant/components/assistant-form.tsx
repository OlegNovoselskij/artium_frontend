import { zodResolver } from "@hookform/resolvers/zod";
import type { UseMutateFunction } from "@tanstack/react-query";
import { SendHorizontal } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import type { ChatReply } from "@/api/types";
import { FormError } from "@/components/feedback/form-error";
import { RateLimitNotice } from "@/components/feedback/rate-limit-notice";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/textarea";
import { useServerFormErrors } from "@/hooks/use-server-form-errors";
import { formSubmit } from "@/lib/form-submit";

const MIN_QUESTION_LENGTH = 3;
const MAX_QUESTION_LENGTH = 1000;
const FIELDS = ["question"] as const;

const questionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(MIN_QUESTION_LENGTH, `Write at least ${MIN_QUESTION_LENGTH} characters`)
    .max(MAX_QUESTION_LENGTH, `Use at most ${MAX_QUESTION_LENGTH} characters`),
});

type QuestionValues = z.infer<typeof questionSchema>;

interface AssistantFormProps {
  pending: boolean;
  onSend: UseMutateFunction<ChatReply, Error, string>;
}

export function AssistantForm({ pending, onSend }: AssistantFormProps) {
  const { register, handleSubmit, reset, setError, formState } = useForm<QuestionValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: { question: "" },
  });
  const { errors } = formState;
  const { handleError, cooldown } = useServerFormErrors<QuestionValues>({
    setError,
    fields: FIELDS,
  });
  const blocked = pending || cooldown.active;

  const submit = handleSubmit(({ question }) => {
    onSend(question, {
      onSuccess: () => {
        reset();
      },
      onError: handleError,
    });
  });

  const sendOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!blocked) void submit();
  };

  return (
    <form onSubmit={formSubmit(submit)} noValidate className="flex flex-col gap-3">
      <TextareaField
        label="Ask a question about this course"
        hint="Press Enter to send. Use Shift and Enter for a new line."
        error={errors.question?.message}
        rows={2}
        className="min-h-20"
        onKeyDown={sendOnEnter}
        {...register("question")}
      />
      <FormError message={errors.root?.server?.message} />
      <RateLimitNotice secondsLeft={cooldown.secondsLeft} />
      <Button type="submit" className="self-start" disabled={blocked}>
        <SendHorizontal aria-hidden="true" />
        {pending ? "Sending" : "Send question"}
      </Button>
    </form>
  );
}
