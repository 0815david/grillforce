# GrillForce — Architektur

## Überblick

GrillForce ist ein Phaser 3 Side-Scroller der auf Web und Android (via Capacitor) läuft. Die Architektur ist darauf ausgelegt, mit einer einzigen TypeScript-Codebase beide Plattformen zu bedienen — kein nativer Android-Code, kein doppeltes System.

---

## Verzeichnisstruktur

```
grillforce/
├── src/
│   ├── main.ts                    # Einstiegspunkt — Phaser.Game erstellen
│   ├── game.config.ts             # Phaser-Config (Scenes, Physics, Scale)
│   │
│   ├── scenes/
│   │   ├── BootScene.ts           # Assets preloaden, Capacitor initialisieren
│   │   ├── PreloadScene.ts        # Loading-Bar, alle Assets laden
│   │   ├── MenuScene.ts           # Hauptmenü, Hero-Auswahl, Settings
│   │   ├── GameScene.ts           # Spiellogik, ECS, Physik, Level
│   │   └── UIScene.ts             # HUD, Achievement-Toast, Pause-Overlay
│   │
│   ├── entities/
│   │   ├── Entity.ts              # Basis-Klasse für alle Spielobjekte
│   │   ├── components/            # ECS-Komponenten (reine Daten)
│   │   │   ├── HealthComponent.ts
│   │   │   ├── WeaponComponent.ts
│   │   │   ├── MovementComponent.ts
│   │   │   ├── AIComponent.ts
│   │   │   └── HeroComponent.ts
│   │   ├── systems/               # ECS-Systeme (Logik, arbeiten auf Komponenten)
│   │   │   ├── MovementSystem.ts
│   │   │   ├── CombatSystem.ts
│   │   │   ├── AISystem.ts
│   │   │   └── PhysicsSystem.ts
│   │   ├── heroes/                # Held-Definitionen
│   │   │   ├── Grillmeister.ts
│   │   │   ├── SmokeyJoe.ts
│   │   │   ├── VeganeThreat.ts
│   │   │   └── BBQBaronin.ts
│   │   └── enemies/               # Gegner-Definitionen
│   │       ├── WuerstchenZombie.ts
│   │       ├── SteakGolem.ts
│   │       ├── ChickenBomber.ts
│   │       ├── GrillRival.ts
│   │       └── KebabDrone.ts
│   │
│   ├── bosses/
│   │   ├── DerNachbar.ts
│   │   ├── ButcherKing.ts
│   │   └── MegaSmoker3000.ts
│   │
│   ├── save/
│   │   ├── SaveManager.ts         # Abstraktion: localStorage vs. Capacitor Preferences
│   │   └── SaveState.ts           # TypeScript-Interface + Default-State
│   │
│   ├── achievements/
│   │   ├── AchievementManager.ts  # unlock(), isUnlocked(), getAll()
│   │   └── achievements.ts        # Vollständige Achievement-Definitionen
│   │
│   ├── audio/
│   │   └── AudioManager.ts        # Singleton: Musik + SFX, Volume-Control
│   │
│   ├── ui/
│   │   ├── VirtualJoystick.ts     # Touch-Controls (Mobile)
│   │   ├── HUD.ts                 # Leben, aktueller Held, Score
│   │   ├── AchievementToast.ts    # Toast-Notification
│   │   └── PauseMenu.ts           # Pause-Overlay
│   │
│   ├── levels/
│   │   ├── LevelManager.ts        # Level laden, Checkpoint-Logik
│   │   └── CheckpointSystem.ts    # Checkpoint speichert in SaveState
│   │
│   └── config/
│       ├── constants.ts           # TILE_SIZE, SCENE_KEYS, HERO_IDS, ...
│       └── input.ts               # Input-Mapping (Keyboard + Touch)
│
├── public/
│   └── assets/
│       ├── sprites/               # Sprite-Sheets (PNG + JSON)
│       ├── tilemaps/              # Tiled .tmx / .json Dateien
│       ├── tilesets/              # Tileset-PNGs
│       └── audio/                 # Audio-Sprites (MP3/OGG + JSON)
│
├── android/                       # Generiert von Capacitor — nicht manuell anfassen
├── dist/                          # Generiert von Vite — Build-Output
│
├── vite.config.ts
├── tsconfig.json
├── capacitor.config.ts
├── package.json
└── .github/
    └── workflows/
        ├── ci.yml                 # Lint + Build + Test bei PR
        └── android.yml            # APK-Build bei Push auf main
```

---

## Szenen-Architektur

Phaser erlaubt parallele Szenen. GrillForce nutzt das konsequent:

```
┌─────────────────────────────────────┐
│           Phaser.Game               │
│                                     │
│  ┌──────────┐  ┌──────────────────┐ │
│  │ UIScene  │  │    GameScene     │ │
│  │ (immer   │  │  (Spiellogik,    │ │
│  │  oben)   │  │   ECS, Physik)   │ │
│  └──────────┘  └──────────────────┘ │
│                                     │
│  ┌──────────────────────────────┐   │
│  │         MenuScene            │   │
│  │  (läuft wenn kein Spiel)     │   │
│  └──────────────────────────────┘   │
└─────────────────────────────────────┘
```

