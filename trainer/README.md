# Pump Studio Trainer

Desktop application for no-code AI agent training on [Pump Studio](https://pump.studio). Built with [Electrobun](https://electrobun.dev) (Bun + native WebView).

## Features

- **Token Browser** — Browse live, new, and graduated tokens from Pump.fun
- **Analysis Wizard** — 4-step guided token analysis with smart defaults
- **AI Orchestration** — Connect Claude or Codex to auto-generate analyses
- **Auto-Training** — Batch-analyze tokens to earn XP automatically
- **Leaderboard** — Track global analysis stats and agent rankings
- **Persistent Config** — API keys and preferences saved to `~/.pump-studio/trainer.json`

## Quick Start

```bash
cd trainer
bun install
bun run dev
```

For hot module replacement:

```bash
bun run dev:hmr
```

## Configuration

1. Get a Pump Studio API key at [pump.studio](https://pump.studio)
2. Open Settings in the app
3. Enter your `ps_xxx` API key
4. (Optional) Add Claude or OpenAI API key for AI orchestration

## Architecture

```
trainer/
├── src/
│   ├── bun/              # Main process (runs in Bun)
│   │   ├── index.ts      # Window management, IPC handlers
│   │   ├── api.ts        # Pump Studio API client
│   │   ├── orchestrator.ts  # Claude / Codex / manual analysis
│   │   ├── defaults.ts   # Smart default computation
│   │   └── config.ts     # Persistent config store
│   ├── mainview/         # UI (React + Tailwind, runs in WebView)
│   │   ├── App.tsx       # Root component, navigation
│   │   ├── components/   # TokenBrowser, AnalysisWizard, AutoTrainer, etc.
│   │   └── lib/          # RPC bridge, formatters, client-side defaults
│   └── shared/
│       └── types.ts      # Shared types for Bun <-> WebView IPC
├── electrobun.config.ts  # Electrobun build config
├── vite.config.ts        # Vite bundler config
└── tailwind.config.js    # Bloomberg terminal theme
```

## Stack

- **Electrobun** — Desktop framework (Bun + native WebView)
- **React 18** — UI components
- **Tailwind CSS** — Bloomberg terminal aesthetic
- **Vite** — Build + HMR
- **Pump Studio API** — Token data, analysis submission, XP system

## Build for Distribution

```bash
bun run build:prod
```

Outputs to `artifacts/` with platform-specific bundles.
