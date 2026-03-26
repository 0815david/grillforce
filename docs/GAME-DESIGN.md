# GrillForce — Game Design Document (GDD)

Ein BroForce-inspirierter BBQ-Side-Scroller. Chaotisch. Explosiv. Fleischig.

---

## Elevator Pitch

> Du bist ein Grillheld. Deine Feinde sind lebendige Fleischprodukte, Würstchen-Zombies und wahnsinnige Metzger. Wenn du stirbst, übernimmt ein anderer Grillheld. Niemand lässt den Grill ausgehen.

---

## Core-Gameplay-Loop

```
Spieler betritt Level
  → Kämpft sich von links nach rechts durch
  → Aktiviert Checkpoints (Grillstationen)
  → Stirbt → zufälliger anderer Held spawnt am letzten Checkpoint
  → Erreicht Level-Ende → Boss
  → Boss besiegt → BBQ-Rating + nächstes Level
```

**Was macht es spaßig?**
- Jeder Held fühlt sich anders an — Waffenwechsel durch Tod ist Mechanik, nicht Strafe
- Explosionen lösen Kettenreaktionen aus
- Destructible Environment belohnt kreatives Spielen
- BBQ-Rating motiviert Wiederholung

---

## Spielmechaniken

### Bewegung
| Aktion | Keyboard | Touch |
|--------|----------|-------|
| Laufen | A/D oder ← → | Virtual Joystick |
| Springen | W oder Space oder ↑ | Jump-Button |
| Ducken | S oder ↓ | Joystick runter |
| Angriff 1 (Primär) | J oder Z | Attack-Button |
| Angriff 2 (Spezial) | K oder X | Special-Button |

### Physik-Verhalten
- **Coyote Time:** 100ms — Spieler kann noch springen kurz nachdem er eine Plattform verlassen hat
- **Jump Buffer:** 150ms — Sprung-Input wird gepuffert wenn kurz vor der Landung gedrückt
- **One-Way-Platforms:** Von unten durchspringbar, von oben begehbar
- **Invincibility Frames:** 1.5 Sekunden nach Treffer unverwundbar

### Heldenwechsel-Mechanik
Wenn ein Held stirbt:
1. Kurze Death-Animation (0.5s)
2. Zufälliger freigschalteter Held aus dem Pool wird ausgewählt (letzter Held ausgeschlossen)
3. Held spawnt am letzten Checkpoint
4. Helden-Pool hat keinen Reset — wer stirbt kommt erst wieder dran wenn alle anderen auch dran waren (Round-Robin-ähnlich)

---

## Die Helden

### Der Grillmeister
**Von Anfang an verfügbar**

| | |
|---|---|
| **Waffe Primär** | Grillzange (Nahkampf, kurze Reichweite, schnell) |
| **Waffe Spezial** | Feuerball (Projektil, mittlere Reichweite, Feuer-DoT) |
| **Stats** | Ausgeglichen — mittlere HP, mittlere Geschwindigkeit |
| **Feeling** | Der Allrounder. Gut für Einsteiger. |
| **Design** | Älterer Mann, Grillschürze "Grill-König", Kochhaube, Zange in der Hand |
| **Farbe** | Rot + Orange |

**Spezial-Mechanik:** Feuerball hinterlässt Boden-Feuer für 2s — Feinde nehmen Schaden wenn sie drüberlaufen.

---

### Smokey Joe
**Freischaltbar:** Level 1 abgeschlossen

| | |
|---|---|
| **Waffe Primär** | Räucherpistole (Projektil, kurze Reichweite, betäubt kurz) |
| **Waffe Spezial** | Nebel-Bombe (AoE, Rauchbereich 3s, Feinde darin blind & verlangsamt) |
| **Stats** | Niedrige HP, hohe Geschwindigkeit |
| **Feeling** | Hit-and-Run. Utility. Nervt Bosse. |
| **Design** | Schlanker Typ, Cowboy-Hut, Räucherholz-Bandolier |
| **Farbe** | Grau + Beige |

**Spezial-Mechanik:** Im Nebel unsichtbar für Fernkampf-Gegner.

---

### Die Vegane Bedrohung
**Freischaltbar:** Level 2 abgeschlossen

