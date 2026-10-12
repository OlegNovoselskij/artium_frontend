import { ImagePlus } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { CourseCover } from "@/components/domain/course-cover";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { COVER_RULES, validateFile } from "@/lib/file-rules";

import { KEEP_COVER, type CoverChange } from "../cover";

interface CoverPickerProps {
  courseId: number;
  title: string;
  currentUrl: string | null;
  change: CoverChange;
  onChange: (change: CoverChange) => void;
  disabled: boolean;
}

function revoke(url: string | null): void {
  if (url !== null) URL.revokeObjectURL(url);
}

export function CoverPicker({
  courseId,
  title,
  currentUrl,
  change,
  onChange,
  disabled,
}: CoverPickerProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const input = useRef<HTMLInputElement>(null);
  const previewUrl = useRef<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(
    () => () => {
      revoke(previewUrl.current);
    },
    [],
  );

  function choose(file: File | undefined): void {
    if (file === undefined) return;
    const validation = validateFile(file, COVER_RULES);
    setProblem(validation);
    if (validation !== null) return;
    revoke(previewUrl.current);
    previewUrl.current = URL.createObjectURL(file);
    onChange({ kind: "replace", file, previewUrl: previewUrl.current });
  }

  function reset(next: CoverChange): void {
    revoke(previewUrl.current);
    previewUrl.current = null;
    setProblem(null);
    onChange(next);
  }

  const hasStoredCover = currentUrl !== null && currentUrl !== "";
  const showsImage = change.kind === "replace" || (change.kind === "keep" && hasStoredCover);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={inputId}>Cover image</Label>
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-full max-w-60 overflow-hidden rounded-card border border-line">
          {change.kind === "replace" ? (
            <img
              src={change.previewUrl}
              alt={`Selected cover: ${change.file.name}`}
              className="aspect-video w-full bg-sunken object-cover"
            />
          ) : (
            <CourseCover
              courseId={courseId}
              title={title}
              coverUrl={change.kind === "keep" ? currentUrl : null}
              className="aspect-video"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start gap-2">
          <input
            id={inputId}
            ref={input}
            type="file"
            accept={COVER_RULES.types.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-describedby={hintId}
            disabled={disabled}
            onChange={(event) => {
              choose(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => {
              input.current?.click();
            }}
          >
            <ImagePlus aria-hidden="true" />
            {showsImage ? "Replace image" : "Choose image"}
          </Button>
          {change.kind === "replace" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                reset(KEEP_COVER);
              }}
            >
              Discard selection
            </Button>
          ) : null}
          {change.kind === "keep" && hasStoredCover ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                reset({ kind: "remove" });
              }}
            >
              Remove image
            </Button>
          ) : null}
          {change.kind === "remove" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                reset(KEEP_COVER);
              }}
            >
              Keep current image
            </Button>
          ) : null}
          <p id={hintId} className="text-small text-muted">
            {COVER_RULES.hint}. A generated cover is used when there is no image.
            {change.kind === "replace" ? " The image is uploaded when you save." : ""}
          </p>
        </div>
      </div>
      {problem ? (
        <p role="alert" className="text-small text-danger-ink">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
