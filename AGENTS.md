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
| M4 Helden-Roster & Freischalt-System | `[~]` In Bearbeitung |

**Nächste konkrete Aktion:** M4 fortsetzen — "Die Vegane Bedrohung" (Gemüsespeer + Tofu-Schild) implementieren. Danach BBQ-Baronin. Siehe `docs/MILESTONES.md`.

> Vor jeder Session: `docs/MILESTONES.md` aufschlagen und den ersten `[ ]`-Task im niedrigsten offenen Meilenstein finden. Das ist der Einstiegspunkt.

---

## Session-Notizen (letzte Session: 2026-03-27)

### Was diese Session erledigt wurde ✅
- **M4 gestartet: Smokey Joe vollständig implementiert**
- `src/entities/heroes/index.ts` — Texture-Keys aller Helden auf hero-spezifische Suffixe umgestellt (`player_idle_smokey_joe` etc.), alle 4 Helden betroffen
- `src/entities/Player.ts` — komplett refactored: hero-spezifische Animationen (`registerAnimationsForHero()`), `switchHero()` für Laufzeit-Wechsel, `heroDef` im Konstruktor
- `src/scenes/GameScene.ts`:
  - `new Player(...)` — erhält jetzt `getHeroDefinition(HERO_IDS.GRILLMEISTER)` als 4. Argument
  - `RespawnSystem` — `HERO_IDS.SMOKEY_JOE` ins initiale Roster aufgenommen
  - `onHeroSpawned()` — ruft `this.player.switchHero(this, getHeroDefinition(heroId))` auf + emittiert `UI_EVENTS.HERO_CHANGED`
  - Projektil-Overlap — weg vom hardcoded `"projectile_grillmeister"`, jetzt Loop über alle 4 Spieler-Pools
  - `tryFireSpecial()` — Smokey Joe bekommt 5-Projektil-Fächer (±0.6, ±0.3, 0), andere Helden bleiben bei 3-er-Fächer
- Alle Checks grün: `pnpm tsc --noEmit` ✓ | `pnpm biome check src/` ✓ | 90/90 Tests ✓

### Offener Stand / Tech-Debt für M4
| Thema | Notiz |
|-------|-------|
| Vegane Bedrohung | Nächster Task — Tofu-Schild Spezial-Logik fehlt noch |
| BBQ-Baronin | Rotisserie-Spin nach Veganer Bedrohung |
| Freischalt-System | Hero-Unlock via SaveState + Freischalt-Screen (nach allen Helden) |
| Helden-Statistiken | Kills/Deaths/Spielzeit je Held im SaveState |
| Vegane-Bedrohung Tofu-Schild | Special spawnt noch 3 Projektile statt echten Shield-Effekt |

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
