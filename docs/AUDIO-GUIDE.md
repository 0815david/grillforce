# GrillForce — Audio-Guide

Sound und Musik für GrillForce: Quellen, Lizenzen, vollständiges SFX-Inventar und technische Umsetzung.

---

## Freie Sound-Bibliotheken — Übersicht

### Tier 1: Primäre Quellen (CC0 / kostenlos ohne Attribution)

| Bibliothek | URL | Lizenz | Stärken |
|-----------|-----|--------|---------|
| **freesound.org** | freesound.org | CC0 / CC-BY (filtern!) | Riesige Community-Bibliothek, 500k+ Sounds, hervorragende Explosionen, Feuer, Impacts |
| **OpenGameArt.org** | opengameart.org | CC0 / CC-BY / OGA-BY | Speziell für Games, Musik + SFX, viele fertige Game-Packs |
| **Pixabay Sound Effects** | pixabay.com/sound-effects | CC0 (Pixabay-Lizenz) | Kein Account nötig, sofort nutzbar, wächst schnell |
| **Kenney.nl** | kenney.nl/assets | CC0 | **Beste CC0-Quelle für Game-SFX-Packs**, kuratiert und hochwertig |

### Tier 2: Kostenlos mit kostenlosem Account (Attribution nötig bei Free-Tier)

| Bibliothek | URL | Lizenz (Free) | Notizen |
|-----------|-----|---------------|---------|
| **ZapSplat** | zapsplat.com | Attribution-Pflicht (Free) / Royalty-Free (Premium) | 160k+ Sounds, Game-Developer-Kategorie, Explosions, Fire, Food/Kitchen |
| **Soundsnap** | soundsnap.com | Credit-basiert (5/Monat gratis) | Professionell, hochwertig |
| **Adobe Audition SFX** | adobe.com/audition | CC-ähnlich (Audition-Lizenz) | Nur mit Adobe-Account, für kommerzielle Nutzung geeignet |

### Tier 3: Musik (Lizenz-safe für kommerzielle Nutzung)

| Bibliothek | URL | Lizenz | Stärken |
|-----------|-----|--------|---------|
| **Free Music Archive** | freemusicarchive.org | CC0 / CC-BY / CC-BY-SA | Riesige Auswahl, nach Genre filtern |
| **ccMixter** | ccmixter.org | CC-BY / CC0 | Community-Remix-Kultur, viel Rock/Electronic |
| **Eric Matyas (Soundimage)** | soundimage.org | Gratis mit Credit | Prolific Game-Musik-Komponist, 3000+ Tracks, inkl. Action/Rock |
| **OpenGameArt Music** | opengameart.org (Music) | CC0 / CC-BY | 9000+ Musikstücke, inkl. Chiptunes, Action |
| **itch.io Audio Packs** | itch.io/game-assets/free/tag-music | variiert | Immer Lizenz prüfen, viele CC0-Packs |

### Wichtigste Einzelressource: Kenney.nl

Kenney ist für Game-Entwickler **die** CC0-Quelle schlechthin. Relevante Packs:

