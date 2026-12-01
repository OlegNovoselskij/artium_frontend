# Backend changes

Changes made to the backend while building the frontend.

## 2026-10-11 Module count on course cards

- Commit: fff0403 in backend
- Change: `CourseListItem` (and so `CourseOut`) gets an integer `modules_count`, computed from the `modules` relationship that the course queries now load with `selectinload`.
- Reason: the catalog cards and dashboard show one progress segment per module, which needs the module count without fetching every program.
- Contract impact: `GET /courses`, `GET /courses/{id}`, `GET /courses/mine`, enrollment and history payloads that embed a course; additive yes.

## 2026-10-12 Quiz id and question count in the program

- Commit: f4b0af8 in backend
- Change: `ModuleOut` gets `quiz_id` (nullable integer) and `quiz_questions_count`; the program query loads quizzes with their questions.
- Reason: a teacher cannot find the quiz of a module from the program, so the quiz builder had no way to open it; the public program can also show "N questions" per module quiz.
- Contract impact: `GET /courses/{id}/program` and every response that embeds a module (`PUT /modules/{id}/lessons/order`, `PATCH /modules/{id}`, `POST /courses/{id}/modules`); additive yes.

## 2026-10-12 Course cover upload

- Commit: 357a77c in backend
- Change: `POST /courses/{id}/cover/upload-url`, `POST /courses/{id}/cover/confirm` and `DELETE /courses/{id}/cover`; new nullable `courses.cover_key` column with an Alembic migration. The upload ticket can now be bound to a course. Confirmed covers get a public URL, and the bucket policy allows anonymous reads only for `courses/*/cover/*`; videos and materials stay private.
- Reason: teachers choose a cover image file in the course form instead of pasting a link.
- Contract impact: three new endpoints, `cover_url` now filled from storage; `cover_url` in create and update requests is still accepted, additive yes.

## 2026-10-22 Storage quota and signed upload size

- Commits: e0376eb, cee789e, fb1f051 in backend
- Change: the total size of videos, materials and covers is capped (`STORAGE_QUOTA_BYTES`, 8 GiB by default). `POST /lessons/{id}/video/upload-url`, `POST /lessons/{id}/materials/upload-url` and `POST /courses/{id}/cover/upload-url` answer `507` when the declared size does not fit, and so do the matching `confirm` endpoints (the uploaded file is removed). The presigned PUT URL now signs `Content-Length`, so the storage rejects a file whose size differs from the declared `size`.
- Error: HTTP `507`, body `{"detail": "Storage limit reached. Please contact the administrator"}`. It is shown to the teacher: show `detail` in the error toast of the upload.
- Client rule: `size` in the upload-url request must equal `file.size` exactly, and the PUT must send that file unchanged (the browser sets `Content-Length` itself). The frontend already does this in `media-api.ts` and `cover.ts`.
- Also: emails are capped per UTC day (`EMAIL_DAILY_LIMIT`, 90 by default); above it, emails such as verification codes wait in the queue until the next day. No API change.
- Contract impact: new `507` response on the upload and confirm endpoints; additive yes.

## 2026-11-30 Text extraction status of lesson materials

- Commit: c083f8f in backend
- Change: `MaterialOut` gets `processing_status`: `pending`, `queued`, `done`, `needs_ocr`, `no_text`, `skipped`, `failed` or `null` (the file was never sent, for example in local development). A new `app/document_worker.py` sends new materials to the text extraction Lambda through SQS and saves the results; new nullable columns in `lesson_materials` with an Alembic migration.
- Reason: first step of the AI course assistant; the extracted text will be the input for search and chat.
- Contract impact: `POST /lessons/{id}/materials/confirm` and every response that embeds a lesson with materials; additive yes. No UI change is required.

## 2026-11-30 Study material drafts from lesson materials

- Commit: ed42afa in backend
- Change: for the teacher of the course and admins. `POST /materials/{id}/generations` (202, at most 20 an hour) asks for a draft of a material whose `processing_status` is `done`; `GET /materials/{id}/generations` lists them (without content); `GET /generations/{id}` returns the status and, when `ready`, `content` (`summary`, `topics`, `terms`, `questions`); `POST /generations/{id}/approve` with `{"question_indexes": [0, 2]}` copies the chosen questions into the quiz of the module; `POST /generations/{id}/reject`. Statuses: `pending`, `queued`, `ready`, `failed` (see `error`), `approved`, `rejected`. A new table with an Alembic migration.
- Errors: `409` there is already an open generation, the text is not extracted, the draft is not `ready`, or the module has no quiz yet (see `detail`); `422` wrong indexes; `429` too many requests; `503` generation is off (local development).
- Client rule: poll `GET /generations/{id}` while the status is `pending` or `queued`. The texts in `content` come from a model: render them as plain text, never as HTML or unfiltered Markdown.
- Reason: second step of the AI course assistant, with a human review before students see anything.
- Contract impact: five new endpoints; additive yes. The teacher UI lives in `src/features/studio/drafts`: a "Study draft" link on each material with extracted text opens the review page.