**Regeln:**
- `UIScene` kommuniziert mit `GameScene` **nur** via Phaser EventEmitter — nie direkt auf Objekte zugreifen
- `MenuScene` und `GameScene` laufen **nie gleichzeitig**
- `UIScene` läuft **immer** parallel zur aktiven Szene
- Szenen-Wechsel über `this.scene.start(SCENE_KEYS.GAME)` — niemals direkte Referenzen

---

## Entity-Component-System (ECS)

Lightweight ECS ohne externes Framework. Einfach, typsicher, erweiterbar.

```
Entity (ID + Component-Map)
  └── addComponent<T>(component: T): void
  └── getComponent<T>(type: ComponentType): T | undefined
  └── hasComponent(type: ComponentType): boolean

Component (reine Daten, keine Logik)
  └── z.B. HealthComponent { hp: number, maxHp: number, invincible: boolean }

System (Logik, iteriert über Entities mit bestimmten Komponenten)
  └── update(entities: Entity[], delta: number): void
```

**Warum kein fertiges ECS-Framework?**  
bitECS, miniplex etc. sind großartig aber für diesen Scope Overkill. Ein simples Map-basiertes ECS hält die Bundle-Size klein und ist leichter zu debuggen.

---

## Save-State & Plattform-Abstraktion

```
                     ┌─────────────────┐
                     │   SaveManager   │
                     │  (Abstraktion)  │
                     └────────┬────────┘
                              │
              ┌───────────────┴───────────────┐
              │                               │
   ┌──────────▼──────────┐       ┌────────────▼────────────┐
   │     localStorage    │       │  @capacitor/preferences  │
   │   (Web-Browser)     │       │       (Android)          │
   └─────────────────────┘       └──────────────────────────┘
```

Der `SaveManager` erkennt die Plattform via `Capacitor.isNativePlatform()` und wählt automatisch das richtige Backend. Aufrufender Code sieht nur `save()` und `load()`.

Siehe [`SAVE-STATE.md`](./SAVE-STATE.md) für das vollständige Schema.

---

## Input-System

```
InputManager
  ├── KeyboardInput    # Desktop: WASD / Arrow Keys / Space
  └── TouchInput       # Mobile: VirtualJoystick + Buttons

→ Beide liefern dasselbe Interface: { left, right, jump, attack, special }
→ GameScene fragt nur den InputManager — weiß nie ob Keyboard oder Touch
```

---

## Audio-Architektur

```
AudioManager (Singleton)
  ├── playMusic(key: string)     # Crossfade zwischen Tracks
  ├── stopMusic()
  ├── playSFX(key: string)       # Aus Audio-Sprite
  └── setVolume(music, sfx)      # Persistiert in SaveState
```

Audio-Sprites bündeln alle SFX in eine Datei — auf Mobile essenziell wegen Audio-Context-Limits.

---

## Kommunikation zwischen Systemen

Wo immer möglich: **Phaser EventEmitter** statt direkter Referenzen.

```typescript
// GameScene emittiert:
this.events.emit('hero:died', { heroId: 'grillmeister' })
this.events.emit('enemy:killed', { type: 'zombie', position: { x, y } })
this.events.emit('checkpoint:reached', { checkpointId: 'level1-cp2' })

// UIScene lauscht:
gameScene.events.on('hero:died', this.onHeroDied, this)

// AchievementManager lauscht auf globalen Emitter:
EventBus.on('enemy:killed', this.checkKillAchievements, this)
```

Ein globaler `EventBus` (Phaser.Events.EventEmitter Singleton) verbindet lose Systeme ohne direkte Abhängigkeiten.

---

## Build & Deploy Pipeline

```
PR öffnen
  └── GitHub Actions: ci.yml
        ├── npm ci
        ├── eslint + tsc --noEmit
        └── vite build (smoke test)

Push auf main
  └── GitHub Actions: android.yml
        ├── vite build → /dist
        ├── npx cap sync
        └── gradle assembleRelease → .apk Artifact
```

Web-Deploy: Entweder GitHub Pages (kostenlos) oder itch.io direkter Upload des `/dist`-Ordners.

---

## Skalierungsentscheidungen

| Thema | Entscheidung | Grund |
|-------|-------------|-------|
| ECS selbst bauen | Kein Framework | Bundle-Size, Kontrolle, Lernkurve |
| Kein Backend bis M9 | SaveState lokal | Zero Server-Overhead, offline-fähig |
| Phaser Arcade Physics | Nicht Matter.js | Performance auf Mobile, einfachere API |
| 16x16 Tiles | Nicht 32x32 | Weniger Art-Aufwand, skaliert gut |
| TypeScript strict | Ja | Weniger Bugs, bessere IDE-Unterstützung |
| Object-Pooling | Pflicht für Projektile | Kein GC-Jank auf Mobile |