| | |
|---|---|
| **Waffe Primär** | Gemüsespeer (Nahkampf, lange Reichweite, langsam) |
| **Waffe Spezial** | Tofu-Schild (Block-Stance, 2s, absorbiert Projektile) |
| **Stats** | Hohe HP, niedrige Geschwindigkeit |
| **Feeling** | Tank. Aggressive Frontalangriffe. |
| **Design** | Muskulöse Person, Grünkohl-Cape, Karotten-Helm |
| **Farbe** | Grün + Lila |

**Spezial-Mechanik:** Absorbierte Projektile laden Gemüsespeer auf — nächster Angriff macht 3x Schaden.

---

### Die BBQ-Baronin
**Freischaltbar:** Level 3 abgeschlossen

| | |
|---|---|
| **Waffe Primär** | Rotisserie-Lanze (Nahkampf + kurze Reichweite, mittlere Geschwindigkeit) |
| **Waffe Spezial** | Dreh-Angriff (360°-Spin, trifft alle in Nahbereich, kurze Cooldown) |
| **Stats** | Mittlere HP, hohe Geschwindigkeit |
| **Feeling** | Aggressiv, beweglich, Kombo-orientiert |
| **Design** | Elegante Frau in BBQ-Rüstung, goldene Lanze, Kronkorken-Krone |
| **Farbe** | Gold + Dunkelrot |

**Spezial-Mechanik:** Dreh-Angriff macht Feinde für 1s angreifbar (kein Invincibility Cooldown für Spieler-Damage).

---

## Die Gegner

### Würstchen-Zombie
| | |
|---|---|
| **Typ** | Nahkampf |
| **HP** | Niedrig |
| **Verhalten** | Patrouilliert, greift an sobald Spieler in Sichtweite |
| **Angriff** | Beißt (Nahkampf), kleiner Knockback |
| **Tod** | Platzt in Fleisch-Partikel |
| **Design** | Bierwurst mit Armen und Beinen, glasige Augen |

### Steak-Golem
| | |
|---|---|
| **Typ** | Tank, Nahkampf |
| **HP** | Hoch |
| **Verhalten** | Langsam, blockt Projektile frontal mit Knochenarm-Schild |
| **Angriff** | Stampfer (AoE, Schockwelle am Boden) |
| **Schwäche** | Rücken ungeschützt, anfällig für Feuer-Schaden |
| **Design** | Riesiges Steak mit Knochen-Armen |

### Chicken-Bomber
| | |
|---|---|
| **Typ** | Kamikaze |
| **HP** | Sehr niedrig |
| **Verhalten** | Rennt auf Spieler zu, explodiert auf Kontakt oder bei Tod |
| **Angriff** | Explosion (AoE, kann Gasflaschen in der Nähe triggern) |
| **Konter** | Aus Distanz abschießen bevor er nah kommt |
| **Design** | Paniertes Hühnchen mit Bombenzünder |

### Grillmeister-Rival
| | |
|---|---|
| **Typ** | Fernkampf, reaktiv |
| **HP** | Mittel |
| **Verhalten** | Hält Abstand, duckt sich bei Projektilen, schießt zurück |
| **Angriff** | Grillzangen-Projektil (mittlerer Schaden) |
| **KI** | Weicht aus wenn Spieler schießt, zielt voraus |
| **Design** | Klone des Grillmeisters mit roter Schürze |

### Kebab-Drohne
| | |
|---|---|
| **Typ** | Aerial, Fernkampf |
| **HP** | Niedrig |
| **Verhalten** | Schwebt auf Spieler-Höhe + Offset, lässt Spieß fallen |
| **Angriff** | Fallender Döner-Spieß (vertikal) |
| **Gefahr** | Blockiert Plattform-Zugang von oben |
| **Design** | Fliegender Döner mit Propeller-Ohren |

---

## Die Bosse

### Boss 1: "Der Nachbar"
**Zone:** Level 1 — Suburban BBQ  
**Lore:** Dein Nachbar hat genug von deiner lauten Grillerei. Er greift zurück.

**Phase 1 (100%–50% HP):**
- Gartenschlauch (Wasserstrahl horizontal, schiebt Spieler zurück)
- Wirft Blumentöpfe (Projektile, fallend)
- KI: Läuft hin und her, Gartenschlauch sweept

