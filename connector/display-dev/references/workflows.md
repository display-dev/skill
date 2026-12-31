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
| Host attachment | `file` |

When the hosted tool lists `file` and the host supports file uploads, attach
the selected file directly. Let the host supply `file` and complete the
transfer. Never invent file metadata, paste a local path, expose a transfer
URL or handle `requestState` yourself. Otherwise omit `file` and choose an
available source. A transfer alone does not confirm a save.

For example, attach `report.html.zip` to `create_file` with
`entry_path: "pages/report.html"`. To replace the tree at the same link,
attach the new ZIP to `update_file` with the original `file_id`, current
`base_revision` and a new `idempotency_key`. A single HTML file keeps
supporting files by default. Use `source_mode: "replace"` to remove them
only when requested. An attached Markdown file replaces the whole document.
To keep images, edit the Markdown text inline or attach a complete `.textpack`.

If the save result is lost, retry only within 24 hours of the original
attempt and with user approval. Keep the same credential, bytes, filename,
media type, destination, options, original
`base_revision` (for replacement) and `idempotency_key`. Display can return
the saved revision without another upload. Never retry with a new key.
After 24 hours, even the same key can create a duplicate. Check the
destination and version history before considering a new write. If the
outcome is still unclear, stop.

Display checks generic `.textpack` files sent as ZIP or octet-stream for
Markdown content up to the archive limit (about 66.3 MB). If the save
explicitly rejects an ordinary file over 50 MB with a 50 MB limit, use
multipart staging only if the file qualifies and the user wants to store
it as an ordinary file. Never use this fallback for an uncertain save or
an explicit Markdown package.

For a staged Spaces file, send `filename`, `size_bytes`, `content_type` and
`sha256` to `create_upload`. Omit `content`, `filename` and `content_type`
from the subsequent write. For a staged artifact, pass `upload_id` to
`publish` and omit `content` and `format`.

Stage a file only if the host can send the exact bytes to the supplied
upload URL with the returned headers. Otherwise, ask the user to upload
the file in Display and provide its link. Treat `upload_id` as a bearer
token. Use it only for that upload, its renewal and its matching write. Keep it, the
URL and headers out of replies, logs, files and unrelated tools.
Return the saved URL from Display. Never construct one from an ID.

## HTML with supporting files

Use one browser-ready `.html.zip`. Check the audience for every file,
including unlinked assets. Leave secrets and unrelated files out.
Use relative file URLs, including in scripts. Display serves one opening
page. Use the requested page, the saved choice in root `info.json`, root
`index.html`, or the only HTML file, in that order. Ask if still ambiguous.
Never substitute just the opening page when transfer is unavailable.

Measure the ZIP’s exact byte length for `size_bytes` and transfer selection.
Both the ZIP and its extracted files must fit the destination plan’s limit.
Free allows 10 MB. Legacy Solo, Legacy Pro
and standard Enterprise allow 50 MB. Current Solo, Team and Business allow
150 MiB (157,286,400 bytes).

A public link from a signed-in account still uses that account’s destination
plan. Anonymous publishing limits both the ZIP and its extracted files to
50 MB each. The anonymous remote tool accepts inline content only.

- **Spaces with host uploads.** Attach the ZIP as described above.
- **Spaces with staging.** Use the staged fields above with
  `content_type: "application/vnd.display.html+zip"`. For a folder, pass
  the same `parent_id` to `create_upload` and `create_file`. For replacement,
  stage with `file_id` instead. Above 50 MB use multipart. Pass `upload_id`
  and any `entry_path` override to `create_file` or `update_file`.
- **Artifact.** Set a custom entry in root `info.json` before staging,
  for example `{"version":1,"type":"text/html","entry":"pages/report.html"}`.
  Up to 50 MB pass only `filename` ending in `.html.zip` and `size_bytes`
  to `create_upload`, even for updates. Above 50 MB use multipart with
  the filename, size, HTML ZIP media type and lowercase hex `sha256`.
  For a multipart artifact update, set `file_id` on `create_upload` to the
  same value as `short_id` on `publish`. Call `publish` with `upload_id`
  and, for updates, `short_id` and `base_version`.
  Use a fresh upload for each new version.

A single HTML update keeps all supporting files. For an opening-page edit
with `update_file`, send one HTML file with `source_mode: "entry"` and omit
`entry_path`. To remove or change a supporting file, start from a full export
of the current revision unless you know the supplied ZIP matches it. Keep
the root `info.json` or select the same opening page again. Send the complete
revised ZIP. To switch to standalone HTML, send one HTML
file with `source_mode: "replace"` on `update_file`. Preserve the original
`base_revision` and request key for an exact retry. In Spaces, use
`read_file` for the opening page and `export_file` for the entire Page.
Compare the paths and extracted bytes of the supplied files. Display may
add or update root `info.json`, so check its `entry` separately.

## Resume a multipart upload

For eligible general files and HTML ZIPs over 50 MB, include `transfer_mode: "multipart"`
in `create_upload`. For replacements, set `file_id` on the first upload request
to the existing Spaces file’s ID or the artifact’s `short_id`. Reuse the same
`file_id` on renewal.
Use this flow only if the connected tool and host support it.

1. PUT raw slices to `upload_url?partNumber=N` in order, starting at 1.
   Use the returned headers and `part_size_bytes` except for the final
   remainder. Retry a part with identical bytes and number. POST an empty
   body to `complete_url` with the same bearer. Replay a lost completion.
2. On interruption and before saving, repeat the same `create_upload`
   request with the previous `upload_id` as `resume_upload_id`. Recheck
   size and SHA-256 if the source was reselected. Use the new 15-minute
   ticket. Skip `uploaded_parts`. If `completed` is true, skip transfer
   and completion. Renewal requires retained staging and is available
   only within one day of starting.
