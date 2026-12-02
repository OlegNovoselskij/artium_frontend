import { describe, expect, it } from "vitest";

import { buildChatReply } from "@/test/factories";

import { EMPTY_CONVERSATION, withExchange } from "./conversation";

describe("withExchange", () => {
  it("adds the question and the answer with its sources and remembers the thread", () => {
    const reply = buildChatReply();
    const conversation = withExchange(EMPTY_CONVERSATION, "What is a DLQ?", reply);

    expect(conversation.threadId).toBe(reply.thread_id);
    expect(conversation.entries).toEqual([
      { kind: "student", id: "entry-0", text: "What is a DLQ?" },
      { kind: "answer", id: "entry-1", text: reply.answer, sources: reply.sources },
    ]);
  });

  it("shows a question of the assistant, not an answer, when it asks for details", () => {
    const reply = buildChatReply({ clarification: "Which lesson do you mean?", found: false });
    const { entries } = withExchange(EMPTY_CONVERSATION, "Tell me about it", reply);

    expect(entries[1]).toEqual({
      kind: "clarification",
      id: "entry-1",
      text: "Which lesson do you mean?",
    });
  });

  it("marks a question the materials do not answer", () => {
    const reply = buildChatReply({ found: false, answer: "", sources: [] });
    const { entries } = withExchange(EMPTY_CONVERSATION, "Who created PostgreSQL?", reply);

    expect(entries[1]).toEqual({ kind: "not-found", id: "entry-1" });
  });

  it("keeps the earlier entries and numbers the new ones after them", () => {
    const first = withExchange(EMPTY_CONVERSATION, "First question", buildChatReply());
    const second = withExchange(
      first,
      "Second question",
      buildChatReply({ answer: "Second answer." }),
    );

    expect(second.entries.map((entry) => entry.id)).toEqual([
      "entry-0",
      "entry-1",
      "entry-2",
      "entry-3",
    ]);
    expect(first.entries).toHaveLength(2);
  });
});
