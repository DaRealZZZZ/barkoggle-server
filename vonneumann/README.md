# Der Von-Neumann-Rechner – interaktive Lern-Website

Referat von **Serge, Marc & Johannes** (Thema 2: Von-Neumann-Rechner, Buch S. 128–129).

Die Website sieht aus wie ein 3D-Cartoon-Monitor („Neumann-O-Mat 45“). Nur wer den
**Zugangscode** kennt, kommt hinein – der Code wird auf dem Server geprüft und steht
nirgends im Quelltext.

## Inhalt (ca. 15 Minuten)

| Kapitel | Folien | Wer |
|---|---|---|
| ⌂ Menü | Maskottchen „Chippy“ + Kapitelauswahl | – |
| 1 Die Neuerung | Vorher (Jacquard, Kabel, 1945) · **Mini-Spiel Kabel vs. Speicher** · Die Neuerung auf einen Blick | Serge |
| 2 Bedeutung | Zeitstrahl 1805 → heute · Warum so wichtig? + Geräte-Karten · **Flaschenhals-Animation** (Cache/Harvard) | Marc |
| 3 Aufbau & Arbeitsweise | Aufbau-Diagramm mit **EVA-Animation** · Befehlsteil/Adressteil (Bits anklicken) · Steuerwerk & Rechenwerk · **Simulator** (LAD/ADD/SPE …, Protokoll) | Johannes |
| 4 Quiz | 10 Fragen mit Punkten & Konfetti, Quellen | alle |

**Bedienung beim Vortrag:** Pfeiltasten **← →** (oder die Knöpfe unten am Monitor).
Auf manchen Folien deckt **→** zuerst schrittweise Inhalte auf (z. B. die Karten, den Zeitstrahl).
Der rote Power-Knopf meldet ab.

## Online stellen mit Vercel (kostenlos)

1. Auf [vercel.com](https://vercel.com) mit GitHub einloggen → **Add New… → Project** → dieses Repository importieren.
2. **Root Directory:** `vonneumann` auswählen. Framework Preset: **Other**. Build-Einstellungen leer lassen.
3. Unter **Environment Variables** eintragen:
   - `ACCESS_CODE` = euer 4-stelliger Code (z. B. `4711`) – **unbedingt ändern**, sonst gilt `1945`!
   - optional `SESSION_SECRET` = irgendein langer, zufälliger Text
4. **Deploy** klicken. Danach unter **Settings → Domains** eure eigene Domain hinzufügen.

Code ändern: Variable in Vercel ändern und neu deployen – alle sind dann automatisch ausgeloggt.

## Lokal testen

```
cd vonneumann
node dev-server.js
```
Dann http://localhost:3000 öffnen (Code: `1945` bzw. euer `ACCESS_CODE`).

## Aufbau der Dateien

```
vonneumann/
  public/index.html   Startseite mit Code-Eingabe (öffentlich)
  private/app.*       die eigentliche Website (nur mit gültigem Login)
  api/login.js        prüft den Code, setzt ein sicheres Cookie
  api/app.js          liefert die geschützten Dateien nur mit Cookie aus
  api/logout.js       abmelden
  dev-server.js       lokaler Testserver
```

## Hinweise zum Simulator

Befehlssatz (4-Bit-Befehlsteil + 4-Bit-Adressteil, Zeilen 00–15). LAD, ADD und SPR haben dieselben
Codes wie im Buch (0101, 1001, 0100):

`0000 HLT` · `0001 EIN` · `0010 AUS` · `0100 SPR` (Sprung) · `0101 LAD` · `0110 SPE` (speichern) ·
`0111 SPN` (springe, wenn Akku = 0) · `1001 ADD` · `1010 SUB`
