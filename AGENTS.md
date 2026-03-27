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
| M3 BBQ-Welt & Level-Design | `[~]` **IN BEARBEITUNG** |

**Nächste konkrete Aktion:** Level 3 "Die Großküche" implementieren (Tilemap, Plattformen, industrielles/Dampf-Thema, Intro-Cutscene). Siehe `docs/MILESTONES.md`.

> Vor jeder Session: `docs/MILESTONES.md` aufschlagen und den ersten `[ ]`-Task im niedrigsten offenen Meilenstein finden. Das ist der Einstiegspunkt.

---

## Session-Notizen (letzte Session: 2026-03-27)

### Was diese Session erledigt wurde ✅
- **TS-Bugfix:** `LEVEL_WIDTH_TILES` (unused const) aus `GameScene.ts` entfernt
- **Spezial-Attacke verdrahtet:** `X`-Taste + Touch-"SPEZ"-Button → `tryFireSpecial()` (3-Spread, Hero-Cooldown via `HeroComponent.lastSpecialAt`)
- **`WeaponSystem.tryFireImmediate()`** — neues Public-API für cooldown-freies Feuern (Spezials)
- **Keyboard komplett:** `Z`/`Ctrl` als Schieß-Alternativen zu `Shift`; `P` als ESC-Alternative; alle Keys aus `input.ts`-Bindings jetzt tatsächlich verdrahtet
- **Touch:** `PlayerInput` um `special: boolean` erweitert; oranger "SPEZ"-Button über SHOOT-Button
- **Debug-Text:** zeigt jetzt Spezial-Cooldown in Sekunden
- **MILESTONES.md + AGENTS.md** aktualisiert; Level 2 auf `[x]` gesetzt
- **Commit:** `9da9c91 feat(M3): level system, cutscenes, special attack, touch controls`

### Offener Stand in M3
| Task | Status | Notizen |
|------|--------|---------|
| Tileset "Grillgarten" (16x16) | `[~]` | Kenney-Basis geladen, noch nicht komplett BBQ-thematisch |
| Level 1 "Suburban BBQ" | `[~]` | Spielbar, aber noch ausarbeitbar |
| Level 2 "Metzger-Festung" | `[x]` | 250×20 Tiles, generiert, Cutscene-Kette fertig |
| **Level 3 "Die Großküche"** | `[ ]` | **← NÄCHSTER TASK** — industriell, Dampf, Konveyor-Belts |

### Bekannte Schwachstellen / Tech-Debt
- Spezial-Attacke ist für alle Helden identisch (3-Spread) — heroindividuelle Specials erst in M4 sinnvoll
- Spieler-Projektil-Overlap in `setupCollisions()` ist hardcoded auf `projectile_grillmeister` — andere Helden-Pools werden nicht gegen Gegner gecheckt (M4-Problem)
- Level 1 + 2 sind code-generiert, kein echter Tiled-Workflow noch — LEVEL-DESIGN.md beschreibt den geplanten Workflow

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
