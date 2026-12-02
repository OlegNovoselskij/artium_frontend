import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { authToken } from "@/api/auth-token";
import type { Lesson } from "@/api/types";
import {
  API_URL,
  buildChatReply,
  buildCourse,
  buildEnrollment,
  buildLesson,
  buildModule,
  buildProgram,
  buildUser,
} from "@/test/factories";
import { buildProgressFor } from "@/test/progress-factory";
import { renderApp } from "@/test/render-app";
import { server } from "@/test/server";

const API = `${API_URL}/api/v1`;
const LESSON_PATH = "/learning/courses/1/lessons/101";
const QUESTION_LABEL = "Ask a question about this course";
const THREAD_ID = buildChatReply().thread_id;

afterEach(() => {
  authToken.clear();
  vi.restoreAllMocks();
});

function buildLessonDetail(id: number, title: string): Lesson {
  return {
    ...buildLesson({ id, title, is_preview: true, has_video: false, lesson_type: "article" }),
    module_id: 51,
    content: "Lesson text.",
    materials: [],
  };
}

const program = buildProgram({
  total_lessons: 2,
  modules: [
    buildModule({
      id: 51,
      course_id: 1,
      title: "Getting set up",
      lessons: [
        buildLesson({ id: 101, title: "Why types matter", is_preview: true }),
        buildLesson({ id: 102, title: "Compiler workflow", is_preview: true }),
      ],
    }),
  ],
});

function mockCourse() {
  server.use(
    http.get(`${API}/courses/1`, () => HttpResponse.json(buildCourse())),
    http.get(`${API}/courses/1/program`, () => HttpResponse.json(program)),
    http.get(`${API}/lessons/101`, () =>
      HttpResponse.json(buildLessonDetail(101, "Why types matter")),
    ),
    http.get(`${API}/lessons/102`, () =>
      HttpResponse.json(buildLessonDetail(102, "Compiler workflow")),
    ),
  );
}

function mockLearner() {
  mockCourse();
  server.use(
    http.get(`${API}/users/me`, () => HttpResponse.json(buildUser({ id: 2 }))),
    http.get(`${API}/enrollments/mine`, () => HttpResponse.json([buildEnrollment({ id: 11 })])),
    http.get(`${API}/enrollments/11/progress`, () =>
      HttpResponse.json(buildProgressFor([{ id: 51, lessons: [{ id: 101 }, { id: 102 }] }])),
    ),
  );
}

function mockChat(...replies: Response[]) {
  const bodies: unknown[] = [];
  const queue = [...replies];
  server.use(
    http.post(`${API}/chat`, async ({ request }) => {
      bodies.push(await request.json());
      return queue.shift() ?? HttpResponse.json(buildChatReply());
    }),
  );
  return bodies;
}

function reply(body: Parameters<typeof buildChatReply>[0] = {}): Response {
  return HttpResponse.json(buildChatReply(body));
}

async function openAssistant() {
  const user = userEvent.setup();
  renderApp({ path: LESSON_PATH, token: "t" });
  await user.click(await screen.findByRole("tab", { name: "Assistant" }));
  return user;
}

async function ask(user: ReturnType<typeof userEvent.setup>, question: string) {
  await user.type(screen.getByLabelText(QUESTION_LABEL), question);
  await user.click(screen.getByRole("button", { name: "Send question" }));
}

