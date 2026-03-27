# GrillForce — Level Design Guide

Workflow, Tools und Asset-Quellen für das Level-Design mit Tiled Map Editor.

---

## Tool: Tiled Map Editor

**Download:** https://www.mapeditor.org/ (kostenlos, Open Source, Win/Mac/Linux)

Tiled ist der Standard-Level-Editor für Phaser-Projekte. Er exportiert direkt als `.json` — Phaser lädt das nativ ohne Konvertierung.

### Tiled installieren und Projekt öffnen

1. Tiled herunterladen und installieren
2. Tiled öffnen → **File → Open** → `public/assets/tilemaps/level1.json` wählen
3. Tiled fragt nach dem Tileset-Pfad — Kenney-PNG manuell verknüpfen:
   - Im Tilesets-Panel unten rechts: kleines Ordner-Icon klicken
   - Pfad setzen auf: `public/assets/tilesets/kenney-platformer-tiles.png`

### Tileset-Einstellungen in Tiled (Kenney New Platformer Pack)

| Einstellung | Wert |
|-------------|------|
| Tile width | 64 |
| Tile height | 64 |
| Spacing | 1 |
| Margin | 0 |

> **Warum 64×64?** Das Kenney-Spritesheet hat 64×64px Tiles. Phaser skaliert den Layer auf `0.25`, sodass alles im 16×16px-Physik-Grid bleibt (`64 × 0.25 = 16px`).

### Layer-Struktur (zwingend einhalten)

| Layer-Name | Typ | Zweck |
|------------|-----|-------|
| `ground` | Tile Layer | Boden, Wände — hat Kollision |
| `platforms` | Tile Layer | Schwebende Plattformen — hat Kollision |
| `decoration` | Tile Layer | Props, BBQ-Deko — **keine Kollision** (optional) |
| `spawns` | Object Layer | Spawn-Punkte für Spieler und Gegner (geplant) |

> Layer-Namen exakt so schreiben — `GameScene.ts` lädt sie per Name (`map.createLayer("ground", ...)`).

### Wichtige Tile-IDs (Kenney New Platformer Pack)

Die IDs sind 1-basiert (Tiled-Standard). Phaser bekommt sie unverändert.

| Tile | ID | Verwendung |
|------|----|------------|
| Grass Block (oben) | 167 | Boden-Oberfläche |
| Terrain Center | 171 | Boden-Füllung (unter Oberfläche) |
| Platform Left | 182 | Linkes Ende einer Plattform |
| Platform Middle | 183 | Mitte einer Plattform |
| Platform Right | 186 | Rechtes Ende einer Plattform |

> Die vollständige Tile-Map (alle 314 Tiles) ist im Kenney-Pack als `Spritesheet PNG` + Referenz-Bild enthalten: `public/assets/tilesets/kenney_platformer/`

### Exportieren

Nach dem Editieren:
- **File → Save** (überschreibt `level1.json` direkt)
- Kein separater Export nötig — Tiled speichert im Phaser-kompatiblen JSON-Format
- Danach `pnpm dev` neu starten (Vite watched die JSON-Datei)

---

## Tileset-Quellen (CC0)

Alle Assets müssen **CC0** (Public Domain) oder vergleichbar frei nutzbar sein — kein Attribution-Zwang, kommerziell OK.

### Bereits im Projekt

| Asset | Quelle | Lizenz | Pfad |
|-------|--------|--------|------|
| Kenney New Platformer Pack | https://kenney.nl/assets/new-platformer-pack | CC0 | `public/assets/tilesets/kenney-platformer-tiles.png` |

### Empfohlene weitere Quellen

#### Kenney.nl — beste Adresse für CC0 Game Assets

Alle Kenney-Assets sind CC0. Für GrillForce interessant:

| Pack | URL | Inhalt |
|------|-----|--------|
| Kenney Industrial Pack | https://kenney.nl/assets/industrial-pack | Metall, Rohre, Fabrik — gut für Level 3 "Großküche" |
| Kenney Roguelike/RPG Pack | https://kenney.nl/assets/roguelike-rpg-pack | Innenräume, Kisten, Items |
| Kenney Pixel Platform Pack | https://kenney.nl/assets/pixel-platformer | Moderner Pixel-Stil, verschiedene Biome |
| Kenney UI Pack | https://kenney.nl/assets/ui-pack | Buttons, Panels für HUD/Menü |

> Kenney hat über 100 Asset-Packs — alle CC0, alle direkt downloadbar ohne Account.

#### itch.io — Free Game Assets (CC0 gefiltert)

Auf https://itch.io/game-assets/free unter Tag `cc0` oder `public-domain` filtern.

| Asset | URL | Inhalt |
|-------|-----|--------|
| 0x72 Dungeon Tileset | https://0x72.itch.io/dungeontileset-ii | 16×16 Dungeon — gut für Metzger-Festung |
| LPC Terrain | https://opengameart.org/content/lpc-terrain | Outdoor-Tiles, Gras, Stein |
| RPG Urban Pack | https://merchant-shade.itch.io/ | Straßen, Vorstadt — Level 1 Suburban BBQ |

#### OpenGameArt.org

https://opengameart.org — auf Lizenz `CC0` filtern (immer prüfen, einige sind CC-BY).

| Asset | URL |
|-------|-----|
| Platformer Art Complete Pack | https://opengameart.org/content/platformer-art-complete-pack |
| Free Platform Game Assets | https://opengameart.org/content/free-platform-game-assets |

---

## Tileset hinzufügen (Workflow)

Wenn ein neues Tileset-PNG ins Projekt kommt:

1. PNG nach `public/assets/tilesets/<name>.png` kopieren
2. In `PreloadScene.ts` laden:
   ```ts
   this.load.image("mein-tileset", "assets/tilesets/mein-tileset.png");
   // oder als Spritesheet wenn Tiled es als Tileset nutzt:
   this.load.spritesheet("mein-tileset", "assets/tilesets/mein-tileset.png", {
     frameWidth: 16,
     frameHeight: 16,
   });
   ```
3. In `GameScene.ts` → `buildTiledLevel()` → `map.addTilesetImage("mein-tileset", "mein-tileset", 16, 16, 0, 0)` ergänzen
4. In Tiled: Neues Tileset anlegen und dem Level-JSON hinzufügen

> Tile-Größe immer prüfen: Kenney = 64×64, die meisten anderen Packs = 16×16. Bei 16×16-Tilesets entfällt der `TILE_SCALE = 0.25` Hack — dann direkt 1:1 nutzen.

---

## Bekannte Gotchas

**Tiled `.tsj`-Dateien funktionieren nicht in Phaser**
Phaser kann externe `.tsj`-Tileset-Dateien nicht auflösen. Das Tileset muss entweder:
- Direkt im `level.json` eingebettet sein (Tiled: *Embed in map*), oder
- Per `addTilesetImage()` in Phaser manuell verknüpft werden (unser Ansatz)

In Tiled beim Speichern: **Tileset → Properties → Embed in map** aktivieren, falls Probleme auftreten.

**Tile-IDs sind 1-basiert in Tiled, 0 = leer**
Tile ID `0` bedeutet "kein Tile" — das ist korrekt so. `setCollisionByExclusion([-1, 0])` in Phaser ignoriert leere Tiles.

**Layer-Scale bei 64×64-Tilesets**
`GameScene.ts` setzt `groundLayer.setScale(0.25)` — das bringt 64px Tiles auf 16px. Wenn ein anderes Tileset mit 16×16px genutzt wird, diesen Scale auf `1` setzen oder weglassen.
