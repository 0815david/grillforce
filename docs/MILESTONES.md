# GrillForce — Meilensteinplan & Projektfortschritt

Side-Scroller im BroForce-Stil mit BBQ/Grill-Thema. Läuft auf Android (via Capacitor) und im Web.

**Tech-Stack:** Phaser 3 + TypeScript + Vite + Capacitor  
**Team:** Solo-Entwickler  
**Art-Style:** Pixel Art 16x16  
**Monetarisierung:** itch.io "Pay what you want" + Google Play (kostenlos oder 1-3€)

---

## Einstiegspunkt für neue Sessions

> **Hier starten.** Den ersten `[ ]`-Task im niedrigsten offenen Meilenstein suchen — das ist die nächste Aktion.

| Meilenstein | Status | Nächster Task |
|-------------|--------|---------------|
| Planungsphase (alle Docs) | `[x]` Abgeschlossen | — |
| **M0 Projekt-Scaffold** | `[x]` Abgeschlossen | — |
| **M1 Fundament & Prototyp** | `[x]` Abgeschlossen | — |
| **M2 Core Loop & erster Held** | `[x]` Abgeschlossen | — |
| M3 BBQ-Welt & Level-Design | `[x]` Abgeschlossen | — |
| M4 Helden-Roster | `[x]` Abgeschlossen | — |
| M5 Gegner-Zoo & Bosse | `[x]` Abgeschlossen | — |
| M6 Mobile-UX & Touch | `[x]` Abgeschlossen | — |
| M7 Audio & Game Juice | `[x]` Abgeschlossen | — |
| M8 Achievements & BBQ-Rating | `[ ]` Offen | **← HIER** |

**Abgeschlossene Docs:**
- `[x]` MILESTONES.md — Projektplan, 11 Meilensteine (M0–M10)
- `[x]` ARCHITECTURE.md — Verzeichnisstruktur, Szenen, ECS, EventBus
- `[x]` TECH-STACK.md — Technologien, pnpm, kein Monorepo
- `[x]` GAME-DESIGN.md — GDD: Helden, Gegner, Bosse, Mechaniken, Art Direction
- `[x]` SAVE-STATE.md — TypeScript-Schema, SaveManager-API, Migration
- `[x]` AUDIO-GUIDE.md — 35 SFX, 7 Tracks, Quellen, Lizenzen
- `[x]` STORY.md — Narrative, Cutscenes, Boss-Dialoge, Death-Sprüche
- `[x]` EASTER-EGGS.md — Secrets, Retcon-Map, geheime Achievements

---

## Status-Tracking-Protokoll

Am Ende jeder Session oder wenn ein Task / Meilenstein abgeschlossen wird:

1. Erledigten Task in dieser Datei auf `[x]` setzen
2. Aktiven Task auf `[~]` setzen (max. einer gleichzeitig)
3. Meilenstein-Header auf `[~] In Bearbeitung` setzen sobald erster Task startet
4. Meilenstein-Header auf `[x] Abgeschlossen` setzen wenn alle Tasks `[x]` sind
5. "Einstiegspunkt"-Tabelle oben aktualisieren
6. `AGENTS.md` → "Wo sind wir gerade"-Tabelle aktualisieren

---

## Legende

| Symbol | Bedeutung |
|--------|-----------|
| `[ ]` | Offen |
| `[~]` | In Bearbeitung |
| `[x]` | Abgeschlossen |
| `[!]` | Blockiert / Problem |

## Aufwands-Sizing (T-Shirt)

| Größe | Aufwand |
|-------|---------|
| XS | < 1h |
| S | 1–3h |
| M | 3–8h (halber Tag) |
| L | 1–2 Tage |
| XL | 3–5 Tage |

> **Kapazität:** ~20h/Woche als Nebenprojekt. Alle Zeitangaben basieren darauf.

---

## Meilenstein 0 — Projekt-Scaffold
**Zieldauer:** ~1 Woche | **Status:** `[x] Abgeschlossen`

