import { FileText, Sparkles, Trash2 } from "lucide-react";
import { Link } from "react-router";

import type { Material } from "@/api/types";
import { Button } from "@/components/ui/button";
import { fileTypeLabel, formatBytes } from "@/lib/files";

import { textState, type TextState } from "../../drafts/draft-model";

const EXTRACTING_LABEL = "Reading the text";

function textNote(text: TextState): string | null {
  if (text.kind === "working") return EXTRACTING_LABEL;
  return text.kind === "unavailable" ? text.reason : null;
}

interface MaterialRowProps {
  material: Material;
  draftPath: string;
  removing: boolean;
  onRemove: () => void;
}

export function MaterialRow({ material, draftPath, removing, onRemove }: MaterialRowProps) {
  const text = textState(material.processing_status);
  const note = textNote(text);
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-3">
      <FileText aria-hidden="true" className="size-5 shrink-0 text-brand-600" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{material.title}</p>
        <p className="truncate text-small text-muted">
          {fileTypeLabel(material.content_type, material.original_filename)}
          {material.size_bytes === null ? "" : ` · ${formatBytes(material.size_bytes)}`}
        </p>
        {note ? (
          <p role="status" className="text-small text-ink-soft">
            {note}
          </p>
        ) : null}
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={`Remove ${material.title}`}
        disabled={removing}
        onClick={onRemove}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      {text.kind === "ready" ? (
        <Button asChild variant="secondary" size="sm">
          <Link to={draftPath}>
            <Sparkles aria-hidden="true" />
            Study draft
            <span className="sr-only"> for {material.title}</span>
          </Link>
        </Button>
      ) : null}
    </li>
  );
}