describe("course assistant", () => {
  it("is not offered to visitors who are not signed in", async () => {
    mockCourse();
    renderApp({ path: LESSON_PATH });
    await screen.findByRole("heading", { level: 1, name: "Why types matter" });
    expect(screen.queryByRole("tab", { name: "Assistant" })).not.toBeInTheDocument();
  });

  it("explains what it does before the first question", async () => {
    mockLearner();
    await openAssistant();
    expect(
      await screen.findByRole("heading", { name: "Ask about this course" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/written by an AI/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New conversation" })).not.toBeInTheDocument();
  });

  it("starts a conversation in the course and shows the answer with its sources", async () => {
    mockLearner();
    const bodies = mockChat(reply());
    const user = await openAssistant();
    await ask(user, "What is a dead-letter queue?");

    const log = await screen.findByRole("log", { name: "Conversation" });
    expect(
      await within(log).findByText("Failed messages go to the dead-letter queue."),
    ).toBeInTheDocument();
    expect(within(log).getByText("What is a dead-letter queue?")).toBeInTheDocument();
    expect(bodies).toEqual([{ question: "What is a dead-letter queue?", course_id: 1 }]);
    expect(screen.getByLabelText(QUESTION_LABEL)).toHaveValue("");

    await user.click(within(log).getByRole("button", { name: /1\. Why types matter/ }));
    expect(
      within(log).getByText(/move to the dead-letter queue after several failed/),
    ).toBeInTheDocument();
    expect(within(log).getByText("Message queues › Dead-letter queue")).toBeInTheDocument();
    expect(within(log).getByRole("link", { name: "Open lesson Why types matter" })).toHaveAttribute(
      "href",
      LESSON_PATH,
    );
  });

  it("scrolls to the newest message when the answer arrives", async () => {
    mockLearner();
    mockChat(reply());
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    const user = await openAssistant();
    await ask(user, "What is a dead-letter queue?");
    await screen.findByText("Failed messages go to the dead-letter queue.");

    expect(scroll).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("continues the same conversation without sending the course again", async () => {
    mockLearner();
    const bodies = mockChat(reply(), reply({ answer: "Second answer.", sources: [] }));
    const user = await openAssistant();
    await ask(user, "First question");
    await screen.findByText("Failed messages go to the dead-letter queue.");
    await ask(user, "And the second one");

    expect(await screen.findByText("Second answer.")).toBeInTheDocument();
    expect(bodies).toEqual([
      { question: "First question", course_id: 1 },
      { question: "And the second one", thread_id: THREAD_ID },
    ]);
    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(4);
  });

  it("shows the question of the assistant when it needs more detail", async () => {
    mockLearner();
    mockChat(
      reply({ clarification: "Which lesson do you mean?", found: false, answer: "", sources: [] }),
    );
    const user = await openAssistant();
    await ask(user, "Tell me about it");

    expect(await screen.findByText("Assistant needs more detail")).toBeInTheDocument();
    expect(screen.getByText("Which lesson do you mean?")).toBeInTheDocument();
  });

  it("says so when the materials do not answer the question", async () => {
    mockLearner();
    mockChat(reply({ found: false, answer: "", sources: [] }));
    const user = await openAssistant();
    await ask(user, "Who created PostgreSQL?");

    expect(
      await screen.findByText(/could not find an answer in the course materials/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Sources" })).not.toBeInTheDocument();
  });

  it("shows that the assistant is working while it waits", async () => {
    mockLearner();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(`${API}/chat`, async () => {
        await gate;
        return reply();
      }),
    );
    const user = await openAssistant();
    await ask(user, "What is a dead-letter queue?");

    expect(
      await screen.findByRole("status", {
        name: "The assistant is searching the course materials",
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("log")).getByText("What is a dead-letter queue?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sending" })).toBeDisabled();
    release();
    expect(
      await screen.findByText("Failed messages go to the dead-letter queue."),
    ).toBeInTheDocument();
  });

  it("validates the question before sending it", async () => {
    mockLearner();
    const bodies = mockChat();
    const user = await openAssistant();
    await ask(user, "ab");

    expect(await screen.findByText("Write at least 3 characters")).toBeInTheDocument();
    expect(bodies).toEqual([]);
  });

  it("sends on Enter and keeps a new line on Shift and Enter", async () => {
    mockLearner();
    const bodies = mockChat();
    const user = await openAssistant();
    const field = screen.getByLabelText(QUESTION_LABEL);
    await user.type(field, "first line{Shift>}{Enter}{/Shift}second line");
    expect(bodies).toEqual([]);
    await user.keyboard("{Enter}");

    await waitFor(() => {
      expect(bodies).toEqual([{ question: "first line\nsecond line", course_id: 1 }]);
    });
  });

  it("keeps the question and shows the message of the API when the assistant is unavailable", async () => {
    mockLearner();
    mockChat(
      HttpResponse.json({ detail: "The assistant is not available right now" }, { status: 503 }),
    );
    const user = await openAssistant();
    await ask(user, "What is a dead-letter queue?");

    expect(await screen.findByText("The assistant is not available right now")).toBeInTheDocument();
    expect(screen.getByLabelText(QUESTION_LABEL)).toHaveValue("What is a dead-letter queue?");
    expect(screen.getByRole("button", { name: "Send question" })).toBeEnabled();
  });

  it("asks the student to wait when the rate limit is reached", async () => {
    mockLearner();
    mockChat(
      HttpResponse.json(
        { detail: "Too many requests" },
        { status: 429, headers: { "Retry-After": "30" } },
      ),
    );
    const user = await openAssistant();
    await ask(user, "What is a dead-letter queue?");

    expect(await screen.findByText(/Too many attempts. Try again in 0:/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send question" })).toBeDisabled();
  });

  it("starts from scratch when the conversation no longer exists on the server", async () => {
    mockLearner();
    mockChat(reply(), HttpResponse.json({ detail: "Conversation not found" }, { status: 404 }));
    const user = await openAssistant();
    await ask(user, "First question");
    await screen.findByText("Failed messages go to the dead-letter queue.");
    await ask(user, "Second question");

    expect(await screen.findByText("Conversation not found")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ask about this course" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New conversation" })).not.toBeInTheDocument();
  });

  it("deletes the conversation only after confirmation", async () => {
    mockLearner();
    mockChat(reply());
    let deleted: string | null = null;
    server.use(
      http.delete(`${API}/chat/:threadId`, ({ params }) => {
        deleted = String(params.threadId);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = await openAssistant();
    await ask(user, "What is a dead-letter queue?");
    await screen.findByText("Failed messages go to the dead-letter queue.");

    await user.click(screen.getByRole("button", { name: "New conversation" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Keep conversation",
      }),
    );
    expect(deleted).toBeNull();
    expect(screen.getByText("Failed messages go to the dead-letter queue.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "New conversation" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Delete and start over",
      }),
    );
    expect(
      await screen.findByRole("heading", { name: "Ask about this course" }),
    ).toBeInTheDocument();
    expect(deleted).toBe(THREAD_ID);
    expect(
      screen.queryByText("Failed messages go to the dead-letter queue."),
    ).not.toBeInTheDocument();
  });

  it("keeps the conversation when the student opens another lesson of the course", async () => {
    mockLearner();
    mockChat(reply());
    const user = await openAssistant();
    await ask(user, "What is a dead-letter queue?");
    await screen.findByText("Failed messages go to the dead-letter queue.");

    const path = screen.getByRole("complementary", { name: "Course path" });
    await user.click(within(path).getByRole("link", { name: /Compiler workflow/ }));
    await screen.findByRole("heading", { level: 1, name: "Compiler workflow" });
    await user.click(await screen.findByRole("tab", { name: "Assistant" }));

    expect(
      await screen.findByText("Failed messages go to the dead-letter queue."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New conversation" })).toBeInTheDocument();
  });
});