| Pack | Inhalt | Relevant für |
|------|--------|-------------|
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | UI-Clicks, Beeps, Notifications | Menü, Achievement-Toast |
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) | Hits, Treffer, Smash | Kampf-SFX |
| [RPG Audio](https://kenney.nl/assets/rpg-audio) | Diverse Game-SFX | Allgemein |
| [Digital Audio](https://kenney.nl/assets/digital-audio) | Sci-Fi, Tech | Mega-Smoker 3000 Boss |

---

## Lizenz-Klartext

| Lizenz | Darf verkauft werden? | Attribution nötig? | Modifikation ok? |
|--------|----------------------|-------------------|-----------------|
| **CC0** | Ja | Nein | Ja |
| **CC-BY 3.0/4.0** | Ja | **Ja** | Ja |
| **CC-BY-SA** | Ja, aber: Abgeleitetes Werk muss gleiche Lizenz tragen | Ja | Eingeschränkt |
| **OGA-BY** | Ja | Ja (Verweis auf OGA) | Ja |
| **ZapSplat Free** | Ja (Spiel verkaufen) | Ja (im Spiel/Store) | Ja |
| **Royalty-Free (kaufen)** | Ja | Nein | Ja |

**Strategie:** CC0-First. Alles andere in `docs/ATTRIBUTIONS.md` sauber dokumentieren.  
**Faustregel:** Bei CC-BY reicht ein Textdatei `CREDITS.txt` im Spiel-Verzeichnis oder im Store-Listing.

---

## Vollständiges SFX-Inventar

Jeder Sound den GrillForce braucht — mit Quelle-Empfehlung und Such-Tags.

### Kampf & Waffen

| Sound-ID | Beschreibung | Such-Tags | Empfohlene Quelle |
|----------|-------------|-----------|-------------------|
| `sfx_attack_tongs` | Grillzangen-Schlag (metallisch, schnell) | `clamp, metal, hit, whack` | freesound.org |
| `sfx_attack_tongs_miss` | Zangen-Swoosh (verfehlt) | `whoosh, swing, metal` | kenney.nl Impact Sounds |
| `sfx_projectile_fireball_shoot` | Feuerball abschießen | `fire, whoosh, launch` | freesound.org CC0 |
| `sfx_projectile_fireball_hit` | Feuerball trifft Gegner | `fire, impact, burn` | ZapSplat: Explosions/Fire |
| `sfx_projectile_smoke_shoot` | Räucherpistole abfeuern | `puff, smoke, air` | freesound.org |
| `sfx_projectile_smoke_hit` | Nebel-Bombe explodiert | `smoke, puff, gas` | freesound.org |
| `sfx_attack_spear_thrust` | Gemüsespeer (Nahkampf, stumpf-vegetarisch) | `stab, thrust, whoosh` | kenney.nl |
| `sfx_attack_shield_block` | Tofu-Schild absorbiert Treffer | `thud, block, shield` | freesound.org |
| `sfx_attack_spin` | Rotisserie-Dreh-Angriff | `spin, whoosh, rotation` | kenney.nl |

### Explosionen & Feuer

| Sound-ID | Beschreibung | Such-Tags | Empfohlene Quelle |
|----------|-------------|-----------|-------------------|
| `sfx_explosion_small` | Kleine Explosion (Chicken-Bomber) | `explosion, small, pop` | freesound.org CC0 / kenney.nl |
| `sfx_explosion_large` | Große Explosion (Gasflasche) | `explosion, large, boom` | freesound.org CC0 |
| `sfx_explosion_chain` | Kettenreaktion-Explosion | `explosion, chain, series` | freesound.org |
| `sfx_fire_loop` | Feuer-Ambient (looped) | `fire, crackling, campfire` | ZapSplat: Nature/Fire |
| `sfx_fire_start` | Feuer entfacht (Checkpoint aktiviert) | `ignite, whoosh, fire start` | ZapSplat: Matches and Lighters |
| `sfx_grill_sizzle` | Grill-Zischen (Fleisch auf Grill) | `sizzle, frying, meat, grill` | ZapSplat: Food and Drink / freesound.org |
| `sfx_gas_hiss` | Gasflasche entweicht Gas | `gas, hiss, pressure` | freesound.org |

### Spieler-Bewegung

| Sound-ID | Beschreibung | Such-Tags | Empfohlene Quelle |
|----------|-------------|-----------|-------------------|
| `sfx_footstep_grass` | Schritte auf Rasen | `footstep, grass, walk` | kenney.nl / ZapSplat |
| `sfx_footstep_concrete` | Schritte auf Beton (Großküche) | `footstep, concrete, hard` | kenney.nl / freesound.org |
| `sfx_jump` | Sprung-Absprung | `jump, whoosh, quick` | kenney.nl Impact Sounds |
| `sfx_land` | Landung nach Sprung | `land, thud, impact` | kenney.nl |
| `sfx_dash` | Schnelle Bewegung / Dash | `dash, whoosh, fast` | kenney.nl |

### Gesundheit & Schaden

| Sound-ID | Beschreibung | Such-Tags | Empfohlene Quelle |
|----------|-------------|-----------|-------------------|
| `sfx_player_hit` | Spieler wird getroffen | `hit, hurt, pain, impact` | kenney.nl Impact Sounds |
| `sfx_player_death` | Held stirbt | `death, sizzle, grill` — kreativ! | freesound.org + Bearbeitung |
| `sfx_enemy_hit` | Gegner wird getroffen | `hit, punch, flesh` | kenney.nl |
| `sfx_enemy_death` | Gegner stirbt / platzt | `pop, splat, burst` | freesound.org |
| `sfx_boss_hit` | Boss wird getroffen (schwer) | `hit, heavy, impact, metal` | ZapSplat: Impacts/Metal |
| `sfx_boss_death` | Boss stirbt (episch) | `explosion, dramatic, defeat` | freesound.org + Musik-Stinger |
| `sfx_invincible` | Invincibility-Frames aktiv | `shield, pulse, brief` | kenney.nl |

### UI & Spielzustand

| Sound-ID | Beschreibung | Such-Tags | Empfohlene Quelle |
|----------|-------------|-----------|-------------------|
| `sfx_menu_click` | Menü-Button klicken | `click, button, UI` | kenney.nl Interface Sounds |
| `sfx_menu_hover` | Menü-Button hover | `hover, tick, soft` | kenney.nl Interface Sounds |
| `sfx_achievement_unlock` | Achievement freigeschaltet | `achievement, ding, fanfare` | kenney.nl / OpenGameArt |
| `sfx_checkpoint_activate` | Grillstation-Checkpoint aktiviert | `sizzle, positive, ding` | freesound.org (Kombination) |
| `sfx_level_complete` | Level abgeschlossen | `fanfare, success, victory` | OpenGameArt |
| `sfx_hero_spawn` | Neuer Held spawnt | `appear, whoosh, entrance` | kenney.nl |
| `sfx_bbq_rating_rare` | "Rare"-Rating anzeigen | `squelch, raw, negative-soft` | freesound.org |
| `sfx_bbq_rating_welldone` | "Well Done"-Rating anzeigen | `sizzle, perfect, positive` | ZapSplat: Food |
| `sfx_pause` | Spiel pausiert | `pause, mute, soft click` | kenney.nl |

### Umgebung & Bosse

| Sound-ID | Beschreibung | Such-Tags | Empfohlene Quelle |
|----------|-------------|-----------|-------------------|
| `sfx_conveyor_loop` | Konveyor-Belt (Level 3, looped) | `conveyor, industrial, motor` | ZapSplat: Industrial/Machinery |
| `sfx_steam_puff` | Dampf-Geysir | `steam, puff, hiss` | ZapSplat / freesound.org |
| `sfx_boss_intro` | Boss betritt Arena (Stinger) | `dramatic, low hit, bass` | OpenGameArt |
| `sfx_boss_phase` | Boss-Phasenwechsel | `alarm, transition, intense` | freesound.org |
| `sfx_lawn_mower` | Rasenmäher (Boss 1 Phase 2) | `lawnmower, engine, outdoor` | ZapSplat: Garden |
| `sfx_water_hose` | Gartenschlauch (Boss 1) | `water, spray, hose` | ZapSplat: Water / freesound.org |

**Gesamt: ~35 SFX** — machbar in Audacity, alle quellbar aus CC0/freier Lizenz.

---

## Musik-Inventar

| Track-ID | Name | Zone | BPM | Stil | Quelle-Strategie |
|----------|------|------|-----|------|-----------------|
| `music_menu` | "Welcome to the Grill" | Hauptmenü | 95 | Entspannt, Sommer-BBQ, akustische Gitarre | Eric Matyas / OpenGameArt |
| `music_level1` | "Suburban Sizzle" | Level 1 (Suburban BBQ) | 118 | Rock, sunny, leicht funky | OpenGameArt CC-BY / selbst in LMMS |
| `music_level2` | "Butcher's Lair" | Level 2 (Metzger-Festung) | 138 | Harder Rock, düster, Verzerrung | OpenGameArt / ccMixter |
| `music_level3` | "Kitchen Inferno" | Level 3 (Großküche) | 158 | Industrial Rock, hektisch, Synths | OpenGameArt / selbst |
| `music_boss` | "Final Grill" | Boss-Fights (alle) | 172 | Intensiv, Metal-Anklänge, treibend | OpenGameArt CC0 |
| `music_victory` | "Well Done!" | Level-Abschluss (kurz, 15s) | — | Fanfare, positiv, komisch | OpenGameArt |
| `music_gameover` | "Rare..." | Game Over | — | Kurze Melodie, melancholisch-komisch | selbst (LMMS, 30 Sekunden) |

**Empfehlung Musik-Strategie:**
1. **Zuerst:** OpenGameArt nach CC0-Rock/Action-Tracks suchen als Platzhalter
2. **Sobald Gameplay steht:** Mit LMMS eigene Tracks für das finale Spiel — das gibt Identität
3. **Alternative:** Eric Matyas (soundimage.org) hat tatsächlich Action/Tension-Tracks die passen könnten

---

## Audio-Sprites — Technische Umsetzung

Auf Mobile: Kein separates Audio-File pro SFX. Alles in eine Datei bündeln.

```
public/assets/audio/
├── sfx.mp3              # Alle SFX gebündelt (Mono, 44.1kHz)
├── sfx.ogg              # OGG-Fallback
├── sfx.json             # Timing-Map
├── music_menu.mp3
├── music_menu.ogg
├── music_level1.mp3
├── music_level1.ogg
├── music_level2.mp3
├── music_level2.ogg
├── music_level3.mp3
├── music_level3.ogg
├── music_boss.mp3
└── music_boss.ogg
```

**sfx.json Format (Phaser Audio Sprite):**
```json
{
  "resources": ["sfx.mp3", "sfx.ogg"],
  "spritemap": {
    "sfx_attack_tongs":        { "start": 0,    "end": 0.3,  "loop": false },
    "sfx_attack_tongs_miss":   { "start": 0.5,  "end": 0.9,  "loop": false },
    "sfx_projectile_fireball_shoot": { "start": 1.0, "end": 1.5, "loop": false },
    "sfx_explosion_small":     { "start": 2.0,  "end": 2.8,  "loop": false },
    "sfx_explosion_large":     { "start": 3.0,  "end": 4.2,  "loop": false },
    "sfx_grill_sizzle":        { "start": 5.0,  "end": 7.0,  "loop": true  },
    "sfx_fire_loop":           { "start": 8.0,  "end": 11.0, "loop": true  }
  }
}
```

**Audio-Sprite erstellen mit ffmpeg:**
```bash
# Einzelne SFX-Dateien normalisieren und konkatenieren
ffmpeg -i sfx_attack_tongs.wav -af "loudnorm" -ar 44100 -ac 1 tongs_norm.wav
# ... alle normalisieren
# Dann zusammenführen:
ffmpeg -i "concat:tongs_norm.wav|miss_norm.wav|fireball_norm.wav|..." \
  -c:a libmp3lame -q:a 4 sfx.mp3
```

**Tool-Empfehlung:** [audiosprite](https://github.com/tonistiigi/audiosprite) (npm) — automatisiert das Zusammenfügen und generiert das JSON.

```bash
pnpm add -D audiosprite
npx audiosprite --format howler2 --output public/assets/audio/sfx src/audio-raw/*.wav
```

---

## Phaser Audio-Integration

```typescript
// src/audio/AudioManager.ts

export class AudioManager {
  private static instance: AudioManager
  private scene!: Phaser.Scene
  private currentMusic: Phaser.Sound.BaseSound | null = null

  static getInstance(): AudioManager {
    if (!AudioManager.instance) AudioManager.instance = new AudioManager()
    return AudioManager.instance
  }

  init(scene: Phaser.Scene): void {
    this.scene = scene
  }

  playSFX(key: string, config?: Phaser.Types.Sound.SoundConfig): void {
    // key = z.B. 'sfx_attack_tongs' — aus dem Audio-Sprite
    this.scene.sound.playAudioSprite('sfx', key, config)
  }

  playMusic(key: string, fadeIn = true): void {
    if (this.currentMusic?.key === key) return

    if (this.currentMusic) {
      this.scene.tweens.add({
        targets: this.currentMusic,
        volume: 0,
        duration: 500,
        onComplete: () => this.currentMusic?.stop(),
      })
    }

    this.currentMusic = this.scene.sound.add(key, { loop: true, volume: 0 })
    this.currentMusic.play()

    if (fadeIn) {
      this.scene.tweens.add({
        targets: this.currentMusic,
        volume: this.getMusicVolume(),
        duration: 1000,
      })
    }
  }

  stopMusic(fadeOut = true): void {
    if (!this.currentMusic) return
    if (fadeOut) {
      this.scene.tweens.add({
        targets: this.currentMusic,
        volume: 0,
        duration: 800,
        onComplete: () => this.currentMusic?.stop(),
      })
    } else {
      this.currentMusic.stop()
    }
    this.currentMusic = null
  }

  setMusicVolume(value: number): void {
    if (this.currentMusic) {
      (this.currentMusic as Phaser.Sound.WebAudioSound).setVolume(value)
    }
  }

  setSFXVolume(value: number): void {
    // wird beim nächsten playSFX()-Aufruf als config übergeben
    // Volume-State lebt im SaveState
  }

  private getMusicVolume(): number {
    // aus SaveState laden — vereinfacht dargestellt
    return 0.7
  }
}
```

### Preload in PreloadScene:
```typescript
// src/scenes/PreloadScene.ts
preload(): void {
  // SFX als Audio-Sprite
  this.load.audioSprite('sfx', 
    'assets/audio/sfx.json',
    ['assets/audio/sfx.mp3', 'assets/audio/sfx.ogg']
  )
  // Musik einzeln (Phaser streamt Musik effizienter)
  this.load.audio('music_menu',   ['assets/audio/music_menu.mp3',   'assets/audio/music_menu.ogg'])
  this.load.audio('music_level1', ['assets/audio/music_level1.mp3', 'assets/audio/music_level1.ogg'])
  this.load.audio('music_level2', ['assets/audio/music_level2.mp3', 'assets/audio/music_level2.ogg'])
  this.load.audio('music_level3', ['assets/audio/music_level3.mp3', 'assets/audio/music_level3.ogg'])
  this.load.audio('music_boss',   ['assets/audio/music_boss.mp3',   'assets/audio/music_boss.ogg'])
}
```

---

## Audio-Workflow (Empfehlung)

```
1. Sound-Asset finden (freesound.org / kenney.nl / ZapSplat)
   └── Lizenz prüfen: CC0 → nutzen, CC-BY → in ATTRIBUTIONS.md eintragen

2. In Audacity bearbeiten:
   ├── Normalisieren (–3dB Peak)
   ├── Rauschen entfernen (Noise Reduction)
   ├── Trimmen (Start/Ende abschneiden)
   └── Als WAV exportieren (44.1kHz, Mono für SFX)

3. Mit ffmpeg in MP3 + OGG konvertieren
   └── MP3: -q:a 4 (gute Qualität, ~128kbps)
   └── OGG: -q:a 5

4. In src/audio-raw/ ablegen
   └── audiosprite neu generieren (pnpm build:audio)

5. ATTRIBUTIONS.md aktualisieren
```

**npm Script:**
```json
{
  "scripts": {
    "build:audio": "audiosprite --format howler2 --output public/assets/audio/sfx src/audio-raw/sfx/*.wav"
  }
}
```

---

## Mobile-spezifische Audio-Hinweise

### Web Audio Context auf Mobile
Mobile Browser (Safari/iOS, Chrome/Android) blockieren Audio bis zur ersten User-Interaktion. Phaser handelt das automatisch über den `AudioContext unlock` — **kein extra Code nötig**.

### Android-spezifisch (Capacitor)
```typescript
// Beim App-Resume (Capacitor App-Lifecycle): Audio-Context resumten
import { App } from '@capacitor/app'

App.addListener('resume', () => {
  if (this.scene.sound.context?.state === 'suspended') {
    this.scene.sound.context.resume()
  }
})
```

### Dateigrößen-Ziele
| Asset-Typ | Ziel-Größe |
|-----------|------------|
| sfx.mp3 (alle ~35 SFX) | < 2MB |
| Einzelner Musik-Track | < 5MB |
| Gesamt Audio | < 25MB |

---

## ATTRIBUTIONS.md (Vorlage)

Dieser Abschnitt wird in `docs/ATTRIBUTIONS.md` gepflegt — jeden verwendeten Asset eintragen.

```markdown
# GrillForce — Asset Attributions

## Sound Effects

| Asset | Quelle | Autor | Lizenz | URL |
|-------|--------|-------|--------|-----|
| sfx_jump | kenney.nl Impact Sounds | Kenney | CC0 | kenney.nl/assets/impact-sounds |
| sfx_explosion_large | freesound.org #123456 | username | CC0 | freesound.org/s/123456 |
| sfx_grill_sizzle | ZapSplat | ZapSplat | ZapSplat Free (Attribution) | zapsplat.com |

## Musik

| Track | Quelle | Autor | Lizenz | URL |
|-------|--------|-------|--------|-----|
| music_level1 | OpenGameArt | Composer Name | CC-BY 3.0 | opengameart.org/... |
```
