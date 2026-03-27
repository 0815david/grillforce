# GrillForce

BBQ Side-Scroller (BroForce-Stil) für Android und Web.

## Wo sind wir gerade — IMMER ZUERST LESEN

**Stand: 2026-03-27**

| Phase | Status |
|-------|--------|
| Planungsdokumentation | `[x]` Abgeschlossen |
| M0 Projekt-Scaffold | `[x]` Abgeschlossen |
| M1 Fundament & Prototyp | `[x]` Abgeschlossen |
| M2 Core Loop & erster Held | `[x]` Abgeschlossen |
| M3 BBQ-Welt & Level-Design | `[x]` Abgeschlossen |
| M4 Helden-Roster & Freischalt-System | `[ ]` Offen |

**Nächste konkrete Aktion:** M4 starten — Held "Smokey Joe" (Räucherpistole + Nebel-Bombe) implementieren. Siehe `docs/MILESTONES.md`.

> Vor jeder Session: `docs/MILESTONES.md` aufschlagen und den ersten `[ ]`-Task im niedrigsten offenen Meilenstein finden. Das ist der Einstiegspunkt.

---

## Session-Notizen (letzte Session: 2026-03-27)

### Was diese Session erledigt wurde ✅
- **TS-Bugfix:** fehlender `EnemyHealthBar`-Import in `GameScene.ts` ergänzt
- **Gegner-Healthbars:** `src/ui/EnemyHealthBar.ts` — HP-Balken über jedem Gegner, grün/rot je nach HP-Stand
- **Cutscene-Controls:** Enter → `skipAll()`, Space/Klick → `advance()`
- **Physics-Debug:** `game.config.ts` → `debug: false`
- **Level 3 "Die Großküche":** 300×20 Tiles, 48 Plattformen, Beton-Checkerboard-Boden, Konveyor-Deko; `level3.json` generiert
- **Level 3 verdrahtet:** `LEVEL_CONFIGS` + `PreloadScene` um `level3` erweitert
- **Cutscene-Kette komplett:** Level1→Level2→Level3→Menü; Outro-Routing in UIScene generalisiert (Map statt if/else)
- **`CUTSCENE_LEVEL3_INTRO/OUTRO`** aus STORY.md — BBQ-Baronin, Mega-Smoker 3000, Epilog
- **M3 abgeschlossen** — alle Tasks auf `[x]`
- **Commits:** `f7ae9f6`, `396ebd6`

### Offener Stand / Tech-Debt für M4
| Thema | Notiz |
|-------|-------|
| Spezial-Attacke identisch für alle Helden | heroindividuelle Specials erst in M4 |
| Projektil-Overlap hardcoded auf `projectile_grillmeister` | andere Helden-Pools vs Gegner erst in M4 |
| Level 1–3 code-generiert, kein Tiled-Workflow | LEVEL-DESIGN.md beschreibt geplanten Workflow |
| UIScene Outro-Map | bei neuem Level einfach Eintrag in `outroMap` ergänzen |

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
