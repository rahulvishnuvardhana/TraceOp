# TraceOp MCP server

Drive your TraceOp job search from any MCP client (Claude Code, Claude Desktop). Stateless tools — no database needed.

## Tools
- `search_jobs({ companies?, query?, freshnessDays? })` — open roles from public company ATS boards (Greenhouse/Lever/Ashby). No scraping.
- `assess_fit({ jobDescription, profile? })` — honest, grounded fit assessment (never invents experience).
- `draft_pitch({ jobDescription, profile? })` — concise hiring-manager outreach.
- `tailor_resume({ jobDescription, profile? })` — tailoring advice with per-bullet provenance + gap questions.

## Config
Set `GOOGLE_GENERATIVE_AI_API_KEY` in the env (free key at [Google AI Studio](https://aistudio.google.com/apikey)), or drop a `traceop.config.json` in the working directory:

```json
{
  "googleApiKey": "AIza...",
  "profile": { "program": "MS CS", "skills": "Python, PyTorch, SQL", "resumeHighlights": "…", "githubUrl": "github.com/you" },
  "companies": [
    { "source": "greenhouse", "slug": "stripe", "label": "Stripe" },
    { "source": "ashby", "slug": "ramp", "label": "Ramp" }
  ]
}
```

## Register with Claude
Add to your MCP config (`.mcp.json` for Claude Code, or Claude Desktop's config):

```json
{
  "mcpServers": {
    "traceop": {
      "command": "node",
      "args": ["C:/Users/irumb/OneDrive/Documents/ta-tracker/mcp/traceop-mcp.mjs"],
      "env": { "GOOGLE_GENERATIVE_AI_API_KEY": "AIza..." }
    }
  }
}
```

Then ask Claude: *"Search jobs for ML intern roles, assess my fit for the top one, and draft a pitch."*

Run locally: `npm run mcp`.