> Alles was man braucht bevor das erste `console.log("Hello Grill")` erscheint.

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| `package.json` mit allen Dependencies anlegen | S | `[x]` | Phaser 3, TS, Vite, Capacitor |
| `vite.config.ts` konfigurieren | S | `[x]` | Dev-Server, Build-Output `/dist` |
| `tsconfig.json` (strict mode) | S | `[x]` | Strict ist Pflicht |
| Biome (Lint + Format) statt ESLint/Prettier | S | `[x]` | Entscheidung: Biome wegen Performance & Einfachheit |
| `src/`-Grundstruktur anlegen | S | `[x]` | Siehe `ARCHITECTURE.md` |
| Phaser 3 Hello-World im Browser | S | `[x]` | Schwarzer Canvas, weißes Quadrat = Sieg ✓ |
| Git-Repo initialisieren & erster Commit | XS | `[x]` | |
| GitHub Actions: Lint + Vite-Build bei PR | M | `[x]` | `ci.yml` + `android.yml` |

**Abgeschlossen wenn:** `pnpm dev` öffnet einen Browser mit Phaser-Canvas. CI ist grün. ✓

---

## Meilenstein 1 — Fundament & Prototyp
**Zieldauer:** ~3 Wochen | **Status:** `[x] Abgeschlossen`

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| Szenen-Setup: `GameScene`, `UIScene`, `MenuScene` | M | `[x]` | Parallel laufen, nie ineinander schreiben |
| Spieler-Sprite laden & animieren (Placeholder) | M | `[x]` | 16x16, Idle + Run + Jump + Duck via PlaceholderAssets |
| Spieler-Movement: Laufen, Springen, Ducken | M | `[x]` | Keyboard-Input, Arcade-Physics, Jump-Buffer implementiert |
| Einfache Testmap mit Tiled (Tilemap) | M | `[x]` | Code-generierte Tilemap (80x20), Platforms, Collision — Tiled in M3 |
| Kamera folgt Spieler (Bounds) | S | `[x]` | setBounds + startFollow mit Lerp 0.1 |
| Save-State-Abstraktion implementieren | M | `[x]` | `localStorage` + `@capacitor/preferences` hinter einer API |
| Achievement-System Grundgerüst | M | `[x]` | Datenstruktur + unlock() im SaveState |
| Capacitor-Integration für Android | L | `[x]` | `npx cap add android`, Gradle BUILD SUCCESSFUL via mise (Java Temurin 21 + ANDROID_HOME) |
| CI/CD: Web-Build Artifact + Android APK-Build | L | `[x]` | GitHub Actions ci.yml + android.yml |

**Abgeschlossen wenn:** Spieler bewegt sich durch Testlevel im Browser und auf Android-Emulator. SaveState schreibt und liest korrekt.

---

## Meilenstein 2 — Core Game Loop & erster GrillHeld
**Zieldauer:** ~5 Wochen | **Status:** `[x] Abgeschlossen`

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| ECS-Basis (Entity-Component-System) | L | `[x]` | EntityManager + Component-Typen — selbst gebaut, kein externes Framework |
| Charakter-System (Component-basiert, austauschbar) | L | `[x]` | `HeroComponent`, `WeaponComponent`, `MovementComponent`, `HERO_DEFINITIONS` Map |
| Held "Der Grillmeister" (Zange + Feuerball) | M | `[x]` | In HERO_DEFINITIONS, ProjectilePool + WeaponSystem aktiv |
| Schuss-/Angriffssystem (Projektile, Hitboxen) | L | `[x]` | Object-Pooling via ProjectilePool, WeaponSystem |
| Gegner-Basis-KI (Patrouille → Aggro → Angriff) | L | `[x]` | AISystem State-Machine: patrol → chase → attack → dead |
| Health-System (Spieler & Gegner) | M | `[x]` | HealthSystem mit Invincibility-Frames, DAMAGED/DIED/HEALED Events |
| Physik: Platforms, Gravitation, One-Way-Platforms | M | `[x]` | Phaser Arcade Physics, Code-generierte Tilemap |
| Respawn-System & Heldenwechsel bei Tod | M | `[x]` | RespawnSystem mit BroForce-Mechanik, zufälliger nächster Held |
| 2 Gegnertypen spielbar | M | `[x]` | Würstchen-Zombie + Steak-Golem (Placeholder-Art) |

