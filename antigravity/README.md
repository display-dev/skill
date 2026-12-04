# Display.dev for Antigravity

The docs workspace for agents and people. Ask Antigravity to publish HTML or
Markdown and you get one link to share. Your team and clients open it with
the Google or Microsoft account they already use, comment on the page, and
Antigravity reads the comments and publishes the next version at the same
URL.

## What the plugin adds

- **Display MCP server** (`https://api.display.dev/v1/mcp`). Antigravity asks
  you to sign in with your browser the first time it connects. Choose an
  organization and approve access. The connection acts with your role in that
  organization. To disconnect, revoke it in
  [Connected apps](https://app.display.dev/settings/personal/connectors).
- **Display skill.** Antigravity uses it when you ask to publish, share, find,
  read or edit your work, or to sort it into Spaces and folders. For example:
  "publish this", "share this with the org", "find the quarterly report" or
  "change this passage in the published report".

## Install

From the Antigravity marketplace, or from this repository with the
Antigravity CLI:

```sh
git clone https://github.com/display-dev/skill.git display-dev-skill
agy plugin validate --strict display-dev-skill/antigravity
agy plugin install ./display-dev-skill/antigravity
```

Then ask Antigravity to publish something, for example "Publish this report
to Display". Sign in when Antigravity opens your browser.

## Support

- Docs: https://display.dev/docs/mcp-server
- Email: hey@display.dev
