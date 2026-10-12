import { describe, expect, it } from "vitest";

import { courseSchema, isCourseLevel, toCoursePayload } from "./course-schema";

const valid = {
  title: "TypeScript from zero",
  description: "A practical course.",
  category_id: 1,
  level: "beginner",
  price: "49.90",
} as const;

describe("courseSchema", () => {
  it("accepts a complete course", () => {
    expect(courseSchema.safeParse(valid).success).toBe(true);
  });

  it("requires a title of at least three characters", () => {
    expect(courseSchema.safeParse({ ...valid, title: "ab" }).success).toBe(false);
  });

  it("accepts whole and decimal prices and rejects other formats", () => {
    for (const price of ["0", "49", "49.9", "49.90"]) {
      expect(courseSchema.safeParse({ ...valid, price }).success).toBe(true);
    }
    for (const price of ["", "-5", "4,5", "49.999", "abc"]) {
      expect(courseSchema.safeParse({ ...valid, price }).success).toBe(false);
    }
  });

  it("requires a category", () => {
    expect(courseSchema.safeParse({ ...valid, category_id: 0 }).success).toBe(false);
  });
});

describe("toCoursePayload", () => {
  it("turns an empty description into null and never carries a cover link", () => {
    const payload = toCoursePayload({ ...valid, description: "" });
    expect(payload).toMatchObject({ description: null, price: "49.90" });
    expect(payload).not.toHaveProperty("cover_url");
  });
});

describe("isCourseLevel", () => {
  it("recognises backend levels only", () => {
    expect(isCourseLevel("advanced")).toBe(true);
    expect(isCourseLevel("expert")).toBe(false);
  });
});
