# Staged remote MCP upload

## Choose the upload for multi-file HTML

Stage a prepared `.html.zip`. Select the transfer by ZIP byte length.
Both the ZIP and its extracted files must fit the destination plan’s limit.
Free allows 10 MB. Legacy Solo, Legacy Pro and standard Enterprise allow
50 MB. Current Solo, Team and Business allow 150 MiB (157,286,400 bytes).

| Final action | Inputs to `create_upload` |
| --- | --- |
| `create_file` or `update_file` at any size | Use the native fields below with `content_type: "application/vnd.display.html+zip"`. |
| `publish` up to 50 MB, including updates | Only `filename` ending in `.html.zip` and `size_bytes`. Follow the single-transfer procedure below. |
| `publish` above 50 MB | Use the same HTML media type, `filename`, `size_bytes`, lowercase hex `sha256` and `transfer_mode: "multipart"`. For an artifact update, set `file_id` to the same value as `short_id` on `publish`. |

For a multipart `publish`, follow steps 2 and 3 below, then go to step 3
under **Artifact publishing**. Use a fresh upload for each new version.
If a write is uncertain, check the saved result before starting over.

## Native Space files

Use a file path for large files with `dsp file create`, `dsp file update` or
local MCP (`file_path`). Keep the process running. Closing it or the browser
tab can require starting again.

For hosted MCP, check the current schema and confirm the destination,
audience and exact source. Keep credentials and temporary URLs out of logs
and replies. Use code execution with access to the first-party API.

1. Call `create_upload` with `filename`, `content_type`, exact `size_bytes` and
   lowercase hex `sha256`. For a folder, use the same `parent_id` here and on
   `create_file`. For a replacement, pass the original `file_id` instead.
   For eligible files and HTML ZIPs over 50 MB, add `transfer_mode: "multipart"`.
   For a single transfer, PUT the raw bytes once using the supplied URL and headers.
2. For multipart, PUT raw slices in order to `upload_url?partNumber=N` using
   the required headers. Start at 1. Use `part_size_bytes` until the last
   slice, which takes the remaining bytes. Retry an uncertain part with
   identical bytes and number. POST an empty body to `complete_url` with the
   same authorization. Repeat completion if its response was lost.
3. To resume an interrupted transfer or refresh the 15-minute ticket, repeat
   `create_upload` with the same inputs and the last `upload_id` as
   `resume_upload_id` when supported. Renew again before saving. If you
   reselect the source, recheck its length and SHA-256 first.
   Use only the fresh descriptor. Skip numbers in `uploaded_parts`. If
   `completed` is true, skip transfer and completion. For example, after a
   lost reply for part 3, continue with 4 if the server lists 1, 2 and 3.
   Renewal works only while staging remains available and within one day
   of starting. It never extends that window.
4. For `create_file` or `update_file`, pass only the current `upload_id` as
   the source. If the result is uncertain, retry the same write before
   renewing. Keep the same `idempotency_key`, destination, grants and
   original `base_revision` where applicable. Back off and limit retries.
   Never send concurrent writes or substitute a newer revision. Check the
   saved result before restarting.
   If renewal returns `upload_unavailable`, start a fresh transfer only
   after confirming the write did not commit. Stop if the source changed
   or access or storage was denied.
5. For exact bytes use `export_file` or `dsp file export <fileId> --output <path>`.
   For HTML ZIPs, compare the paths and extracted bytes of the supplied files.
   Display may add or update root `info.json`, so check its `entry` separately.
   For ordinary files, check the saved length and digest against the source.

## Artifact publishing

Use this procedure for single-transfer `publish`. For HTML ZIPs above 50 MB,
start with the multipart steps above.

1. Measure the raw file byte length without reading its contents into the
   conversation. Call `create_upload` with the basename and exact `size_bytes`.
2. In code execution, send the raw file bytes with `PUT` to the returned
   first-party `upload_url`. Use every exact entry in `required_headers`,
   including `Authorization`, `Content-Type`, and `Content-Length`. Do not
   encode the file as JSON, base64, or multipart form data. It is acceptable
   for the initiating execution trace to show the URL and bearer.
3. Call `publish` once with the returned `upload_id` plus the user-approved
   name, visibility, sharing, or `short_id` / `base_version` update fields. For
   an ordinary authenticated publish, omit visibility; pass `company` only
   when the user asked to share with the organization. Do not also pass `content` or `format`.
4. Report the canonical artifact URL and relevant publish result. Do not repeat
   the upload bearer or source. Discard the upload ID.

The capability expires after 15 minutes.
Do not finalize the same staged create concurrently.
For a single transfer, if `publish` returns `upload_unavailable`, check the
saved version first. If no write occurred, start again with a new
`create_upload` without inferring or revealing whether expiry, ticket validity,
organization binding, or a missing object caused it. If it returns
`upload_size_mismatch`, report that exact mismatch, measure the raw file again,
and start with a new upload. Never reuse the old upload ID. The organization's current per-artifact size
limit still applies, including when that limit changes between staging and
publishing.

For Claude Cowork Team and Enterprise, an Owner or Primary Owner must allow
`api.display.dev` for code execution, then the user must start a new task. MCP
connector traffic uses a separate path and does not grant shell egress.
Personal Claude Pro and Max currently provide no custom code-execution domain
allowlist, so large staged publishing is unavailable there; use one of the
fallbacks in `SKILL.md`.

Example:

```text
User: Publish the 20MB report generated in code execution for my organization.
Agent: Confirms the authorized remote tools, measures the file, calls
create_upload, transfers raw bytes through api.display.dev with every returned
header, calls publish(upload_id=...), and reports the artifact URL without the
temporary bearer or source.
```

