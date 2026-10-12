import { api } from "@/api/client";
import { toApiError } from "@/api/errors";
import { unwrap } from "@/api/unwrap";
import { contentTypeOf } from "@/lib/file-rules";
import { UploadError, uploadFile } from "@/lib/upload";

export type CoverChange =
  { kind: "keep" } | { kind: "replace"; file: File; previewUrl: string } | { kind: "remove" };

export const KEEP_COVER: CoverChange = { kind: "keep" };

const IGNORE_PROGRESS = (): void => undefined;

export function hasCoverChange(change: CoverChange): boolean {
  return change.kind !== "keep";
}

export function coverErrorMessage(error: unknown): string {
  return error instanceof UploadError ? error.message : toApiError(error).message;
}

async function uploadCover(courseId: number, file: File): Promise<void> {
  const path = { course_id: courseId };
  const instructions = await unwrap(
    api.POST("/api/v1/courses/{course_id}/cover/upload-url", {
      params: { path },
      body: { filename: file.name, content_type: contentTypeOf(file), size: file.size },
    }),
  );
  await uploadFile({
    url: instructions.upload_url,
    headers: instructions.headers,
    file,
    onProgress: IGNORE_PROGRESS,
  });
  await unwrap(
    api.POST("/api/v1/courses/{course_id}/cover/confirm", {
      params: { path },
      body: { upload_ticket: instructions.upload_ticket },
    }),
  );
}

async function removeCover(courseId: number): Promise<void> {
  await unwrap(
    api.DELETE("/api/v1/courses/{course_id}/cover", { params: { path: { course_id: courseId } } }),
  );
}

export async function applyCoverChange(courseId: number, change: CoverChange): Promise<void> {
  if (change.kind === "replace") await uploadCover(courseId, change.file);
  if (change.kind === "remove") await removeCover(courseId);
}

export async function applyCoverChangeSafely(
  courseId: number,
  change: CoverChange,
): Promise<string | null> {
  try {
    await applyCoverChange(courseId, change);
    return null;
  } catch (error) {
    return coverErrorMessage(error);
  }
}