**Abgeschlossen wenn:** Spielbarer Loop — Held rennt, schießt, stirbt, neuer Held spawnt. 2 Gegnertypen töten und sterben.

---

## Meilenstein 3 — BBQ-Welt & Level-Design
**Zieldauer:** ~6 Wochen | **Status:** `[x] Abgeschlossen`

> Art ist der größte Solo-Bottleneck. Lieber 3 polierte Level als 6 halbgare.

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| Art Direction & Farbpalette festlegen | M | `[x]` | Palette in GAME-DESIGN.md — Warm & grillig, Vorstadt-Garten, max. 32 Farben |
| Tileset "Grillgarten" erstellen (16x16) | XL | `[~]` | Kenney New Platformer Pack (CC0) als Basis geladen; level1.json mit ground + platforms + decoration-Layer (18 Plattformen, 12 Deko-Props); Tiled-kompatibel |
| Parallax-Scrolling Hintergrund (2–3 Layer) | M | `[x]` | Himmel + Wolken + Zaun/Büsche via TileSprite, ParallaxBackground-Klasse |
| Level 1: "Suburban BBQ" | XL | `[~]` | 80×20 Tiles, 3 Layer (ground/platforms/decoration), 18 Plattformen mit L/M/R-Tiles, 12 BBQ-Deko-Props; in Tiled weiter ausarbeitbar |
| Level 2: "Metzger-Festung" | XL | `[x]` | 250×20 Tiles, 51 Plattformen, Fleisch-Thema; level2.json generiert; Cutscene-Kette Level1→Level2 verdrahtet |
	| Level 3: "Die Großküche" | XL | `[x]` | 300×20 Tiles, 48 Plattformen, Beton+Checker-Boden, Konveyor-Deko; Cutscene-Kette Level2→Level3 verdrahtet; BBQ-Baronin-Dialog; Outro → Menü |
| Checkpoints (Grillstation als Speicherpunkt) | M | `[x]` | CheckpointSystem.ts; 4 CPs in Level 1; SaveState-Integration; Kamera-Shake bei Aktivierung |
| Level-Abschluss-Logik & Übergangs-Screen | M | `[x]` | LevelCompletionSystem.ts; BBQ-Rating (rare/medium/well-done); Level-End-Zone; UIScene-Overlay |
| Zwischen-Screen / Mini-Cutscene | M | `[x]` | CutsceneScene.ts; Textbox + Speaker + Portrait-Slot; Tipp-Animation; Fortschritts-Dots; Intro Level 1 (Karl-Dialog) + Outro Level 1; ESC zum Überspringen |

**Abgeschlossen wenn:** 3 vollständige, spielbare Level mit Atmosphäre und funktionierender Abschluss-Logik.

---

## Meilenstein 4 — Helden-Roster & Freischalt-System
**Zieldauer:** ~4 Wochen | **Status:** `[x] Abgeschlossen`

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
	| Held "Smokey Joe" (Räucherpistole + Nebel-Bombe) | L | `[x]` | AoE-Stil, Utility; Texture-Keys, hero-spezifische Animationen, 5-Projektil-Nebel-Bombe, dynamischer Projektil-Overlap, im Respawn-Roster |
	| Held "Die Vegane Bedrohung" (Gemüsespeer + Tofu-Schild) | L | `[x]` | Tank-Stil; Tofu-Schild = 3s Invincibility + Schild-Ring-Tween + grüner Tint; im Respawn-Roster |
	| Held "BBQ-Baronin" (Rotisserie-Lanze + Dreh-Angriff) | L | `[x]` | `activateRotisserieSpin()`: AoE 60px, goldene Lanze 360°-Tween, kurzes Invincibility-Fenster 400ms, Screen-Shake + Flash; im Respawn-Roster |
