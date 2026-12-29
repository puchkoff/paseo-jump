<p align="center"><img src="assets/icon.png" width="96" alt="Prompt jump logo"></p>

# Prompt jump — a Paseo plugin

Two small arrow buttons above the Paseo composer for moving through a long chat:

- **Up arrow** scrolls to the previous prompt of yours.
- **Down arrow** scrolls to the next prompt, or to the end of the chat when there is none.

Handy after a long answer: one click on the up arrow takes you back to the prompt that started it.

It works in the web, desktop, iOS and Android apps. Older prompts that the chat has not loaded yet appear after pressing the up arrow once more. Nothing leaves the app.

Paseo has no plugin API for scrolling the chat, so the plugin relies on app internals: test IDs in the page on web and desktop (`client/web.ts`), the chat's list component on phones (`client/native.ts`). A Paseo update can break either; on phones the buttons then show an error toast.

## Install

Requires Paseo 0.22.4 or later.

```bash
paseo plugin install https://github.com/puchkoff/paseo-jump
```

Or from a local clone: `paseo plugin install ./paseo-jump`. Check with `paseo plugin ls`.

## Develop

```bash
npm install
npm run typecheck
```

The in-app description shown by Paseo lives in [OVERVIEW.md](OVERVIEW.md).
