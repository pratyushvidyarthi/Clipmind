# ClipMind

A local, AI-powered clipboard manager for macOS built with Tauri + React.

**Features**
- Automatically saves everything you copy
- Global shortcut `Cmd+Shift+V` opens a Quick Paste overlay from any app
- AI summaries and tags powered by Ollama (runs 100% locally, no data leaves your machine)
- App-aware history — see which app each clip came from
- Search across content, AI summaries, and tags
- Pin, delete, filter by app or category
- Collections to organise clips
- Lives in the menu bar, zero Dock clutter

**Requirements**
- macOS 13+
- [Ollama](https://ollama.com) (auto-installed on first launch)

## Install

Download the `.dmg` from [Releases](../../releases), open it, drag ClipMind to Applications.

On first launch macOS may say the app is from an unidentified developer. Go to **System Settings → Privacy & Security** and click **Open Anyway**.

Grant **Accessibility** permission when prompted (required for the global shortcut and auto-paste).

## Build from source

```bash
# Prerequisites: Rust (https://rustup.rs), Node 18+
npm install
npm run build   # outputs to src-tauri/target/release/bundle/
```