**Phase 2 (50%–0% HP):**
- Steigt auf Rasenmäher
- Schnellere Bewegung
- Rasenmäher-Dash (horizontal, quer durch Arena)
- Lässt Grasschnipsel-Partikel zurück (Boden-Hazard kurz)

**Arena:** Typischer Suburban-Hinterhof, Zaun als Wände, Trampolin als One-Way-Platform

---

### Boss 2: "The Butcher King"
**Zone:** Level 2 — Metzger-Festung  
**Lore:** König der Metzger. Hat nie verloren. Heute verliert er.

**Phase 1 (100%–60% HP):**
- Riesige Fleischaxt (Nahkampf-Slam, AoE)
- Wirft Fleischstücke als Projektile

**Phase 2 (60%–30% HP):**
- Schockwelle nach Axt-Slam (trifft durch Plattformen)
- Ruft 2 Würstchen-Zombies als Minions

**Phase 3 (30%–0% HP):**
- Rasend (schneller, mehr Schaden)
- Minions spawnen dauerhaft alle 10s

**Arena:** Metzger-Laden-Backstage, Fleisch hängt als Plattformen, Blutlachen als Boden-Hazard

---

### Boss 3: "Mega-Smoker 3000"
**Zone:** Level 3 — Die Großküche  
**Lore:** Automatisierter BBQ-Roboter. Gebaut um zu grillen. Grilliert jetzt Spieler.

**Phase 1 (100%–70% HP):**
- Flammenwerfer-Arm (Feuer-Strahl, horizontal sweep)
- Rauch-Bomben (AoE, verhüllt Sicht kurz)

**Phase 2 (70%–40% HP):**
- Aktiviert Konveyor-Belts in Arena (schiebt Spieler)
- Laser-Targeting (rotes Fadenkreuz, Verzögerung, dann Schuss)

**Phase 3 (40%–0% HP):**
- Überhitzt (visual: rot glühend)
- Alle Angriffe beschleunigt
- Explosive Dämpfe (Boden-Hazard wechselt Position)
- Schutzklappe fällt ab — Schwachpunkt sichtbar (2x Schaden auf Kern)

**Arena:** Großküche mit Konveyor-Belts, Dampf-Geysiren als Plattform-Hazard, Gasflaschen an Wänden

---

## BBQ-Rating System

Nach jedem abgeschlossenen Level:

| Rating | Icon | Bedingungen |
|--------|------|-------------|
| **Well Done** | Perfektes Steak | Unter Zeitlimit, weniger als 3 Tode |
| **Medium** | Mittleres Steak | Unter Zeitlimit ODER unter 3 Tode |
| **Rare** | Rohes Steak | Alles andere — aber immerhin durchgekommen |

**Zeitlimits (Richtwerte — angepasst nach Playtesting):**
- Level 1: 8 Minuten
- Level 2: 10 Minuten
- Level 3: 12 Minuten

Das Rating wird im SaveState gespeichert. BBQ-Rating-Übersicht im Hauptmenü zeigt alle Level.

---

## Achievement-Liste (vollständig)

| ID | Name | Beschreibung | Trigger |
|----|------|--------------|---------|
| `first-blood` | Erster Bluttropfen vom Grill | Ersten Feind getötet | `enemy:killed` (count = 1) |
| `bbq-master` | BBQ-Meister | Level mit "Well Done" abgeschlossen | `level:completed` mit Rating = well-done |
| `smoke-and-mirrors` | Rauch und Spiegel | Mit Smokey Joe 10 Feinde durch Nebel betäubt | Smokey-Joe Nebel-Treffer × 10 |
| `vegan-rage` | Vegane Wut | Mit Veganer Bedrohung 50 Feinde besiegt | Hero-Kill-Counter vegane-bedrohung ≥ 50 |
| `on-a-roll` | Am Laufen | 5 Kills ohne einen einzigen Treffer zu kassieren | Kill-Streak ohne Damage |
| `kaboom` | Kaboom! | Gasflaschen-Explosion löst Kettenreaktion aus | `explosion:chain` Event |
| `full-roster` | Die ganze Mannschaft | Alle 4 Helden freigeschaltet | `hero:unlocked` (4. Held) |
| `grillmaster-legend` | Grillmeister-Legende | Alle Level mit "Well Done" bewertet | Alle BBQ-Ratings = well-done |
| `no-hero-left-behind` | Kein Held zurückgelassen | Spiel komplett ohne Tod beendet | Kein `hero:died` Event während Kampagne |
| `bbq-tourist` | BBQ-Tourist | Alle 3 Zonen besucht | Level 1 + 2 + 3 started |
| `neighbor-slayer` | Nachbarschaftsfrieden | "Der Nachbar" besiegt | `boss:defeated` mit id = nachbar |
| `butcher-buster` | Metzger-Schreck | "The Butcher King" besiegt | `boss:defeated` mit id = butcher-king |
| `smoker-destroyer` | Maschinenstürmer | "Mega-Smoker 3000" besiegt | `boss:defeated` mit id = mega-smoker |
| `all-bosses` | Grillkönig | Alle 3 Bosse besiegt | Alle drei boss-defeated Events |
| `kill-counter-100` | Hundert Würstchen | 100 Feinde insgesamt getötet | `stats.totalKills` ≥ 100 |
| `kill-counter-500` | Fabrikausschuss | 500 Feinde insgesamt getötet | `stats.totalKills` ≥ 500 |
| `speed-griller` | Schnellgriller | Level 1 in unter 3 Minuten | Level-1-Zeit < 180s |

