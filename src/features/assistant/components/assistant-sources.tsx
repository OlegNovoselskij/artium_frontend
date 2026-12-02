import { Link } from "react-router";

import type { AnswerSource } from "@/api/types";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { lessonPath } from "@/lib/paths";

const HEADINGS_SEPARATOR = " › ";

function sourceDetails(source: AnswerSource): string {
  const parts = [source.material_title, ...(source.page === null ? [] : [`page ${source.page}`])];
  return parts.join(" · ");
}

export function AssistantSources({ sources }: { sources: readonly AnswerSource[] }) {
  if (sources.length === 0) return null;

  return (
    <div className="mt-4 border-t border-line pt-3">
      <h3 className="text-small font-semibold text-ink-soft">Sources</h3>
      <Accordion type="multiple" className="mt-2 flex flex-col gap-2">
        {sources.map((source, index) => (
          <AccordionItem key={source.chunk_id} value={String(source.chunk_id)}>
            <AccordionTrigger className="gap-3 p-3 text-small">
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {index + 1}. {source.lesson_title}
                </span>
                <span className="block truncate text-muted">{sourceDetails(source)}</span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="flex flex-col items-start gap-2 p-3">
              {source.headings.length > 0 ? (
                <p className="text-small font-semibold text-ink-soft">
                  {source.headings.join(HEADINGS_SEPARATOR)}
                </p>
              ) : null}
              <p className="whitespace-pre-wrap text-small text-ink-soft">{source.content}</p>
              <Button asChild variant="link" size="sm">
                <Link to={lessonPath(source.course_id, source.lesson_id)}>
                  Open lesson {source.lesson_title}
                </Link>
              </Button>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