| Freischalten durch Level-Abschluss (SaveState) | M | `[x]` | `LevelCompletionSystem` LEVEL_UNLOCK-Map; `HeroSelectScene` liest `unlockedHeroes` aus SaveState; GameScene Roster auf unlocked Heroes beschränkt |
| Held-Auswahl-Screen (Lobby/Menu) | M | `[x]` | `HeroSelectScene`: 4 Karten, locked/unlocked, `lastPlayedHero` im SaveState; MenuScene → HeroSelectScene verdrahtet; in `game.config.ts` registriert |
| Helden-Statistiken im SaveState tracken | M | `[x]` | `GameScene.persistHeroStat()`: Kills/Deaths/Spielzeit je Held; bei Tod, Kill und Held-Wechsel async in SaveState geschrieben |

**Abgeschlossen wenn:** 4 spielbare Helden mit eigenem Feeling. Freischalten funktioniert sauber über SaveState.

---

## Meilenstein 5 — Gegner-Zoo & Bosse
**Zieldauer:** ~5 Wochen | **Status:** `[x] Abgeschlossen`

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| Gegnertyp: Würstchen-Zombie (Nahkampf) | M | `[x]` | Basis aus M2; AISystem patrol/chase/attack; Textur in PlaceholderAssets; 13 Instanzen in Level 1 |
| Gegnertyp: Steak-Golem (Tank, Schildblock) | M | `[x]` | `isShieldBlock: true` in EnemyDefinition; `isShieldBlocking()` in GameScene blockt frontale Projektile (|dy|<20); `flashShieldBlock()` blaues Schild-Flash; 5 Golems |
| Gegnertyp: Chicken-Bomber (Kamikaze) | M | `[x]` | `isKamikaze: true`; `triggerKamikazeExplosion()` AoE 64px, 35 Damage, Feuerring-Tween, Screen-Shake, trifft Spieler/Gegner/Fässer; 5 Bomber |
| Gegnertyp: Grillmeister-Rival (Fernkampf, weicht aus) | M | `[x]` | `isRanged: true`; AISystem: Fernkampf-Attacke + Rückzugs-Schritt; `GRILL_RIVAL` Definition; 4 Rivals in Level 1 |
	| Gegnertyp: Kebab-Drohne (fliegend) | M | `[x]` | Als Biene implementiert: `enemy_bee`, 2-Frame-Flatter-Anim, `isFlying`-Flag in AIComponent + EnemyDefinition; AISystem: Patrol/Chase ohne Abgrund-Sensor + Y-Tracking; GameScene: `setAllowGravity(false)`, kein Boden-Kollider; 7 Bienen in Level 1 auf y=152px; zusätzlich 4 Kebab-Drohnen (DRONE_Y) mit kompakterer Hitbox |
	| Explodierende Fässer (Umwelt-Objekt) | M | `[x]` | `ExplosiveBarrel.ts`; 30 HP; AoE-Radius 80px; Chain-Reaktion; Feuer/Rauch-Tween; trifft Spieler + Gegner; 9 Fässer in Level 1 |
| Boss Zone 1: "Der Nachbar" | XL | `[x]` | BossSystem.ts; Phase 1: Gartenschlauch-Burst (2→3 Projektile); Phase 2: Rasenmäher-Charge (500px/s); Trigger-Zone bei x=3300; HP-Bar am unteren Rand; Phasen-Marker 33%/66% |
| Boss Zone 2: "The Butcher King" | XL | `[x]` | Phase 1: Fleischaxt-AoE 50px; Phase 2: Schockwelle 2×Projektile links+rechts; Phase 3: Meat-Minions (Würstchen-Zombie); Level 2 bei x=3250 |
| Boss Zone 3: "Mega-Smoker 3000" | XL | `[x]` | Phase 1: 5-Projektil-Rauch-Fächer; Phase 2: Boden-Flammen 3×schräg; Phase 3: 360°-Salve 8 Projektile + Charge 600px/s; Level 3 bei x=4250 |
| Destructible Environment (Gasflaschen, Grills) | L | `[ ]` | Auf M7+ verschoben — ExplosiveBarrel deckt das Grundkonzept ab |
| Explosive Objekte (Gasflaschen, Feuerlöscher) | M | `[ ]` | Auf M7+ verschoben |