---

## Art Direction

### Farbpalette
Inspiriert von Lospec "Grunge" und Sommernachmittag-Ästhetik.

| Farbe | Hex | Verwendung |
|-------|-----|------------|
| Grill-Orange | `#E8632A` | Primär-Akzent, Feuer, Helden-Highlights |
| Rauch-Grau | `#6B6B6B` | Hintergründe, Smoke-Effekte |
| BBQ-Braun | `#8B4513` | Holz, Grill, Boden |
| Gras-Grün | `#4A7C59` | Garten-Level, Vegetation |
| Blut-Rot | `#CC2222` | Gegner-Akzent, Gesundheitsbalken |
| Crème | `#F5E6D0` | Haut-Töne, UI-Hintergrund |
| Nacht-Blau | `#1A1A2E` | Nachtstücke, UI-Overlay |
| Highlight-Gelb | `#FFD700` | Achievements, Boss-Highlights, Gold |

**Regel:** Maximal 32 Farben im Tileset gleichzeitig. Palette ist bindend — keine Abweichungen.

### Pixel-Art-Stil
- Tile-Größe: **16x16px** — einheitlich, nie mischen
- Anti-Aliasing: **aus** — immer `pixelArt: true` in Phaser-Config
- Sprites: **16x16** für Normale Gegner, **32x32** für Helden und große Gegner, **48x48–64x64** für Bosse
- Outline-Style: Dunkle 1px-Outline für Hauptcharaktere, kein Outline für Umgebung

### Animationen (Mindest-Set pro Charakter)
| Animation | Frames | FPS |
|-----------|--------|-----|
| Idle | 4 | 6 |
| Run | 6 | 12 |
| Jump (Aufstieg) | 2 | 8 |
| Jump (Abfall) | 2 | 8 |
| Land | 2 | 12 |
| Attack 1 | 4 | 12 |
| Attack 2 | 6 | 12 |
| Hurt | 2 | 8 |
| Death | 6 | 10 |

---

## Audio-Konzept

> Vollständige Dokumentation: [`AUDIO-GUIDE.md`](./AUDIO-GUIDE.md) — Quellen, Lizenzen, SFX-Inventar (35 Sounds), Musik-Tracks, Workflow, Phaser-Integration.

### Musik-Übersicht

| Track-ID | Name | Zone | BPM | Stimmung |
|----------|------|------|-----|---------|
| `music_menu` | "Welcome to the Grill" | Hauptmenü | 95 | Entspannt, Sommer-BBQ |
| `music_level1` | "Suburban Sizzle" | Level 1 | 118 | Rock, sunny, leicht funky |
| `music_level2` | "Butcher's Lair" | Level 2 | 138 | Harder Rock, düster |
| `music_level3` | "Kitchen Inferno" | Level 3 | 158 | Industrial Rock, hektisch |
| `music_boss` | "Final Grill" | Boss-Fights | 172 | Intensiv, Metal-Anklänge |
| `music_victory` | "Well Done!" | Level-Abschluss | — | Fanfare, komisch |
| `music_gameover` | "Rare..." | Game Over | — | Melancholisch-komisch |

