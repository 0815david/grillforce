# GrillForce — Save-State & Persistence

Wie GrillForce Spielfortschritt, Achievements und Einstellungen speichert — ohne Backend.

---

## Prinzip

Kein Server. Kein Account. Alles lokal.

```
Web-Browser         → localStorage
Android (Capacitor) → @capacitor/preferences
```

Beide Backends liefern Key-Value-Storage. `SaveManager` wählt automatisch das richtige.

---

## SaveManager API

```typescript
// src/save/SaveManager.ts

interface ISaveManager {
  save(state: SaveState): Promise<void>
  load(): Promise<SaveState>
  reset(): Promise<void>
}

class SaveManager implements ISaveManager {
  private static instance: SaveManager
  
  static getInstance(): SaveManager {
    if (!SaveManager.instance) {
      SaveManager.instance = new SaveManager()
    }
    return SaveManager.instance
  }

  async save(state: SaveState): Promise<void> {
    const json = JSON.stringify(state)
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: 'grillforce_save', value: json })
    } else {
      localStorage.setItem('grillforce_save', json)
    }
  }

  async load(): Promise<SaveState> {
    let json: string | null
    if (Capacitor.isNativePlatform()) {
      const result = await Preferences.get({ key: 'grillforce_save' })
      json = result.value
    } else {
      json = localStorage.getItem('grillforce_save')
    }
    return json ? JSON.parse(json) : DEFAULT_SAVE_STATE
  }

  async reset(): Promise<void> {
    await this.save(DEFAULT_SAVE_STATE)
  }
}
```

---

## SaveState Schema

```typescript
// src/save/SaveState.ts

interface SaveState {
  version: number               // Schema-Version für Migration
  lastSaved: string             // ISO-Timestamp

  progress: ProgressState
  heroes: HeroesState
  achievements: AchievementsState
  stats: GlobalStats
  settings: SettingsState
}
```

### ProgressState

```typescript
interface ProgressState {
  currentLevel: string          // z.B. "level1", "level2"
  completedLevels: string[]     // ["level1", "level2"]
  checkpoints: {
    [levelId: string]: string   // levelId → checkpointId
  }
  bbqRatings: {
    [levelId: string]: 'rare' | 'medium' | 'well-done' | null
  }
}
```

### HeroesState

```typescript
interface HeroesState {
  unlockedHeroes: HeroId[]      // Welche Helden sind freigeschalten
  lastPlayedHero: HeroId        // Welcher Held zuletzt gespielt wurde
  heroStats: {
    [heroId in HeroId]: {
      kills: number
      deaths: number
      playTimeSeconds: number
    }
  }
}

type HeroId = 
  | 'grillmeister'
  | 'smokey-joe'
  | 'vegane-bedrohung'
  | 'bbq-baronin'
```

### AchievementsState

```typescript
interface AchievementsState {
  unlocked: AchievementId[]     // Alle freigeschalteten Achievements
  progress: {
    [achievementId: string]: number   // Fortschritt bei stufigen Achievements
  }
}

type AchievementId =
  | 'first-blood'               // Ersten Feind getötet
  | 'bbq-master'                // Level mit "Well Done" abgeschlossen
  | 'smoke-and-mirrors'         // Smokey Joe 10 Feinde mit Nebel betäubt
  | 'vegan-rage'                // Vegane Bedrohung 50 Feinde getötet
  | 'on-a-roll'                 // 5 Kills ohne Schaden
  | 'kaboom'                    // Gasflaschen-Explosion löst Kettenreaktion aus
  | 'full-roster'               // Alle 4 Helden freigeschaltet
  | 'grillmaster-legend'        // Alle Level mit "Well Done" abgeschlossen
  | 'no-hero-left-behind'       // Spiel ohne einen einzigen Tod durchgespielt
  | 'bbq-tourist'               // Alle 3 Zonen besucht
  | 'neighbor-slayer'           // "Der Nachbar" besiegt
  | 'butcher-buster'            // "The Butcher King" besiegt
  | 'smoker-destroyer'          // "Mega-Smoker 3000" besiegt
  | 'all-bosses'                // Alle 3 Bosse besiegt
  | 'kill-counter-100'          // 100 Feinde insgesamt getötet
  | 'kill-counter-500'          // 500 Feinde insgesamt getötet
  | 'speed-griller'             // Level 1 in unter 3 Minuten abgeschlossen
```

### GlobalStats

```typescript
interface GlobalStats {
  totalKills: number
  totalDeaths: number
  totalPlayTimeSeconds: number
  totalExplosions: number
  totalCheckpointsReached: number
  gamesStarted: number
}
```

### SettingsState

