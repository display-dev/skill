# display.dev skill

Public agent skill that teaches your AI assistant how to publish small inline values or large generated files, copy, browse, search, read, edit, share, create an account, sign in, claim an anonymous publish, and iterate from comments on [display.dev](https://display.dev).

## Install

### Any agent – skill only

```sh
npx skills add display-dev/skill --skill display-dev
```

### Claude Code – plugin (skill + Visualize + bundled MCP server)

```sh
/plugin marketplace add display-dev/skill
/plugin install display-dev@display-dev
```

Then run `/mcp` and complete OAuth for `plugin:display-dev:display-dev`.

The marketplace installs the Display plugin from
[`display-dev/claude-plugin`](https://github.com/display-dev/claude-plugin).
Its [README](https://github.com/display-dev/claude-plugin#readme) documents the
bundled skills, MCP server, hooks, commands, and what they run, fetch, and store.

### Codex – plugin (skill + bundled MCP server)

```sh
codex plugin marketplace add display-dev/skill
```

Then open Codex `/plugins`, install **display.dev**, and complete MCP OAuth when prompted. The Codex plugin bundles the skill *and* the remote MCP server (`https://api.display.dev/v1/mcp`), so `publish`, `create_upload`, `make_copy`, `list`, `search`, `read`, `edit`, `get_metadata`, sharing, and comment tools are available after sign-in – no separate MCP setup.

### Cursor – plugin (skill + bundled MCP server)

The Cursor plugin lives in [`cursor/`](cursor/). It bundles the skill, the remote MCP server (`https://api.display.dev/v1/mcp`) and a `/display-feedback` command for reviewer comments. Sign in through OAuth when Cursor prompts you. See [`cursor/README.md`](cursor/README.md) for install steps.

### Antigravity – plugin (skill + bundled MCP server)

The Antigravity plugin lives in [`antigravity/`](antigravity/). It bundles the skill and the remote MCP server (`https://api.display.dev/v1/mcp`). Sign in through OAuth when Antigravity prompts you. See [`antigravity/README.md`](antigravity/README.md) for install steps.

Works across Claude Code, Cursor, Codex, Antigravity, OpenCode, Hermes, and Pi.

## What you get

Once installed, your assistant picks up the skill on phrasings like:

- "publish this"
- "share this with the org"
- "post this online"
- "make a private link"
- "share with [email]"
- "publish a report" / "share a dashboard" / "publish Markdown"
- "publish the large HTML file generated in code execution"
- "publish this folder as one HTML Page with its images and scripts"
- "list my artifacts" / "find the quarterly report"
- "find the Meeting notes folder"
- "read this artifact" / "search inside this artifact"
- "change this passage in the published report"
- "make a copy of this artifact" / "duplicate version 3"
- "add a company email domain"
- "transfer an email domain"
- "turn email-domain management on or off"

You can publish without a `display.dev` account or any setup – you get a 30-day preview URL and a browser claim URL. To create an account or sign in, connect the bundled remote MCP server through OAuth where the host supports it, or run `dsp login --email you@example.com` in your own terminal and enter the six-digit code there. The installed `dsp` CLI stores the resulting session. The skill never asks for, reads, or relays the code, and never instructs an agent to inspect your inbox.

For HTML with supporting files, give the agent a browser-ready folder or a
prepared `.html.zip`. The CLI and local MCP can publish the folder directly
to Spaces. Hosted MCP needs a ZIP and a host that can transfer it. Choose
the opening page if several are possible. Check every included file before
sharing, even files the page never links to.

Editing the opening page keeps its supporting files. To remove an image or
replace a script, update the same Page with the complete revised folder or ZIP.

Authenticated remote MCP uses inline `publish(content=...)` for small generated
values. For an existing or large HTML/Markdown file, the skill can call
`create_upload`, transfer the raw bytes through `api.display.dev`, and finalize
through the same `publish` action. The temporary credential may appear in the
initiating execution trace but is omitted from final/shared output. The
capability lasts 15 minutes and the ordinary plan, visibility, sharing, and
version checks still apply. Local stdio keeps its `file_path` workflow.

Authenticated publishes are private by default for user-scoped credentials and
company-visible by default for organization-scoped service keys. The skill
passes Company explicitly when the user asks to share with their organization,
and it uses Make a copy as the recovery when a service-created artifact cannot
become Private.

Claude Cowork Team and Enterprise administrators must allow `api.display.dev`
for code execution and start a new task. Personal Claude Pro and Max cannot
currently add that domain, so large Cowork files use the local CLI or dashboard
instead; small inline publishing remains available.

Signing in authenticates the CLI; it does not silently transfer an earlier anonymous publish. Open that publish's retained browser claim URL to preserve its existing artifact URL and choose or create the destination organization.

For existing artifacts, the skill uses `get_metadata`, scoped `search`, and
bounded `read` to establish the current source context. One exact replacement
uses `edit`, which publishes a new version at the same URL with optimistic
concurrency. Complete-source export remains available only through the local
CLI for workflows that genuinely need the whole file.

The skill also covers email-domain list, add, DNS verification, transfer
status, and cancellation through MCP or `dsp email-domains`. A current target
Owner completes an eligible transfer in **Settings → Email Domains**; agents
and the CLI never perform the irreversible confirmation.

Turning email-domain management on or off is also done by a current Owner in
**Settings → Email Domains**. MCP and the direct CLI do not change it.

For an existing artifact, the skill prefers MCP `make_copy` or `dsp make-copy` to create
a new artifact from a retained version. Discussions and people invited to the
source are not carried over. The user can choose recipients for the new artifact.

If an organization blocks public artifacts or outside sharing, the skill explains
the returned policy denial and asks before changing the requested audience or
recipients. Only an Owner can change either control in the dashboard; the CLI
and MCP tools do not provide a policy override.

## Sorting compatibility

The skill supports these sorts and checks the installed CLI help and the active MCP schema before use.

| Sorts | Lists |
|---|---|
| Type (`format`), Owner (`owner`) | Space/folder contents, Home and Shared with me |
| Created by (`createdBy`) | Space/folder contents only |

The guidance covers direction, name ties, missing owners/creators and cursor recovery.
It checks installed capabilities before use and asks before updating the CLI.
See the [Spaces reference](display-dev/references/spaces.md#sort-lists) for examples and list-specific limits.

## Codex local development (maintainers)

The Codex plugin bundle lives under `codex/display-dev/` and is built from the canonical skill. After editing `display-dev/`, regenerate the mounts and install from the repo-local marketplace (`.agents/plugins/marketplace.json`):

```sh
bin/sync-mounts.sh
codex plugin marketplace add ./path/to/display-dev-skill
```

Restart Codex, then install **display.dev** from the local marketplace via `/plugins`.

## MCP transport – installed stdio fallback

The Codex plugin bundles the remote MCP server by default. For CI, local files, or power-user setups you can run the stdio MCP server instead, in your Codex `config.toml`:

```toml
[mcp_servers.display-dev]
command = "dsp"
args = ["mcp"]
```

Install the official CLI only with user approval. Skill helpers never download a runtime CLI automatically.

## Documentation

When connected MCP advertises `search_docs`, the skill uses it for Display
setup, permissions, tool usage, and troubleshooting. Results link to public
product docs. The skill uses the public docs as its fallback when lookup is
unavailable. Use `search` for files and folders in Spaces.

Full docs at [display.dev/docs/skill](https://display.dev/docs/skill).

## License

MIT – see [LICENSE](./LICENSE). Bundles [jq 1.7.1](https://github.com/jqlang/jq) (MIT, © 2012 Stephen Dolan); full text in [`display-dev/scripts/jq.LICENSE`](display-dev/scripts/jq.LICENSE).

## Spaces tasks

For organizations that use Spaces, the skill covers destination previews, file and folder creation, bounded reads and exact edits, downloads, sharing, history, Trash, groups, key access, member deactivation and discussions. Legacy organizations retain their numbered-artifact workflows.

Read `display-dev/references/spaces.md` for current access, credential limits and retry rules. The skill never installs or updates the CLI without approval.

The Claude publish guard scans supported text inputs. It skips ZIPs, including `.html.zip`, and does not cover every native create, update, staged upload or sharing action. Check the files before publishing.

## Import Word files

Convert Word (`.docx`) files up to 10 MiB to editable Markdown or HTML in an
organization using Spaces. The skill uses `create_file` for a new document or
`update_file` to replace an existing Markdown document at the same URL. It
checks the current tool schema and retains the source, base revision and key
for retries. See the [Word workflow](display-dev/references/docx-import.md).
