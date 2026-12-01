import type { StudyDraft } from "@/api/types";
import { Badge } from "@/components/ui/badge";

export function DraftOverview({ draft }: { draft: StudyDraft }) {
  return (
    <section
      aria-labelledby="draft-overview-heading"
      className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-6"
    >
      <h2 id="draft-overview-heading" className="text-h2">
        Summary
      </h2>
      <p className="whitespace-pre-line">{draft.summary}</p>
      <ul aria-label="Topics" className="flex flex-wrap gap-2">
        {draft.topics.map((topic, position) => (
          <li key={`${position}-${topic}`}>
            <Badge tone="neutral" className="h-auto py-1 whitespace-normal">
              {topic}
            </Badge>
          </li>
        ))}
      </ul>
      {draft.terms.length > 0 ? (
        <>
          <h3 className="text-h3 font-semibold">Terms</h3>
          <dl className="flex flex-col gap-3">
            {draft.terms.map((term, position) => (
              <div key={`${position}-${term.term}`}>
                <dt className="font-semibold">{term.term}</dt>
                <dd className="text-muted">{term.definition}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : null}
      <p className="text-small text-muted">
        The summary and terms are for your review. They are not shown to students.
      </p>
    </section>
  );
}