```typescript
interface SettingsState {
  musicVolume: number           // 0.0 – 1.0
  sfxVolume: number             // 0.0 – 1.0
  hapticEnabled: boolean        // Android only
  showFps: boolean              // Debug-Option
}
```

---

## Default Save State

```typescript
// src/save/SaveState.ts

export const DEFAULT_SAVE_STATE: SaveState = {
  version: 1,
  lastSaved: new Date().toISOString(),

  progress: {
    currentLevel: 'level1',
    completedLevels: [],
    checkpoints: {},
    bbqRatings: {
      level1: null,
      level2: null,
      level3: null,
    },
  },

  heroes: {
    unlockedHeroes: ['grillmeister'],   // Grillmeister von Anfang an verfügbar
    lastPlayedHero: 'grillmeister',
    heroStats: {
      'grillmeister':      { kills: 0, deaths: 0, playTimeSeconds: 0 },
      'smokey-joe':        { kills: 0, deaths: 0, playTimeSeconds: 0 },
      'vegane-bedrohung':  { kills: 0, deaths: 0, playTimeSeconds: 0 },
      'bbq-baronin':       { kills: 0, deaths: 0, playTimeSeconds: 0 },
    },
  },

  achievements: {
    unlocked: [],
    progress: {
      'kill-counter-100': 0,
      'kill-counter-500': 0,
    },
  },

  stats: {
    totalKills: 0,
    totalDeaths: 0,
    totalPlayTimeSeconds: 0,
    totalExplosions: 0,
    totalCheckpointsReached: 0,
    gamesStarted: 0,
  },

  settings: {
    musicVolume: 0.7,
    sfxVolume: 0.9,
    hapticEnabled: true,
    showFps: false,
  },
}
```

---

## AchievementManager

```typescript
// src/achievements/AchievementManager.ts

class AchievementManager {
  private saveManager = SaveManager.getInstance()
  private eventBus: Phaser.Events.EventEmitter

  constructor(eventBus: Phaser.Events.EventEmitter) {
    this.eventBus = eventBus
    this.registerListeners()
  }

  private registerListeners(): void {
    this.eventBus.on('enemy:killed', this.onEnemyKilled, this)
    this.eventBus.on('boss:defeated', this.onBossDefeated, this)
    this.eventBus.on('level:completed', this.onLevelCompleted, this)
    this.eventBus.on('hero:unlocked', this.onHeroUnlocked, this)
    this.eventBus.on('explosion:chain', this.onExplosionChain, this)
  }

  async unlock(id: AchievementId): Promise<void> {
    const state = await this.saveManager.load()
    if (state.achievements.unlocked.includes(id)) return  // schon freigeschaltet

    state.achievements.unlocked.push(id)
    await this.saveManager.save(state)
    this.eventBus.emit('achievement:unlocked', { id })     // UIScene zeigt Toast
  }

  async isUnlocked(id: AchievementId): Promise<boolean> {
    const state = await this.saveManager.load()
    return state.achievements.unlocked.includes(id)
  }
}
```

---

## Schema-Migration

Wenn das SaveState-Schema sich ändert (neue Felder in späteren Meilensteinen):

```typescript
async function migrate(raw: Partial<SaveState>): Promise<SaveState> {
  const version = raw.version ?? 0

  if (version < 2) {
    // M4: heroStats wurde erweitert
    raw.heroes = raw.heroes ?? DEFAULT_SAVE_STATE.heroes
  }
  if (version < 3) {
    // M8: bbqRatings hinzugefügt
    raw.progress = {
      ...DEFAULT_SAVE_STATE.progress,
      ...raw.progress,
    }
  }

  return { ...DEFAULT_SAVE_STATE, ...raw, version: CURRENT_VERSION }
}
```

**Regel:** Schema-Version bei jedem Breaking Change erhöhen. `DEFAULT_SAVE_STATE` immer als Merge-Basis nutzen.

---

## Speicher-Limits

| Platform | Limit | Realistischer Bedarf |
|----------|-------|----------------------|
| localStorage (Web) | ~5–10 MB | < 10 KB für SaveState |
| @capacitor/preferences | Kein praktisches Limit | < 10 KB für SaveState |

Das SaveState-JSON wird nie groß — selbst mit allen Achievements und Stats liegt es unter 5 KB. Kein Problem.

---

## Wann wird gespeichert?

| Event | Speichern? |
|-------|-----------|
| Checkpoint erreicht | Ja |
| Level abgeschlossen | Ja |
| Achievement freigeschaltet | Ja |
| Einstellung geändert | Ja |
| Held stirbt | Nein (nur Checkpoint-State zählt) |
| App geht in Hintergrund | Ja (via Capacitor App-Lifecycle) |
| Spieler schließt Pause-Menü | Nein |
