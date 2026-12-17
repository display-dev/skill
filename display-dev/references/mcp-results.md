# Read MCP results

Check `isError` first. If output validation fails after a write, read the
current state before retrying. The write may have succeeded.

For tools with an `outputSchema`, use `structuredContent`. If your host
shows only text, parse the first text block as JSON once. Bounded,
unpaginated lists such as `list_email_domains` return arrays. Paginated
lists return an object with page data and cursor metadata. On older
protocol versions, an array or string can arrive wrapped in
`structuredContent.result`. Local MCP `export` returns a JSON string.

Older local tools without an output schema can return different shapes.
CLI 0.65.0 returns `{ "data": [...] }` for `list_email_domains` and raw
source for `export`.

The structured result and its JSON text copy must fit in one 10 MiB local
MCP message. Allow just under 5 MiB for plain source.
Escaping can lower that limit. If a result is too
large (`request_failed`), keep the session open. Use the same account and
target. Check local CLI access before using it. Keep large results out of
the conversation. Save CLI output only in an authorized location.

- For the full source, save the output of `dsp export <shortId>[@<version>]`
  to a new local file. Read that file in ranges. Add
  `--format markdown` for Markdown conversion. Use `read` for original source ranges.
- For artifact comments, use `dsp comment list --artifact <shortId>` with
  the same filters. For metadata, use `dsp get-metadata <shortId>`.
- For Spaces files, page MCP `list_comments` with `file_id`, `limit` and
  `cursor`. Short IDs do not support paging.