**Abgeschlossen wenn:** Kompletter Spielzyklus durchspielbar. Alle 3 Bosse besiegbar.

---

## Meilenstein 6 — Touch-Controls & Mobile-UX
**Zieldauer:** ~3 Wochen | **Status:** `[x] Abgeschlossen`

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| Virtual Joystick (Links: Bewegung) | M | `[x]` | `phaser3-rex-plugins` VirtualJoystick, war bereits implementiert |
| Action-Buttons (Rechts: Springen, Schießen, Spezial) | M | `[x]` | Transparent, Touch-Target min. 44px, bereits implementiert |
| Landscape-Only Lock Android | S | `[x]` | `sensorLandscape` in AndroidManifest + ScreenOrientation-Plugin in capacitor.config.ts |
| Responsive Canvas-Scaling | M | `[x]` | `Phaser.Scale.FIT`, `activePointers: 3`, bereits implementiert |
| Haptic Feedback bei Treffern/Explosionen | S | `[x]` | `HapticHelper.ts` mit `@capacitor/haptics`, lazy dynamic import |
| Pause-Menü (In-Game) | M | `[x]` | `PauseScene.ts` — Resume/Settings/Quit, ESC/P |
| Settings-Screen (Sound, Music-Volume) | M | `[x]` | `SettingsScene.ts` — Musik/SFX-Lautstärke, Haptic-Toggle, persistiert via SaveState |
| `resize()`-Methode für TouchControls | S | `[x]` | Destroys + recreates GameObjects bei Größenänderung |
| UIScene scale resize listener | S | `[x]` | `this.scale.on("resize", ...)` → `touchControls.resize()` |

**Abgeschlossen wenn:** 60fps auf Android-Mittelklasse-Gerät. Touch-Controls fühlen sich snappy an.

---

## Meilenstein 7 — Audio & Game Juice
**Zieldauer:** ~3 Wochen | **Status:** `[x] Abgeschlossen`

> Juice macht den Unterschied zwischen "spielbar" und "süchtig machend".

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| SFX: Grill-Zischen, Schüsse, Treffer, Explosionen | L | `[x]` | Kenney Platformer Sounds (CC0) — 10 OGG als Platzhalter; PreloadScene lädt alle; AudioManager verdrahtet |
| SFX: Sprung, Landung, UI-Klicks, Held-Tod | M | `[x]` | sfx_jump, sfx_hurt (Held-Tod), sfx_gem (Checkpoint), sfx_select (UI) |
| Musik: Level-Tracks | L | `[x]` | AudioManager mit MUSIC_KEYS; LEVEL1/LEVEL2/BOSS; graceful fallback wenn Asset fehlt; Boss-Musik startet beim ersten Boss-Treffer |
| Screen-Shake bei Explosionen & schweren Treffern | S | `[x]` | Spieler-Treffer 100ms/0.005, Checkpoint 150ms/0.005, Kamikaze 180ms/0.007; existierende Boss/Spezial-Shakes bestätigt |
| Partikel-Effekte (Feuer, Rauch, BBQ-Saft-Blut) | M | `[x]` | `spawnDeathParticles()` — 10 orangerote Funken-Burst bei Gegner-Tod via Phaser Particles |
| Hit-Stop-Frames (1–3 Frames Freeze bei Treffer) | S | `[x]` | 33ms `physics.world.pause()` → `resume()` bei jedem Gegner-Tod |
| Death-Animations mit Grilleffekt | M | `[x]` | Orangerot Tint + Partikel-Burst beim Gegner-Tod |
| AudioManager + HapticHelper in GameScene | S | `[x]` | `init()` nach SaveState-Load; `stopMusic()` im Shutdown |

