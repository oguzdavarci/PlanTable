<p align="center">
  <img src="build/icon-source/icon-1024.png" width="96" alt="PlanTable icon">
</p>

<h1 align="center">PlanTable</h1>

<p align="center">
  <b>Project roadmaps in your repos, in one window.</b><br>
  Phases and numbered steps kept as plain markdown, a small desktop app to follow them,<br>
  and a CLI + MCP server so your AI coding agent keeps them up to date.<br><br>
  <b>English</b> · <a href="README.tr.md">Türkçe</a>
</p>

![All projects on the dashboard](docs/images/dashboard.png)

Most projects start with a roadmap: Phase 0 · Preparation, Phase 1 · Core, steps 1.1, 1.2, 1.3… PlanTable keeps that
roadmap where it already lives, as a markdown file in the project's own repo, and shows every project in one place:
where each one is, what is next, and **what is waiting for you**.

It is not Asana or ClickUp. No accounts, no cloud, no teams. One person, a few repos, and an AI agent doing much of
the work. Free, offline, MIT licensed.

## What it does

- **Dashboard:** every project with its progress, a phase strip, the current phase and the next step.
- **Waiting for you:** steps your agent stopped at because it needs your decision, test or approval, across all projects.
  Type your answer there; it goes into the plan as a note and the agent reads it next session.
- **Project view:** phases (done ones folded), steps, notes and subtasks, the phase goal and "done when".
- **Editing:** change a status from the menu or with keys 1–5, add steps inline (N), edit (Enter), add notes,
  add phases, move a step to another phase, delete with confirmation. ⌘Z undoes.
- **Live:** when your agent writes the file, the window updates. If the file changed while you were editing,
  your change is not written over it.
- **Ideas:** projects you may start one day, with a title and a description, under the project list.
  "Start project" turns one into a roadmap in the folder you pick. Kept in `ideas.md` next to the project list.
- **For AI agents:** an MCP server and a CLI that read and edit plans without breaking the format.
- **Paper and phosphor themes**, English and Turkish.

![Status menu](docs/images/menu.png)

## The plan file

A plan is an ordinary markdown file, e.g. `docs/ROADMAP.md`. It reads fine on GitHub and in any editor.

```markdown
---
project: Weather App
status: active
---

## Phase 1 · Today

**Goal:** Current weather for the chosen city.

- [x] 1.1 Location permission and city search (18.11.2026)
- [/] 1.2 Hourly chart
  - Temperature line done, rain bars left
- [?] 1.3 Units setting
  - Decision: follow the locale, or ask on first launch?
- [ ] 1.4 Offline cache
- [-] 1.5 Widgets (20.11.2026)

**Done when:** Today's weather shows without network after the first load.
```

| Marker | Status |
|---|---|
| `[ ]` | To do |
| `[/]` | In progress |
| `[x]` | Done (date at the end) |
| `[?]` | Waiting for you: decision, test or approval; the question goes in a note |
| `[-]` | Dropped |

`Phase` and Turkish `Faz` both work. Progress, the next step and the current phase are computed, never written.
Full format: [`docs/PLAN-FORMAT.md`](docs/PLAN-FORMAT.md) (Turkish). Examples: [`examples/`](examples).

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/oguzdavarci/PlanTable.git
cd PlanTable
npm install
npm start
```

Click **Choose project folder** and pick a repo that has a `docs/*ROADMAP*.md` file, or let PlanTable create one
from the template. **Open the example** shows a sample plan.

To build the macOS app (Apple Silicon): `npm run package` → `dist/PlanTable-darwin-arm64/PlanTable.app`.

![Project view in the phosphor theme](docs/images/project.png)

## With AI coding agents

Any agent can edit the markdown directly. PlanTable also gives them tools that keep the format intact.

**Claude Code** (once, for all projects; run inside the PlanTable folder):

```bash
claude mcp add plantable --scope user -- node "$PWD/bin/plantable.js" mcp
```

Tools: `next_step`, `set_step_status`, `add_step`, `add_note`, `edit_step`, `move_step`, `add_phase`, `list_waiting`,
`get_plan`, `list_projects`, `validate_plan`, `list_ideas`, `add_idea`, `edit_idea`. Inside a repo there is no need to name the project.
The server tells the agent how to work: mark a step `doing` when starting, `done` when finished, `waiting` with a
question when it needs you. A step cannot go to `waiting` without the question.

**CLI** (`npm link` puts `plantable` on your PATH; or run `node bin/plantable.js`):

```bash
plantable next                    # next step of this repo's plan
plantable start 2.3               # mark in progress
plantable done 2.3                # mark done, adds today's date
plantable wait 2.4 "Which payment provider?"
plantable add 2 "Offline mode"    # new step at the end of phase 2
plantable list                    # all projects
plantable init --rules            # new docs/ROADMAP.md and the AI rules in CLAUDE.md
plantable idea add "Recipe scaler" --description "..."   # an idea for later
plantable idea start 1 ~/code/recipe-scaler             # turn idea 1 into a project
```

Every command takes `--json`. `plantable help` lists them all. The CLI, the MCP server and the app share one project list.

**Rules for your agent:** `plantable rules` prints a short block for `CLAUDE.md` / `AGENTS.md`;
`plantable init --rules` adds it for you.

![Steps waiting for you](docs/images/waiting.png)

## Files

```
core/       plan parser, stats, line-level edits, validation, safe writes, project list (plain Node)
cli/        CLI and MCP server
src/        Electron app (main process, plain HTML/CSS/JS UI, no build step)
design/     UI design as a DesignTable project
examples/   sample plans
docs/       requirements, roadmap (in PlanTable format), decisions, plan format
test/       node:test tests: npm test
```

## Built with

[Electron](https://www.electronjs.org). Nothing else at runtime. The UI design lives in [`design/`](design) as a
[DesignTable](https://github.com/oguzdavarci/DesignTable) project.

## License

[MIT](LICENSE)