### SFX-Kategorien (35 Sounds gesamt)
- Kampf & Waffen (9 SFX): Zangen-Schlag, Feuerball, Nebel, Speer, Schild, Dreh-Angriff
- Explosionen & Feuer (7 SFX): Klein/groß, Kettenreaktion, Feuer-Loop, Grill-Zischen, Gas
- Spieler-Bewegung (5 SFX): Schritte (2 Surfaces), Sprung, Landung, Dash
- Gesundheit & Schaden (7 SFX): Treffer, Tod (Spieler + Gegner + Boss), Invincibility
- UI & Spielzustand (8 SFX): Menü-Clicks, Achievement, Checkpoint, Level-Complete, Spawn, BBQ-Rating
- Umgebung & Bosse (5 SFX): Konveyor, Dampf, Boss-Intro, Phasenwechsel, Rasenmäher

### Primäre Asset-Quellen
- **kenney.nl** — CC0, kurierte Game-SFX-Packs (Interface, Impact, RPG Audio)
- **freesound.org** — CC0-gefiltert, Explosionen, Feuer, Umgebung
- **ZapSplat** — 160k+ Sounds, Food/Kitchen, Garden, Industrial
- **OpenGameArt.org** — CC0/CC-BY, Musik + SFX speziell für Games
- **Eric Matyas (soundimage.org)** — 3000+ kostenlose Game-Tracks, Action/Rock

---

## Level-Design-Prinzipien

1. **Tutorial ohne Tutorial:** Level 1 erklärt Mechaniken durch Level-Layout, nicht durch Text
2. **Linkslastiger Einstieg:** Erster Screen eines Levels ist immer sicher — Spieler orientiert sich
3. **Gasflaschen = Signal:** Gasflaschen signalisieren Explosions-Mechanik, stehen nie ohne Grund da
4. **Checkpoint-Abstand:** Maximal 90 Sekunden normales Spieltempo zwischen Checkpoints
5. **Vertikalität nimmt zu:** Level 1 flach, Level 2 vertikal, Level 3 Mischung mit Konveyor
6. **Feinde ankündigen:** Audiovisuelle Warnung (Schatten, Soundcue) kurz vor neuem Gegnertyp
7. **Story durch Umgebung:** Narrative ist im Level-Art verankert — Schilder, Fotos, Graffiti erzählen die Geschichte ohne Cutscene-Zwang
8. **Secrets belohnen Neugier:** Versteckte Räume und Retcon-Details für Spieler die langsam machen und hinschauen — kein Hinweis, kein Banner

## Level-Themen & Story-Kontext

| Level | Name | Konflikt | Atmosphäre |
|-------|------|----------|------------|
| 1 | Suburban BBQ | Nachbar Karl (Primus-Mitgründer) will den Grill aus bürokratischen Gründen stoppen | Sonnig, harmlos wirkend, Hinterhof-Idylle |
| 2 | Metzger-Festung | Metzgerzunft sichert Fleisch-Monopol — die Lehrlinge wussten es schon | Imposant, bedrohlich, mittelalterlich-industriell |
| 3 | Die Großküche | Primus Foods setzt Mega-Smoker 3000 ein — Großkonzern-Endgame | Steril, weiß, beunruhigend ordentlich |

> Vollständige Narrative, Cutscenes, Boss-Dialoge und Held-Death-Sprüche: [`STORY.md`](./STORY.md)  
> Versteckte Details, Retcon-Map, Geheim-Achievements: [`EASTER-EGGS.md`](./EASTER-EGGS.md)

---

## Out of Scope (bewusst nicht geplant)

| Feature | Grund |
|---------|-------|
| Multiplayer (Online-Koop) | M9 optional — zu komplex für Solo-MVP |
| Procedural Generation | Widerspricht handgemachtem Level-Design |
| Skill-Tree / Upgrades | Vereinfacht auf Helden-Freischalten — kein RPG-Element |
| Story / Dialoge | Definiert in `STORY.md` — Mini-Cutscenes als Textboxen, kein Voice-Over, kein Lokalisierungsaufwand |
| iOS-Release | Android + Web reicht für MVP — Apple Developer Account kostet 99$/Jahr |
| Controller-Support | Web + Mobile Touch ist Priorität, Controller in Post-Launch möglich |
