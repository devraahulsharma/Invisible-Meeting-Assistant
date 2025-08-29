# Invisible Meeting Assistant


A tiny Electron desktop app to privately chat with an AI during calls. The chat panel is *capture-protected*, so it stays invisible on Zoom/Meet/Teams screen shares and recordings.


## Features
- Global hotkey (default **Ctrl/⌘+Space**) toggles the discreet chat panel
- **Capture protection** (blacked-out in screen sharing/recording)
- System tray controls (Meeting Mode toggle, Copy Last Reply)
- Fast, concise answers suitable for live responses
- One-click **Copy Reply** to paste into chat or speak aloud


## Quick Start
1. Install Node.js 18+
2. Create project folder and paste all files from this gist.
3. `npm i`
4. Copy `.env.example` to `.env` and set your `OPENAI_API_KEY`. Optionally set `OPENAI_BASE_URL` and `OPENAI_MODEL`.
5. `npm start`
6. Use **Ctrl/⌘+Space** to open/close the protected panel.


## Meeting Stealth Tips
- **Prefer window/tab sharing**, not entire desktop. Even though the panel is capture-protected, staying minimal reduces distraction.
- Keep mic discipline. If you use voice input or TTS, route via a **virtual audio device** (VB-Audio/BlackHole) so the meeting doesn’t pick it up.
- Respect company policies and local laws. Don’t record or auto-join meetings without consent.


## Customization
- Change hotkey, size, or always-on-top in `main.js` defaults (electron-store persists settings).
- Modify the system prompt in `renderer.html` (concise real-time assistant persona).
- Replace `OPENAI_*` with any **OpenAI-compatible** endpoint.


## FAQ
**Q: Will this show up when I share my screen?**
The window has `setContentProtection(true)`, which tells the OS to block capture of this window, so screen share/recordings will black it out.


**Q: Can I add voice input?**
Yes. You can add a push-to-talk hotkey and connect to a speech-to-text service (e.g., local Whisper.cpp or a cloud STT). Route mic to a virtual device so the meeting app doesn’t hear it.


**Q: Is this allowed?**
Use responsibly and check your organization’s policies. This app is for private note-taking and assistance, not for covert recording.