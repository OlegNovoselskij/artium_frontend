import { describe, expect, it } from "vitest";

import { approvalIndexes, isWriting, questionsCount, textState, toggled } from "./draft-model";

describe("draft model", () => {
  it("knows when the text of a file can be used", () => {
    expect(textState("done")).toEqual({ kind: "ready" });
    expect(textState("pending")).toEqual({ kind: "working" });
    expect(textState("queued")).toEqual({ kind: "working" });
    expect(textState("needs_ocr").kind).toBe("unavailable");
    expect(textState(null)).toEqual({ kind: "off" });
  });

  it("treats only pending and queued generations as being written", () => {
    expect(["pending", "queued", "ready", "failed"].map(isWriting)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("selects, unselects and sends the questions in their order", () => {
    const selected = toggled(toggled(toggled(new Set<number>(), 3), 0), 1);
    expect(approvalIndexes(toggled(selected, 1))).toEqual([0, 3]);
    expect(questionsCount(1)).toBe("1 question");
    expect(questionsCount(2)).toBe("2 questions");
  });
});
