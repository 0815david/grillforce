# GrillForce

BBQ Side-Scroller (BroForce-Stil) für Android und Web.

## Wo sind wir gerade — IMMER ZUERST LESEN

**Stand: 2026-03-28**

| Phase | Status |
|-------|--------|
| Planungsdokumentation | `[x]` Abgeschlossen |
| M0 Projekt-Scaffold | `[x]` Abgeschlossen |
| M1 Fundament & Prototyp | `[x]` Abgeschlossen |
| M2 Core Loop & erster Held | `[x]` Abgeschlossen |
| M3 BBQ-Welt & Level-Design | `[x]` Abgeschlossen |
| M4 Helden-Roster & Freischalt-System | `[x]` Abgeschlossen |
| M5 Gegner-Zoo & Bosse | `[x]` Abgeschlossen |
| M6 Mobile-UX & Touch | `[x]` Abgeschlossen |
| M7 Audio & Game Juice | `[x]` Abgeschlossen |
| M8 Achievements & BBQ-Rating | `[ ]` Offen |

**Nächste konkrete Aktion:** M8 starten — Achievement-UI Toast-Notification in UIScene, BBQ-Rating nach Level (Rare/Medium/Well Done), 15+ Achievements implementieren. Siehe `docs/MILESTONES.md`.

> Vor jeder Session: `docs/MILESTONES.md` aufschlagen und den ersten `[ ]`-Task im niedrigsten offenen Meilenstein finden. Das ist der Einstiegspunkt.

---

## Session-Notizen (letzte Session: 2026-03-28)

### Was diese Session erledigt wurde ✅
- **M6 + M7 vollständig abgeschlossen**
- `src/scenes/PreloadScene.ts` — 10 Kenney SFX OGGs geladen (sfx_jump, sfx_jump_high, sfx_bump, sfx_throw, sfx_hurt, sfx_disappear, sfx_gem, sfx_select, sfx_coin, sfx_magic)
- `src/scenes/GameScene.ts` — `AudioManager.init()` + `HapticHelper.init()` nach SaveState-Load; `AudioManager.stopMusic()` im Shutdown
- `src/scenes/GameScene.ts` — `playSfx()` bei: Schuss (sfx_throw), Sprung (sfx_jump, wasOnGround-Tracking), Spieler-Treffer (sfx_hurt), Gegner-Tod (sfx_disappear), Explosion/Kamikaze (sfx_disappear), Checkpoint (sfx_gem)
- `src/scenes/GameScene.ts` — `HapticHelper.medium()` bei Spieler-Treffer, `HapticHelper.heavy()` bei Explosion/Held-Tod
- `src/scenes/GameScene.ts` — Screen-Shake bei Spieler-Treffer (100ms/0.005) hinzugefügt
- `src/scenes/GameScene.ts` — `spawnDeathParticles()`: 10 orangerote Funken-Burst via Phaser Particles bei Gegner-Tod
- `src/scenes/GameScene.ts` — Hit-Stop-Frames: 33ms `physics.world.pause()` → `resume()` bei Gegner-Tod
- `src/scenes/GameScene.ts` — Level-Musik + Boss-Musik via AudioManager; Boss-Musik startet beim ersten Boss-Treffer
- `src/utils/HapticHelper.ts` — Biome Logic-Fix: `!a || !b` → `!(a && b)`
- `src/input/TouchControls.ts` — unnötiges `@ts-expect-error` entfernt (war bereits via `as unknown as` gecasted)
- Alle Checks grün: `pnpm tsc --noEmit` ✓ | `pnpm biome check src/` ✓ | 90/90 Tests ✓

### Offener Stand / Tech-Debt
Keiner — M6 + M7 vollständig abgeschlossen.

---

## Status-Tracking-Protokoll (Pflicht)

**Am Ende jeder Session — oder wenn ein Task / Meilenstein abgeschlossen wird:**

