<p align="center"><img src="assets/icon.png" width="96" alt="Prompt jump logo"></p>

# Prompt jump — a Paseo plugin

Two small arrow buttons above the Paseo composer for moving through a long chat:

- **Up arrow** scrolls to the previous prompt of yours.
- **Down arrow** scrolls to the next prompt, or to the end of the chat when there is none.

Handy after a long answer: one click on the up arrow takes you back to the prompt that started it.

It works in the web and desktop apps only, because the plugin finds the prompts in the page. The chat list is virtualized, so older prompts that are not rendered yet appear after pressing the up arrow once more. Nothing leaves the page.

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
