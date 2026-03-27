# GrillForce — Tech-Stack

Alle Technologie-Entscheidungen mit Begründung, Alternativen und bekannten Tradeoffs.

---

## Core

### Phaser 3
**Rolle:** Game-Engine  
**Version:** `^3.88` (aktuell stable)  
**Warum:**
- Bewährteste 2D-Web-Game-Engine, riesige Community
- Arcade Physics ist perfekt für Side-Scroller (schnell, mobile-freundlich)
- Eingebauter Tilemap-Support (Tiled-Format)
- Szenen-System ermöglicht saubere Trennung (Game / UI / Menu parallel)
- Texture Atlases, Particle-System, Audio-Sprites — alles built-in

**Alternativen die verworfen wurden:**

| Alternative | Warum nicht |
|-------------|-------------|
| PixiJS | Reine Render-Engine — kein Physics, kein Scene-System, zu viel Eigenarbeit |
| Godot (Export) | HTML5-Export hat Performance-Issues, Android-Export umständlicher als Capacitor |
| Unity WebGL | Zu schwer, WebGL-Bundle riesig, schlechte Mobile-Performance |
| Phaser 4 (Alpha) | Noch nicht production-ready, API instabil |

**Bekannte Tradeoffs:**
- Phaser 3 Bundle-Size: ~1MB (unkomprimiert) — akzeptabel
- Kein Tree-Shaking out-of-the-box — nur was man braucht importieren

---

### TypeScript
**Rolle:** Typsicherheit, Entwickler-Ergonomie  
**Config:** `strict: true` — keine Ausnahmen  
**Warum:**
- Refactoring ohne Angst — Typen fangen Fehler früh ab
- Besonders wichtig bei ECS: Komponenten-Typen, Hero-Definitionen
- Phaser 3 hat hervorragende TS-Typen (`@types/phaser`)

**Tradeoffs:**
- Etwas mehr Boilerplate bei Interface-Definitionen
- `strict: true` nervt anfangs — zahlt sich nach Woche 2 aus

---

### Vite
**Rolle:** Build-Tool, Dev-Server  
**Version:** `^6.x`  
**Warum:**
- Blitzschneller Dev-Server (ESM, kein Bundle während Entwicklung)
- Schneller Production-Build (Rollup intern)
- HMR funktioniert auch mit Phaser (Canvas wird neu gezeichnet)
- Zero-Config für TypeScript

**Alternativen:**

| Alternative | Warum nicht |
|-------------|-------------|
| Webpack | Deutlich langsamer, komplexere Config |
| Parcel | Weniger Control, Phaser-Kompatibilität wackelig |
| esbuild | Kein vollständiges Build-System, fehlende Features |

---

### Capacitor
**Rolle:** Web → Android (und iOS, falls gewünscht) Bridge  
**Version:** `^7.x`  
**Warum:**
- Phaser läuft im WebView — Capacitor stellt native APIs bereit (Haptics, Preferences, etc.)
- Kein nativer Android-Code nötig
- Einfacheres Update-Flow als Cordova
- `@capacitor/preferences` für persistenten Storage auf Android

**Relevante Plugins:**
```
@capacitor/preferences    # SaveState auf Android
@capacitor/haptics        # Vibration bei Treffern/Explosionen
@capacitor/app            # App-Lifecycle (Pause/Resume)
@capacitor/status-bar     # Statusbar ausblenden (Immersive Mode)
```

**Tradeoffs:**
- WebView-Performance ist nicht nativer Code — daher Texture Atlases und Audio-Sprites Pflicht
- Android Studio muss installiert sein für APK-Builds
- Capacitor-Version einfrieren und nicht leichtfertig updaten

---

## Paketmanager & Monorepo

### pnpm
**Rolle:** Paketmanager  
**Warum pnpm statt npm:**
- **Kein Phantom-Dependency-Problem:** pnpm erlaubt nur explizit deklarierte Dependencies zu importieren — verhindert stille Bugs wenn eine transitive Dep zufällig verfügbar ist
- **Disk-Space:** Content-addressable Store mit Hard-Links — `node_modules` ist drastisch kleiner
- **Geschwindigkeit:** Parallele Installs, deutlich schneller als npm
- **Capacitor-kompatibel:** Funktioniert out-of-the-box

```bash
# Einrichten
npm install -g pnpm
pnpm install          # statt npm install
pnpm add phaser       # statt npm install phaser
pnpm run dev          # statt npm run dev
```

**Lockfile:** `pnpm-lock.yaml` (ins Repo committen, nie ignorieren)

### Nx / Monorepo — bewusst NICHT verwendet

**Entscheidung: Kein Monorepo.**

Nx wäre sinnvoll bei:
- Mehreren Apps + shared Libraries (`game`, `backend`, `shared-types`)
- Team mit mehreren Entwicklern
- Inkrementellen Builds über viele Packages

GrillForce ist eine einzelne App. Capacitor übernimmt die Plattform-Trennung (kein separates Android-Package). Das Backend in M9 ist Supabase — kein eigener Code, der ein Package bräuchte.

Nx-Overhead wäre: `nx.json`, `project.json`, `workspace.json`, komplexere CI-Config — für null Mehrwert.

**Falls M9 doch einen echten Backend-Service erfordert:** Das Repo lässt sich jederzeit in ein pnpm-Workspace-Monorepo umwandeln — ohne Nx, einfach mit `pnpm-workspace.yaml`. YAGNI bis dahin.

---

## Tooling

### ESLint + Prettier
**Warum:** Konsistenter Code-Style, automatisch durchgesetzt.

