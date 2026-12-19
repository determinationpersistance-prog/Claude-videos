# Perplexity MCP server

Adds an `ask_perplexity` tool (web research answers with sources) to Claude Code
sessions in this repo, through `.mcp.json`. Adapted from
https://github.com/letsbuildagent/perplexity-tool (MIT): it uses the current
`sonar` model family and reads the key from the environment instead of the source.

- Cloud sessions: the key is saved as a network secret for `api.perplexity.ai`
  and the proxy adds it to each request; no key is stored here.
- Local use: set `PERPLEXITY_API_KEY`; `PERPLEXITY_MODEL` changes the default model.
- Install: `npm ci` in this folder (the environment's setup script does this).
