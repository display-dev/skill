# Choose the workflow for this item

Keep Spaces file IDs and revisions separate from artifact short IDs and
numbered versions. Never retry a denial through another tool or account.
If a required tool is missing, explain what the connection allows.

## Publish HTML or Markdown

Use the exact source the user selected. Never publish a partial document
or a local path as its contents. Keep private work private. Get explicit
approval before widening access, including through a folder or Space.

- For Spaces, call `preview_file_creation` with the intended destination
  and grants. Check inherited access too. For a private file, use My Space
  with no extra grants. Stop if the preview differs from the request.
  Call `create_file` with the same destination and grants. Choose one
  source from the table below.
- For an artifact, use `publish`. Pass `content` for inline source. Set `format`
  only for inline creation. Use `private` for personal access and invitations.
  Use `company` or `public` only when requested.
  Share only with people the user named. If this account cannot publish to
  the requested audience, stop.

In Spaces, use a new `idempotency_key` for each create, replacement, edit
or comment reply. Reuse it only for an exact retry.
For `create_file` and `update_file`, send exactly the source fields in one row.

| Source | Fields on the Spaces write |
| --- | --- |
| Inline | `content`, `filename`, `content_type` |
| Staged | `upload_id` |

For a staged Spaces file, send `filename`, `size_bytes`, `content_type` and
`sha256` to `create_upload`. Omit `content`, `filename` and `content_type`
from the subsequent write. For a staged artifact, pass `upload_id` to
`publish` and omit `content` and `format`.

Stage a file only if the host can send the exact bytes to the supplied
upload URL with the returned headers. Otherwise, ask the user to upload
the file in Display and provide its link. Treat `upload_id` as a bearer
token. Use it only for that upload and its matching write. Keep it, the
URL and headers out of replies, logs, files and unrelated tools.
Return the saved URL from Display. Never construct one from an ID.

## Find and read

Use `search` for items and `search_docs` for Display help. Preserve the
organization and filters across pages. Check each result's kind. A folder
match does not prove what a file contains. Ask which item to use if several
match. Keep the revision fixed while reading ranges.

- For a Spaces folder, pass its ID as `folder_id` to `list_folder_contents`.
  Never send a folder ID to a file reader.
- For a Spaces file, use `get_file`, then `search_file` or `read_file`.
- For artifacts, use `get_metadata`, then `search` with `short_id` for
  literal text or `read` with the saved version for source ranges.

## Revise from comments

1. Read `list_comments` on the original item. Follow the returned cursor
   when present. In Spaces, read each relevant thread's replies separately
   with `list_comments`, `file_id` and `thread_id`. Page through replies
   with the same filters. Keep root comment IDs and original anchors. Check
   each requested correction against the current source.
2. For one unique passage, use `edit_file` with `base_revision` in Spaces,
   or `edit` with `base_version` for an artifact. For a full replacement,
   read the complete source first. Use `update_file` with the same file ID
   and base revision, or `publish` with the original `short_id` and base
   version. Keep access settings unchanged.
3. Keep the same idempotency key and exact inputs for a retry of the same
   native operation. On a stale base, read the new source and reconcile
   the change. Never just substitute the latest revision. On an uncertain
   result, inspect history and source before another write. Stop if you
   cannot tell whether it succeeded.
4. Read back the saved revision. Check the correction, original link and
   audience. Reply with `add_comment` and the root `parent_id` only on
   threads the change addressed. For Spaces replies, include `file_id` and
   `idempotency_key`. Omit the anchor and `base_revision`. Resolve threads
   only when requested.
   Summarize the changes and list any feedback that still needs a decision.
