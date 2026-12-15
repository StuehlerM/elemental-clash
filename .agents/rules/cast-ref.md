---
trigger: always_on
description: Resolve informal character or world aliases using the encoded cast reference file while keeping original game naming in all repository artifacts.
---

# Encoded Cast & Inspiration Reference

This project uses original character, faction, and arena names across all source code, docs, UI text, and commits.

## Resolving Informal Aliases
- Whenever the user refers to a character, faction, arena, or canon ability using an outside/source-series name instead of the in-game name (e.g., asking to tweak or fix a character by their inspiration name), decode `.agents/cast-ref.b64` (standard UTF-8 Base64) to map it to the exact ElementBend fighter name and code ID.
- Quick decode commands (do not write decoded output back to tracked files):
  - **PowerShell:** `[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String((Get-Content -Raw .agents/cast-ref.b64)))`
  - **Node.js:** `node -e "console.log(Buffer.from(require('fs').readFileSync('.agents/cast-ref.b64','utf8'),'base64').toString('utf8'))"`
  - **Bash/macOS/Linux:** `base64 -d .agents/cast-ref.b64`

## Updating the Reference
- If new fighters, secret characters, or arenas are added, update `.agents/cast-ref.b64` by re-encoding the updated UTF-8 Markdown into standard Base64 (wrapped at 76 columns).

## Strict Naming Hygiene
- **Never** write decoded inspiration names, show titles, or external faction names into game code, comments, `GAME_DESIGN_DOCUMENT.md`, `README.md`, UI copy, or git commit messages. Always use the original in-game names (`Maren`, `Kenji`, `Petra`, `Zephyr`, `Satsuki`, `Torin`, `Vesper`, `Juno`, `Nova`, etc.).