**Abgeschlossen wenn:** Das Spiel fühlt sich saftig an. Niemand spielt nur eine Runde.

---

## Meilenstein 8 — Achievements & BBQ-Rating-System
**Zieldauer:** ~2 Wochen | **Status:** `[ ] Offen`

> Das Grundgerüst wurde in M1 angelegt — hier wird es finalisiert und poliert.

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| Achievement-UI: Toast-Notification in UIScene | M | `[ ]` | Erscheint unaufdringlich oben rechts, Auto-Dismiss |
| BBQ-Rating nach Level: Rare / Medium / Well Done | M | `[ ]` | Basiert auf Zeit, Tode, Collectibles |
| 15+ Achievements implementieren | L | `[ ]` | Vollständige Liste in `GAME-DESIGN.md` |
| Achievement-Übersichts-Screen | M | `[ ]` | Im Hauptmenü, locked/unlocked mit Icons |
| Globale Stats-Screen (Kills, Tode, Spielzeit) | M | `[ ]` | Spaßige Endlos-Statistiken |

**Abgeschlossen wenn:** Alle Achievements triggern korrekt, BBQ-Rating erscheint nach jedem Level.

---

## Meilenstein 9 — Koop & Online-Features *(optional)*
**Zieldauer:** ~4 Wochen | **Status:** `[ ] Offen`

> Nur angehen wenn M1–M8 poliert und released sind. Hier kommt das erste Backend rein.

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| Lokaler Koop: 2 Spieler, Shared Screen (Web) | XL | `[ ]` | Zweiter Input-Handler, geteilter Hero-Pool |
| Supabase-Projekt anlegen (Free Tier) | S | `[ ]` | BaaS, kein eigener Server nötig |
| Online-Highscore (Supabase Postgres + RLS) | L | `[ ]` | Anonymer Score-Submit mit Nickname |
| Highscore-Screen im Hauptmenü | M | `[ ]` | Top 10 Global, eigener Rank |

---

## Meilenstein 10 — Release & Store
**Zieldauer:** ~2 Wochen | **Status:** `[ ] Offen`

| Task | Aufwand | Status | Notizen |
|------|---------|--------|---------|
| Google Play: App-Signierung & Keystore | M | `[ ]` | Keystore sicher aufbewahren — kein Backup = Game Over |
| Google Play: Store-Listing (Screenshots, Beschreibung) | M | `[ ]` | |
| Google Play: Content-Rating via IARC | S | `[ ]` | Für Gewalt/Humor-Content Pflicht |
| Datenschutz-Erklärung (Google Play Pflicht) | S | `[ ]` | Auch ohne Backend nötig |
| itch.io: Store-Page, "Pay what you want" | M | `[ ]` | Screenshots, GIFs, Web-Build einbetten |
| Trailer-Video (30–60 Sek.) | L | `[ ]` | OBS + CapCut reicht |
| Closed Beta (10 Personen, Google Play Beta) | M | `[ ]` | |
| Bugfix-Sprint nach Beta-Feedback | L | `[ ]` | |
| Launch & Post-Launch Devlog | M | `[ ]` | itch.io Devlog, optional Discord |

**Abgeschlossen wenn:** Spiel ist öffentlich spielbar auf itch.io und Google Play.

---

## Gesamtfortschritt

