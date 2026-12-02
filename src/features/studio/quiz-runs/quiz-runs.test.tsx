import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { authToken } from "@/api/auth-token";
import type { Lesson, Material, QuizRun, QuizRunDecision } from "@/api/types";
import {
  API_URL,
  buildCourse,
  buildLesson,
  buildModule,
  buildProgram,
  buildUser,
} from "@/test/factories";
import { renderApp } from "@/test/render-app";
import { server } from "@/test/server";

const API = `${API_URL}/api/v1`;
const PAGE = "/studio/courses/1/lessons/101/materials/9/draft";

afterEach(() => {
  authToken.clear();
});

const MATERIAL: Material = {
  id: 9,
  title: "Indexes lecture",
  original_filename: "indexes.docx",
  content_type: null,
  size_bytes: 1000,
  processing_status: "done",
};

const LESSON: Lesson = {
  ...buildLesson({ id: 101, title: "Indexes", lesson_type: "article", has_video: false }),
  module_id: 51,
  content: "",
  materials: [MATERIAL],
};

function run(overrides: Partial<QuizRun> = {}): QuizRun {
  return {
    id: 5,
    material_id: 9,
    status: "awaiting_review",
    error: null,
    rounds: 1,
    created_at: "2026-12-02T09:00:00Z",
    status_updated_at: "2026-12-02T09:00:10Z",
    reviewed_at: null,
    model: "model",
    input_tokens: 70,
    output_tokens: 35,
    approved_question_ids: null,
    draft: {
      round: 1,
      last_round: false,
      approved_count: 0,
      questions: [
        {
          index: 0,
          topic: "Indexes",
          section: "Reading data",
          text: "What does an index speed up?",
          options: [
            { text: "Reads", is_correct: true },
            { text: "Backups", is_correct: false },
            { text: "Logins", is_correct: false },
          ],
          explanation: "It helps to find rows.",
          quote: "An index speeds up reads.",
        },
        {
          index: 1,
          topic: "Writes",
          section: "",
          text: "<img src=x onerror=alert(1)>",
          options: [
            { text: "Yes", is_correct: true },
            { text: "No", is_correct: false },
            { text: "Maybe", is_correct: false },
          ],
          explanation: "Shown as plain text.",
          quote: "Every write updates the index.",
        },
      ],
    },
    ...overrides,
  };
}

interface RunState {
  latest: QuizRun | null;
  quizId: number | null;
  decisions: QuizRunDecision[];
  retried: number;
}

function mockRuns(initial: Partial<RunState> = {}) {
  const state: RunState = { latest: run(), quizId: 9, decisions: [], retried: 0, ...initial };
  const save = (next: QuizRun) => {
    state.latest = next;
    return HttpResponse.json(next);
  };
  server.use(
    http.get(`${API}/users/me`, () => HttpResponse.json(buildUser({ id: 7, role: "teacher" }))),
    http.get(`${API}/courses/1`, () => HttpResponse.json(buildCourse({ status: "draft" }))),
    http.get(`${API}/courses/1/program`, () =>
      HttpResponse.json(
        buildProgram({
          modules: [
            buildModule({
              id: 51,
              has_quiz: state.quizId !== null,
              quiz_id: state.quizId,
              lessons: [buildLesson({ id: 101, title: "Indexes", lesson_type: "article" })],
            }),
          ],
        }),
      ),
    ),
    http.get(`${API}/lessons/101`, () => HttpResponse.json(LESSON)),
    http.get(`${API}/materials/9/generations`, () => HttpResponse.json([])),
    http.get(`${API}/materials/9/quiz-runs`, () =>
      HttpResponse.json(state.latest ? [state.latest] : []),
    ),
    http.get(`${API}/quiz-runs/:id`, () => HttpResponse.json(state.latest)),
    http.post(`${API}/materials/9/quiz-runs`, () =>
      save(run({ id: 6, status: "queued", draft: null })),
    ),
    http.post(`${API}/quiz-runs/5/decision`, async ({ request }) => {
      state.decisions.push((await request.json()) as QuizRunDecision);
      return save(run({ status: "resuming", draft: null }));
    }),
    http.post(`${API}/quiz-runs/5/retry`, () => {
      state.retried += 1;
      return save(run({ status: "queued", error: null, draft: null }));
    }),
  );
  return state;
}