1. In `docs/MILESTONES.md` den erledigten Task auf `[x]` setzen
2. Den aktiven Task auf `[~]` setzen (maximal einer gleichzeitig)
3. Den Meilenstein-Header auf `[~] In Bearbeitung` aktualisieren sobald der erste Task startet
4. Den Meilenstein-Header auf `[x] Abgeschlossen` setzen wenn alle Tasks `[x]` sind
5. In diesem AGENTS.md die "Wo sind wir gerade"-Tabelle aktualisieren

**Warum:** Ohne dieses Protokoll weiß eine neue Session nicht wo es weitergeht. Das Protokoll ist kein Nice-to-have — es ist die einzige Brücke zwischen Sessions.

---

## Non-Discoverable Essentials

- Capacitor wird für den Android-Export genutzt — kein nativer Android-Code anfassen, alles läuft über die Web-Layer
- Sprite-Tile-Größe ist **16x16px** — nie mischen, früh festgelegt (Entscheidung M0)
- Szenen laufen **parallel** in Phaser: `GameScene`, `UIScene`, `MenuScene` — nie ineinander schreiben
- Save-State: `localStorage` im Web, `@capacitor/preferences` auf Android — gleiche Abstraktion, zwei Backends
- Paketmanager: **pnpm** — kein npm, kein yarn
- Linter/Formatter: **Biome** — kein ESLint, kein Prettier (Entscheidung M0)
- TypeScript: **strict mode + alle harten Regeln** — `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, etc.
- Imports immer sortiert (Biome `organizeImports: enabled`) — lokale Imports vor externen
- Tests: **Vitest** — Unit Tests für Logik-Schichten (SaveManager, AchievementManager, ECS); keine E2E-Tests (Canvas = Black Box)
- Test-Konvention: `*.test.ts` neben der Source-Datei — kein separates `tests/`-Verzeichnis

## Skills

| Skill | Wann aufrufen |
|-------|---------------|
| `agent-md` | Wenn neue Regeln in AGENTS.md aufgenommen oder refactored werden sollen |
| `readme` | Wenn eine README oder Projektdokumentation erstellt/aktualisiert werden soll |
| `sprint-report` | Wenn ein Fortschrittsbericht / Sprint-Review gewünscht wird |

## Sub-agents

| Typ | Delegieren wenn |
|-----|-----------------|
| `explore` | Codebase-Erkundung, Datei-Suche, Muster finden |
| `general` | Komplexe Mehrschritt-Aufgaben, parallele Recherche |

## Domain-Dokumente

| Dokument | Inhalt |
|----------|--------|
| [MILESTONES.md](docs/MILESTONES.md) | Projektplan, Task-Tracking, Entscheidungslog — **primäre Fortschrittsquelle** |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Verzeichnisstruktur, Szenen-Design, ECS, EventBus, CI/CD |
| [TECH-STACK.md](docs/TECH-STACK.md) | Alle Technologien mit Begründung, verworfene Alternativen |
| [GAME-DESIGN.md](docs/GAME-DESIGN.md) | GDD: Helden, Gegner, Bosse, Mechaniken, Art Direction, Audio-Übersicht |
| [SAVE-STATE.md](docs/SAVE-STATE.md) | Vollständiges TypeScript-Schema, SaveManager-API, Migration |
| [AUDIO-GUIDE.md](docs/AUDIO-GUIDE.md) | 35 SFX, 7 Musik-Tracks, Quellen, Lizenzen, Phaser-Integration |
| [STORY.md](docs/STORY.md) | Narrative, Cutscenes, Boss-Dialoge, Held-Death-Sprüche |
| [EASTER-EGGS.md](docs/EASTER-EGGS.md) | Versteckte Secrets, Retcon-Map, geheime Achievements |
| [LEVEL-DESIGN.md](docs/LEVEL-DESIGN.md) | Tiled Map Editor Setup, Tileset-Quellen (CC0), Layer-Konventionen, Export-Workflow |