3. Save with the fresh `upload_id`. For an uncertain `publish`, check the
   saved version before another write. For a lost Spaces response, retry the
   exact write only within 24 hours of the original attempt, before renewing.
   Keep the original `idempotency_key` and replacement `base_revision`.
   Check the saved result before starting over.
   Stop if the source changed or access or storage was denied.

## Verify a Spaces save

Check the connected tool's input schema for `verify` before sending it.
Use `verify: true` only for a signed-in person working with standalone
UTF-8 HTML that fits one ordinary `read_file` before and after the change
(up to 65,536 bytes). For older servers, local tools, organization keys,
other formats, staged sources, replacements or larger files, omit the
option and use ordinary authorized reads.

- **Private publication.** Preview the root of My Space with no extra grants.
  Stop on a mismatch. Keep the same organization, parent and grants for
  inline `create_file`. Check the returned ID, current revision, URL and
  empty applied grants. Require `verification.verified: true`, the same URL
  in `verification.url` and `verification.owner_only: true`. Empty grants
  alone never prove privacy. For shared creation use ordinary reads.
- **Exact correction.** Start with the original file ID and canonical URL.
  Use `edit_file` for one unique replacement. Check the returned file ID,
  revision, digest and replaced range. With `verification.verified: true`,
  match `verification.url` to the original link. This confirms content and
  link at the time of the check. For a private file also require
  `verification.owner_only: true` or check access separately. Missing proof
  never turns a private task into a shared one.
- **Shared correction.** By default, call `get_file_access` after editing.
  “Keep sharing settings as they are” requires no pre-edit call.
  Only for an explicit comparison also call `get_file_access` before editing.
  For the default check, describe each visible group, Company or link
  grant and its role without listing individual members. If the access
  list is complete, these grants alone do not block a reply.
  If asked to compare recorded grants, compare recipients, roles and
  invitations. For both checks, describe what is recorded. Do not claim
  who can open the file from grants alone.
  A denied or incomplete baseline blocks the edit.
  Report a mismatch, denial or incomplete result and stop before replying.
- **“Verify that the same people still have access.”** Matching grants
  alone cannot prove the same people still have access. With Display MCP
  alone, stop before editing. Before reading any sharing lists or settings,
  confirm the editor already has authorized access to the organization's
  current membership and sharing policy records. In a Shared Space,
  call `get_space_settings` with the current root's `space_id` before and
  after editing. This requires a Space Manager. Members only can block a reviewer
  without removing their grant. Whenever `isMembersOnly` is true, page
  through `list_space_members` for that Space using the same connection.
  Count only active root members, including verified members of eligible
  groups. A file or folder grant, Company access or a pending invitation
  does not establish Space membership. My Space has no such restriction.
  At both checks, require current evidence of account status and any
  applicable external sharing rules. A deactivated member or a blocked
  guest can still have a grant. File grants, Space settings and even an
  `active` Space member row cannot prove organization eligibility.
  Use fresh records after saving. Never request broader access or
  reuse the earlier snapshot.
  Treat missing evidence as incomplete. Report only the records you
  verified. Never substitute a grant comparison for a request about people.
  For a same-people comparison, stop if you cannot verify group or
  Company membership or if anyone with the link has access. You cannot
  verify eligibility if the Space type or required settings are unknown
  or denied. For an incomplete baseline, stop before editing.
  After a save, report any uncertainty or change and stop before replying.
  Never change permissions to complete a check. Only confirm unchanged
  access when both checks establish the same people and roles.
- Only if the user explicitly requests **content and link only** for a
  shared file, skip both audience reads. Say you left sharing settings
  alone without claiming you checked access. Never switch to this path
  after a failed check.

For private fallback and shared checks, use the editor's connection for
each check and follow all pages. `get_file_access` omits email invitations
on ancestor folders. Confirm the current parent with `get_file` unless
you already have current evidence. A preview or earlier location is
insufficient. If the parent is a verified Space root, no folder checks
are needed. Otherwise use `get_folder` to trace the path to a known root.
Check `get_folder_access` for invitations on each folder below the root,
including the parent. Repeat for each required snapshot. Treat a missing
ancestor, inherited summaries, hidden keys or redacted entries as
incomplete, even on the last page. Never confirm privacy from an owner
row alone.

A saved receipt with missing or false verification still means the write
succeeded. Use only the missing checks. Read the saved bytes with `read_file`,
confirm the current head, parent and link with `get_file`, or inspect access
with `get_file_access`. Require complete evidence, including inherited access.
Honor denials. Report uncertainty and stop before replying if any required
check fails. Never repeat a confirmed write for proof. If the receipt is
lost or the server rejects an advertised option, check state and history
before recovery. If the schema rejected `verify` and you confirm no write
occurred, omit `verify` once with the same key and other inputs, then use
ordinary reads. For an uncertain outcome keep the same key and exact inputs.
Stop if you cannot establish what happened.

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
   when present. In Spaces, list open roots. For relevant roots with replies, read them
   with `list_comments`, `file_id` and `thread_id`. Page through replies
   with the same filters. Keep root comment IDs and original anchors. Check
   each requested correction against the current source. For Spaces, call
   `read_file` for the current source and base. Follow “Verify a Spaces save”
   above, including the pre-edit check for a requested comparison.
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
4. Check the saved correction, original link and required audience. Use
   the Spaces verification steps above or read back the artifact.
   Only after those checks pass, reply with `add_comment` and the root `parent_id` only on
   threads the change addressed. For Spaces replies, include `file_id` and
   `idempotency_key`. Omit the anchor and `base_revision`. Resolve threads
   only when requested. A declined reply leaves the edit intact.
   Summarize the changes and list any feedback that still needs a decision.