```jsonc
// eslint.config.js — wichtige Regeln
{
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "no-console": "warn"
  }
}
```

### Tiled Map Editor
**Rolle:** Level-Design, Tilemap-Erstellung  
**Version:** 1.x (stable)  
**Warum:** Standard-Tool für Phaser-Tilemaps, exportiert JSON direkt, kostenlos/open-source.

---

## Asset-Pipeline

### Sprites & Tilesets
- **Format:** PNG Sprite-Sheets + JSON-Atlas (TexturePacker-Format)
- **Tile-Größe:** 16x16px — einheitlich, nie mischen
- **Tool:** Aseprite (Pixel-Art-Editor, ~20€, Pflicht für dieses Projekt)
- **Export:** Sprite-Sheet PNG + JSON direkt aus Aseprite

### Audio
- **Format:** MP3 (Hauptformat) + OGG (Fallback für Browser ohne MP3)
- **Technik:** Audio-Sprites — alle ~35 SFX in einer Datei, JSON-Map mit Timings
- **Tool:** Audacity (kostenlos) für Bearbeitung, ffmpeg für Konvertierung, `audiosprite` (npm) für Bündelung
- **Vollständige Quellen & Inventar:** [`AUDIO-GUIDE.md`](./AUDIO-GUIDE.md)

### Tilemaps
- **Format:** Tiled JSON (`.json`, nicht `.tmx` — Phaser liest JSON direkt)
- **Layer-Konvention:**
  - `ground` — begehbare Plattformen (Collision)
  - `background` — dekorativ, keine Collision
  - `foreground` — vor dem Spieler gezeichnet
  - `objects` — Spawn-Punkte, Trigger, Checkpoints

---

## Libraries (npm)

| Package | Zweck | Alternativ zu |
|---------|-------|---------------|
| `phaser` | Game Engine | — |
| `@capacitor/core` | Native Bridge | — |
| `@capacitor/preferences` | Persistenter Storage Android | AsyncStorage |
| `@capacitor/haptics` | Vibration | — |
| `phaser3-rex-plugins` | VirtualJoystick, UI-Komponenten | Selbst bauen |

**Bewusst NICHT verwendet:**

| Package | Warum nicht |
|---------|-------------|
| bitECS / miniplex | Overkill für diesen Scope, eigenes ECS reicht |
| React / Vue | Kein DOM-UI im Game, Phaser-Szenen machen die UI |
| Socket.io | Erst in M9 (optional), dann Supabase Realtime |
| Howler.js | Phaser hat eigenes Audio-System, doppelt wäre Overhead |

---

## Backend (ab M9, optional)

### Supabase
**Rolle:** Backend-as-a-Service für Online-Highscores (optional)  
**Warum:**
- Free Tier großzügig (500MB DB, 2GB Transfer)
- PostgreSQL mit Row Level Security (RLS)
- Kein eigener Server nötig
- TypeScript SDK

**Schema (M9):**
```sql
CREATE TABLE highscores (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nickname text NOT NULL,
  score integer NOT NULL,
  level_id text NOT NULL,
  created_at timestamptz DEFAULT now()
);
-- RLS: nur INSERT und SELECT erlaubt (kein Update/Delete)
ALTER TABLE highscores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can insert" ON highscores FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anyone can read" ON highscores FOR SELECT TO anon USING (true);
```

---

## CI/CD

### GitHub Actions

**`ci.yml`** — bei jedem PR:
```yaml
- uses: actions/setup-node@v4
  with: { node-version: '22' }
- uses: pnpm/action-setup@v4
  with: { version: 9 }
- run: pnpm install --frozen-lockfile
- run: pnpm lint
- run: pnpm exec tsc --noEmit
- run: pnpm build
```

**`android.yml`** — bei Push auf `main`:
```yaml
- uses: pnpm/action-setup@v4
  with: { version: 9 }
- run: pnpm install --frozen-lockfile
- run: pnpm build              # Vite → /dist
- run: pnpm exec cap sync      # dist → android/assets/
- run: ./gradlew assembleRelease
- uses: actions/upload-artifact@v4
  with: { path: android/app/build/outputs/apk/release/*.apk }
```

---

## Level-Design-Tools

### Tiled Map Editor
**Rolle:** Level-Editor  
**Download:** https://www.mapeditor.org/ (kostenlos, Open Source)  
**Warum:**
- Phaser versteht das Tiled-JSON-Format nativ
- Visuelles Platzieren von Tiles statt JSON-Zahlen editieren
- Layer-System (ground / platforms / decoration / spawns)
- Objekt-Layer für Spawn-Punkte und Trigger-Zonen

**Alternativen:**

| Alternative | Warum nicht |
|-------------|-------------|
| LDtk | Modernere UX, aber kein nativer Phaser-Support — extra Loader nötig |
| Eigener Editor | Scope Creep — Tiled ist production-ready und kostenlos |

**Workflow:** Datei direkt in `public/assets/tilemaps/` speichern → Vite picked Changes automatisch auf.  
**Details:** `docs/LEVEL-DESIGN.md`

---

## Versionierungsstrategie

- **Phaser, Capacitor:** Pinnen auf Minor-Version — keine automatischen Updates
- **Vite, TypeScript:** Kann öfter updaten — weniger Breaking Changes
- **Capacitor-Plugins:** Immer gleiche Version wie `@capacitor/core` — Mismatch bricht den Build

```jsonc
// package.json — so NICHT:
{ "phaser": "^3.88.0" }  // ^ erlaubt Minor-Updates → kann breaking sein

// So besser:
{ "phaser": "3.88.0" }   // exakte Version, bewusst updaten
```
