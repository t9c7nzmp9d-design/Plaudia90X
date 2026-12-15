# Plaudia90X

Persönliches Trainingstagebuch fürs Handy zum 90-Tage-Programm mit den eigenen DVDs.

- **Heute:** welcher Trainingstag, welches Workout und welche Disc(s) bereitliegen müssen
- **Logbuch:** Wiederholungen, links/rechts, Sekunden und Gewicht in kg; Schalter Hanteln/Bänder; Wert vom letzten Mal als Ziel
- **Plan:** alle 13 Wochen (Classic, Doubles, Lean) mit Fortschritt
- **Übungen:** eigene deutsche Kurzbeschreibungen mit leichterer Variante
- **Offline** nutzbar, Daten bleiben auf dem Gerät, Sicherung als Datei

Reine statische Web-App (HTML, CSS, JavaScript-Module), kein Build-Schritt.

## Lokal starten

```sh
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Aufs Handy

Seite in Safari (iPhone) bzw. Chrome (Android) öffnen und „Zum Home-Bildschirm“ wählen.

## Daten anpassen

- `js/plan.js` – Wochenpläne der drei Varianten
- `js/workouts.js` – Workouts mit Disc-Nummer und Übungsfolge
- `js/exercises.js` – Übungsbeschreibungen

Workout-Namen und Disc-Nummern dienen nur der Zuordnung zum eigenen DVD-Set. Es werden keine Logos, Bilder, Videos oder Texte der Originalunterlagen verwendet.
