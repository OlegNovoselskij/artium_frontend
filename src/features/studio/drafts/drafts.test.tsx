import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { authToken } from "@/api/auth-token";
import type { Generation, Lesson, Material } from "@/api/types";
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

function material(status: Material["processing_status"] = "done"): Material {
  return {
    id: 9,
    title: "Indexes lecture",
    original_filename: "indexes.docx",
    content_type: null,
    size_bytes: 1000,
    processing_status: status,
  };
}

function lesson(materials: Material[]): Lesson {
  return {
    ...buildLesson({ id: 101, title: "Indexes", lesson_type: "article", has_video: false }),
    module_id: 51,
    content: "",
    materials,
  };
}

function generation(overrides: Partial<Generation> = {}): Generation {
  return {
    id: 5,
    material_id: 9,
    status: "ready",
    error: null,
    created_at: "2026-12-01T09:00:00Z",
    status_updated_at: "2026-12-01T09:00:10Z",
    reviewed_at: null,
    model: "model",
    prompt_version: 2,
    input_tokens: 100,
    output_tokens: 200,
    approved_question_ids: null,
    content: {
      summary: "Indexes speed up reads.",
      topics: ["Indexes"],
      terms: [{ term: "Index", definition: "A structure for fast search." }],
      questions: [
        {
          text: "What does an index speed up?",
          question_type: "single_choice",
          explanation: "It helps to find rows.",
          options: [
            { text: "Reads", is_correct: true },
            { text: "Backups", is_correct: false },
            { text: "Logins", is_correct: false },
          ],
        },
        {
          text: "<img src=x onerror=alert(1)>",
          question_type: "open_text",
          explanation: "Shown as plain text.",
          options: [],
        },
      ],
    },
    ...overrides,
  };
}

interface DraftState {
  latest: Generation | null;
  quizId: number | null;
  approved: unknown[];
}

function mockDraft(initial: Partial<DraftState> = {}, status?: Material["processing_status"]) {
  const state: DraftState = { latest: generation(), quizId: 9, approved: [], ...initial };
  const save = (next: Generation) => {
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
    http.get(`${API}/lessons/101`, () =>
      HttpResponse.json(lesson([material(status === undefined ? "done" : status)])),
    ),
    http.get(`${API}/materials/9/generations`, () =>
      HttpResponse.json(state.latest ? [state.latest] : []),
    ),
    http.get(`${API}/generations/:id`, () => HttpResponse.json(state.latest)),
    http.post(`${API}/materials/9/generations`, () =>
      save(generation({ id: 6, status: "pending", content: null })),
    ),
    http.post(`${API}/generations/5/approve`, async ({ request }) => {
      state.approved.push(await request.json());
      return save(generation({ status: "approved", approved_question_ids: [31] }));
    }),
    http.post(`${API}/generations/5/reject`, () => save(generation({ status: "rejected" }))),
  );
  return state;
}

function openDraft() {
  const user = userEvent.setup();
  renderApp({ path: PAGE, token: "t" });
  return user;
}

describe("study draft", () => {
  it("shows the draft for review with nothing selected and model text as plain text", async () => {
    mockDraft();
    openDraft();
    expect(await screen.findByText("Indexes speed up reads.")).toBeInTheDocument();
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(2);
    boxes.forEach((box) => {
      expect(box).not.toBeChecked();
    });
    expect(screen.getByRole("button", { name: "Add selected to quiz" })).toBeDisabled();
    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(document.querySelector("img[src='x']")).toBeNull();
  });

  it("adds only the chosen questions to the quiz", async () => {
    const state = mockDraft();
    const user = openDraft();
    await user.click(await screen.findByRole("checkbox", { name: "What does an index speed up?" }));
    expect(screen.getByText("1 question selected")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add selected to quiz" }));
    expect(await screen.findByRole("heading", { name: "Draft approved" })).toBeInTheDocument();
    expect(state.approved).toEqual([{ question_indexes: [0] }]);
    expect(screen.getByRole("link", { name: "Open quiz" })).toHaveAttribute(
      "href",
      "/studio/courses/1/quizzes/9",
    );
  });

  it("asks for a quiz first when the module has none", async () => {
    const state = mockDraft({ quizId: null });
    server.use(
      http.post(`${API}/modules/51/quiz`, () => {
        state.quizId = 12;
        return HttpResponse.json(
          {
            id: 12,
            module_id: 51,
            title: "Module quiz",
            passing_score: 60,
            max_attempts: null,
            has_attempts: false,
            total_points: 0,
            questions: [],
          },
          { status: 201 },
        );
      }),
    );
    const user = openDraft();
    await user.click(await screen.findByRole("button", { name: "Select all" }));
    const add = screen.getByRole("button", { name: "Add selected to quiz" });
    expect(add).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Add quiz" }));
    await waitFor(() => {
      expect(add).toBeEnabled();
    });
    expect(screen.getByText("2 questions selected")).toBeInTheDocument();
  });

  it("rejects only after a confirmation and then offers a new draft", async () => {
    mockDraft();
    const user = openDraft();
    await user.click(await screen.findByRole("button", { name: "Reject draft" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Reject draft" }));
    expect(await screen.findByRole("heading", { name: "Draft rejected" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate new draft" })).toBeInTheDocument();
  });

  it("starts a generation and follows it until the draft is ready", async () => {
    const state = mockDraft({ latest: null });
    const user = openDraft();
    await user.click(await screen.findByRole("button", { name: "Generate draft" }));
    expect(await screen.findByRole("heading", { name: "Writing the draft" })).toBeInTheDocument();
    state.latest = generation({ id: 6 });
    expect(
      await screen.findByText("Indexes speed up reads.", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  }, 10_000);

  it("shows why a draft failed", async () => {
    mockDraft({
      latest: generation({ status: "failed", error: "unusable answer: refused", content: null }),
    });
    openDraft();
    expect(await screen.findByText("Reason: unusable answer: refused")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("shows the message of the API when a request is refused", async () => {
    mockDraft({ latest: null });
    server.use(
      http.post(`${API}/materials/9/generations`, () =>
        HttpResponse.json(
          { detail: "Study material generation is not available" },
          { status: 503 },
        ),
      ),
    );
    const user = openDraft();
    await user.click(await screen.findByRole("button", { name: "Generate draft" }));
    expect(
      await screen.findByText("Study material generation is not available"),
    ).toBeInTheDocument();
  });

  it("explains why a file without text cannot be used", async () => {
    mockDraft({}, "needs_ocr");
    openDraft();
    expect(
      await screen.findByRole("heading", { name: "The text of this file is not ready" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Scanned file, no text to use/)).toBeInTheDocument();
  });

  it("links from a lesson file to its draft only when the text is ready", async () => {
    mockDraft();
    server.use(
      http.get(`${API}/lessons/101`, () =>
        HttpResponse.json(
          lesson([material(), { ...material("queued"), id: 10, title: "Second file" }]),
        ),
      ),
    );
    renderApp({ path: "/studio/courses/1/lessons/101", token: "t" });
    expect(
      await screen.findByRole("link", { name: /^Study draft\s*for Indexes lecture$/ }),
    ).toHaveAttribute("href", PAGE);
    expect(screen.queryByRole("link", { name: /for Second file/ })).toBeNull();
    expect(screen.getByText("Reading the text")).toBeInTheDocument();
  });
});
