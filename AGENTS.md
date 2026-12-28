# Pizza Empire contributor conventions

Read README.md and docs/GAME_DESIGN.md, ARCHITECTURE.md, ROADMAP.md, ASSETS.md and PROGRESS.md in docs before changing the project. Check the previous milestone and work only on the requested phase. Record conflicts and reversible decisions in the handoff.

- Use strict TypeScript, npm and the checked-in lockfile. Pin new dependencies and verify peer compatibility, build and tests. Keep secrets and generated outputs out of source control.
- Keep gameplay authoritative in src/simulation. No Phaser, DOM, React, Zustand or storage imports in the simulation or domain models. Let rendering consume views and send commands. Keep React updates limited to selected HUD data and local interface state.
- Validate typed commands at execution. Check ownership, range, inventory, balance and reservations where applicable before an atomic mutation. Emit notifications after commit. Keep identifiers stable and restaurant-owned records scoped by restaurantId. Use safe integer coins.
- Use fixed ticks for gameplay, explicit randomness seeds for future AI and frame interpolation for visuals. Keep logical coordinates independent of screen projection. Pause must freeze gameplay and its timers.
- Save only versioned plain data. Introduce storage adapters in the scheduled phase. Local play must remain usable without Firebase, paid services or a server account.
- Put tuning data under src/config. Add feature directories when they first own code. Prefer composition and small systems. Avoid duplicating a working subsystem.
- Clean up observers, listeners, Phaser resources and input subscriptions. Test unmount and remount. Keep controls keyboard-accessible.
- Use original or licensed art. Record origin, terms and replacement details. Keep the game silent unless authorized audio is supplied.
- Run typecheck, unit tests, production build and relevant Playwright tests. Inspect rendered changes. Report skips, defects and the next milestone in docs/PROGRESS.md. Do not commit or deploy unless requested.