async function openAgents() {
  const user = userEvent.setup();
  renderApp({ path: PAGE, token: "t" });
  await user.click(await screen.findByRole("tab", { name: "Quiz agents" }));
  return user;
}

describe("quiz agents tab", () => {
  it("shows the questions with quotes and skips all of them until the teacher chooses", async () => {
    mockRuns();
    await openAgents();
    expect(await screen.findByText("What does an index speed up?")).toBeInTheDocument();
    expect(screen.getByText("An index speeds up reads.")).toBeInTheDocument();
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(document.querySelector("img[src='x']")).toBeNull();
    expect(screen.getByRole("button", { name: "Send decision" })).toBeDisabled();
    expect(screen.getByText("0 questions to add, 0 to rewrite")).toBeInTheDocument();
  });

  it("sends the round, the approved question and the note for a rewrite", async () => {
    const state = mockRuns();
    const user = await openAgents();
    const first = await screen.findByRole("radiogroup", { name: "Decision for question 1" });
    await user.click(within(first).getByRole("radio", { name: "Add" }));
    const second = screen.getByRole("radiogroup", { name: "Decision for question 2" });
    await user.click(within(second).getByRole("radio", { name: "Change" }));
    expect(screen.getByRole("button", { name: "Send decision" })).toBeDisabled();
    await user.type(screen.getByLabelText("What should change"), "Make it harder");
    await user.click(screen.getByRole("button", { name: "Send decision" }));
    expect(
      await screen.findByRole("heading", { name: "The agents are applying your decision" }),
    ).toBeInTheDocument();
    expect(state.decisions).toEqual([
      { round: 1, reject: false, approved: [0], comments: { 1: "Make it harder" } },
    ]);
  });

  it("hides the rewrite option in the last round", async () => {
    const base = run();
    const draft = base.draft;
    mockRuns({ latest: draft ? run({ draft: { ...draft, round: 3, last_round: true } }) : base });
    await openAgents();
    const first = await screen.findByRole("radiogroup", { name: "Decision for question 1" });
    expect(within(first).queryByRole("radio", { name: "Change" })).toBeNull();
    expect(screen.getByText(/This is the last round/)).toBeInTheDocument();
  });

  it("rejects the whole run after a confirmation", async () => {
    const state = mockRuns();
    const user = await openAgents();
    await user.click(await screen.findByRole("button", { name: "Reject all" }));
    await user.click(await screen.findByRole("button", { name: "Reject all", hidden: false }));
    await waitFor(() => {
      expect(state.decisions).toEqual([{ round: 1, reject: true, approved: [], comments: {} }]);
    });
  });

  it("starts a run when there is none and asks for a quiz first when the module has none", async () => {
    mockRuns({ latest: null, quizId: null });
    await openAgents();
    expect(await screen.findByRole("heading", { name: "No quiz run yet" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Write quiz questions" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add quiz" })).toBeEnabled();
  });

  it("starts the first run", async () => {
    mockRuns({ latest: null });
    const user = await openAgents();
    await user.click(await screen.findByRole("button", { name: "Write quiz questions" }));
    expect(
      await screen.findByRole("heading", { name: "Waiting for the agents" }),
    ).toBeInTheDocument();
  });

  it("shows the reason of a failed run and retries it", async () => {
    const state = mockRuns({
      latest: run({ status: "failed", error: "model unavailable", draft: null }),
    });
    const user = await openAgents();
    expect(await screen.findByText("Reason: model unavailable")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry from where it stopped" }));
    expect(
      await screen.findByRole("heading", { name: "Waiting for the agents" }),
    ).toBeInTheDocument();
    expect(state.retried).toBe(1);
  });

  it("links to the quiz when the questions were added", async () => {
    mockRuns({ latest: run({ status: "approved", draft: null, approved_question_ids: [31, 32] }) });
    await openAgents();
    expect(await screen.findByText("You added 2 questions to the quiz.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open quiz" })).toHaveAttribute(
      "href",
      "/studio/courses/1/quizzes/9",
    );
  });
});