| # | Meilenstein | Dauer | Prio | Status |
|---|-------------|-------|------|--------|
| 0 | Projekt-Scaffold | 1 Wo. | Kritisch | `[x]` |
| 1 | Fundament & Prototyp | 3 Wo. | Kritisch | `[x]` |
| 2 | Core Loop & erster Held | 5 Wo. | Kritisch | `[x]` |
| 3 | BBQ-Welt & Level-Design | 6 Wo. | Hoch | `[x]` |
| 4 | Helden-Roster | 4 Wo. | Hoch | `[x]` |
| 5 | Gegner-Zoo & Bosse | 5 Wo. | Hoch | `[x]` |
| 6 | Mobile-UX & Touch | 3 Wo. | Hoch | `[x]` |
| 7 | Audio & Juice | 3 Wo. | Mittel | `[x]` |
| 8 | Achievements & Rating | 2 Wo. | Mittel | `[ ]` |
| 9 | Koop & Online *(opt.)* | 4 Wo. | Niedrig | `[ ]` |
| 10 | Release | 2 Wo. | Kritisch | `[ ]` |
| | **Gesamt (ohne M9)** | **~34 Wo.** | | |

> **Realitäts-Check Solo:** 34 Wochen × 20h = ~680h. Machbar — wenn der Scope nicht creept.

---

## Risiken & Mitigation

| Risiko | Impact | Wahrsch. | Mitigation |
|--------|--------|----------|------------|
| Art-Bottleneck (Code + Pixel = Solo) | Hoch | Hoch | CC0-Placeholder-Assets früh nutzen, Art erst in M3 polieren |
| Scope Creep | Hoch | Hoch | MVP = M0–M2. Alles andere in M9+ verschieben, nicht früher anfassen |
| Capacitor Android-Build bricht bei Updates | Mittel | Mittel | Capacitor-Version einfrieren, nur bei Bedarf updaten |
| Audio-Lizenzprobleme | Mittel | Niedrig | Nur CC0-Assets. Asset-Quellen in `GAME-DESIGN.md` dokumentieren |
| Mobile-Performance | Mittel | Mittel | Texture Atlases von Anfang an. Nie raw PNGs in Production |
| Motivation-Einbruch (Solo-Projekt) | Hoch | Mittel | Öffentlich auf itch.io zeigen ab M2 — Community-Feedback motiviert |

---

## Entscheidungslog

| Datum | Entscheidung | Begründung |
|-------|-------------|------------|
| 2026-03-26 | Tech-Stack: Phaser 3 + TypeScript + Vite + Capacitor | Eine Codebase für Web + Android |
| 2026-03-26 | Entity-Component-System von Anfang an | Sauberer Helden-Wechsel-Mechanismus |
| 2026-03-26 | Szenen-Trennung: GameScene / UIScene / MenuScene | Parallele Phaser-Szenen für saubere UI-Trennung |
| 2026-03-26 | Save-State: localStorage (Web) + Capacitor Preferences (Android) | Gleiche API, zwei Backends — kein Server |
| 2026-03-26 | Asset-Pipeline: Sprite-Sheets mit Tiled, 16x16 Tiles | Früh festgelegt, spart spätere Schmerzen |
| 2026-03-26 | Kein Backend bis M9 | Alles im Browser/Device gespeichert, zero Server-Overhead |
| 2026-03-26 | Backend optional in M9 via Supabase | BaaS, Free Tier, PostgreSQL, minimal Aufwand |
| 2026-03-26 | Monetarisierung: itch.io "Pay what you want" | Unkompliziert, legal, keine IAP-Komplexität |
| 2026-03-26 | Achievement-System von M1 an strukturiert | SaveState-Schema von Anfang an sauber designt |
| 2026-03-26 | Art-Style: Pixel Art 16x16 | Machbar solo, passt zu BroForce-Ästhetik |
| 2026-03-26 | T-Shirt Sizing für Aufwandsschätzung | Realistisch für Solo, keine Pseudo-Präzision |
| 2026-03-26 | Paketmanager: pnpm statt npm | Phantom-Dependency-Schutz, schneller, weniger Disk-Space |
| 2026-03-26 | Kein Monorepo / kein Nx | Eine App, Solo-Dev, kein Backend-Package — Nx wäre reiner Overhead |
| 2026-03-26 | Linter/Formatter: Biome statt ESLint+Prettier | Schneller, eine Config, weniger Abhängigkeiten |
