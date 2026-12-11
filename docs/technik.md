# Technischer Entwurf

[Übersicht](../README.md) · [Entwicklungsplan](entwicklung.md) · [Probemission](der-letzte-zug.md)

**Empfehlung zur Durchsicht** · Babylon.js, TypeScript im strikten Modus und Vite. Der erste technische Versuch soll belegen, ob der Güterbahnhof auf integrierter Grafik flüssig und lesbar bleibt. Noch sind keine Pakete installiert oder Versionen festgelegt.

## Was die Engine übernimmt

[Babylon.js](https://www.babylonjs.com/specifications/) stellt die 3D-Szene, Kamera, Auswahl von Objekten, Licht, Animationen und Ton bereit. Für FELDGRAU sind die vielen wiederkehrenden Bauteile und die skalierbare Beleuchtung ausschlaggebend. Der optionale [Babylon.js Editor](https://editor.babylonjs.com/documentation) ist eine Möglichkeit, Gebäude visuell zu platzieren. Die eigentlichen Spielregeln bleiben in TypeScript. Ob die Szenenbearbeitung damit schneller wird, prüfen wir am ersten Bahnhof.

[WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext) bildet die grafische Basis. [WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) bleibt eine spätere Option. Für die vollständige Mission soll WebGL 2 genügen. Bei fehlender Unterstützung eine verständliche deutsche Meldung anzeigen.

## Vorgeschlagene Bereiche im Repository

Die Namen sind ein Plan für die spätere Implementierung. Aktuell existieren lediglich Bilder und Dokumentation.

| Bereich | Verantwortlich für | Prüffrage |
| --- | --- | --- |
| `src/simulation/` | Zeit, Aufträge, Budget, Wege, Wellen, Erfahrung und Ergebnisse | Lässt sich eine Partie ohne Grafik nachspielen? |
| `src/campaign/` | Kapitel, Gebietszustand, Entscheidungen und Freischaltungen | Bleiben zwei Verläufe und ihre Spielstände getrennt? |
| `src/presentation/` | Babylon.js, Kamera, Modelle, Wetter und räumlicher Ton | Ändert eine niedrigere Stufe ausschließlich die Darstellung? |
| `src/ui/` | HTML, CSS, Tastatur, Maus, Akten, HUD und Untertitel | Kann man eine Mission ohne Ton abschließen? |
| `src/platform/` | Laden, Offlinebetrieb, Speichern, Export und Messungen | Übersteht ein Spielstand eine neue Version? |
| `content/` | Validierte JSON-Daten für Kapitel, Missionen, Texte, Gruppen und Preise | Kann man eine Welle ändern, ohne die Engine anzufassen? |
| `assets/` | Modelle, Texturen, Ton und Herkunftsnachweise | Hat jede produktive Datei eine Quelle und geklärte Nutzungsrechte? |
| `tests/` | Regeltests, gespeicherte Beispielsituationen und Browsertests | Deckt ein Test beide Entscheidungen am letzten Wagen ab? |

### Beispiel einer Anforderung

Die Oberfläche schickt den Auftrag „Wagen buchen“. Die Simulation prüft Zeit, Budget und freien Platz in einem Schritt. Bei Erfolg schreibt sie den neuen Zustand und meldet die Buchung. Die Anzeige aktualisiert den Zähler, die Szene stellt den Wagen dar. Wenn das Modell später lädt, bleibt die Buchung trotzdem wirksam. Eine abgelehnte Anforderung verändert keinen Zähler.

Die Simulation arbeitet mit festen Zeitschritten. Zeitraffer vervielfacht die Zahl der Schritte, Pause stoppt sie. Die Darstellung interpoliert zwischen Zuständen. Zufallsereignisse erhalten einen gespeicherten Startwert. Ein gespeicherter Testfall soll mit denselben Eingaben und derselben Regelversion bei 30 und 60 Bildern pro Sekunde zum selben Ergebnis führen.

## Bilder und Speicher

Modelle aus Blender als GLB mit mehreren Detailstufen bereitstellen. KTX2 für geeignete Texturen erproben. Wiederholte statische Elemente wie Fenster und Schwellen in räumlichen Gruppen zeichnen. Bei [Thin Instances](https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances/) hängt die Sichtbarkeit jeweils an der ganzen Gruppe. Bewegte oder häufig gewechselte Objekte separat behandeln.

Die Konzept-PNGs gehören zur Dokumentation. Die laufende Anwendung soll sie nicht automatisch herunterladen. Für Produktionsmaterial zuerst die Lizenz und dann die technische Eignung prüfen. Frei lizenzierte Modelle, eigene Modelle, prozedurale Bauteile, selbst erstellte Konzeptbilder und freigegebene Archivbilder können kombiniert werden. Kommerzielle Pakete erst nach Zustimmung. Git LFS für große, häufig geänderte Quelldateien vor Beginn der Produktion beurteilen.

## Leistungsziele

Alle Werte sind Testziele. Ein belastbarer Nachweis steht aus. Die Auflösung betrifft die 3D-Fläche. Schriften und Eingaben der Oberfläche müssen auch bei reduzierter interner Auflösung scharf bleiben.

| Vorgabe | Ziel | Schatten und Nebel | Partikeldichte | Textur-Richtwert |
| --- | --- | --- | --- | --- |
| Niedrig | 720p, 30 Bilder/s auf integrierter Grafik | Vorberechnetes Licht, einfache Schatten und Distanznebel | 25 % | 512 px |
| Mittel | 1080p, 60 Bilder/s | Mittlere Schatten, Nebelschichten | 50 % | 1.024 px |
| Hoch | 1440p, 60 Bilder/s | Dynamisches Licht, optional räumlicher Nebel | 100 % | 2.048 px |
| Ultra | 2160p, 60 Bilder/s als Fernziel | Höhere Schattenauflösung und Reflexionsqualität | 100 % | 4.096 px nach Bedarf |

Zuerst Spiegelungen, Umgebungsverdeckung, Lichtstreuung, Schattenauflösung und Partikel anpassen. Dynamische Auflösung besonders auf Niedrig und Mittel erproben. [Scene Optimizer](https://doc.babylonjs.com/features/featuresDeepDive/scene/sceneOptimizer/) ist eine mögliche Hilfe. Kein automatischer Eingriff darf Spielobjekte auslassen, Wege verbergen oder die Regeln verändern.

**Messlauf** · Dieselbe volle Welle bei Dämmerung und Schnee auf Laptop und Desktop wiederholen. Vier Ansichten, beide Zoomgrenzen, 1× und 3× prüfen. Hardware, Betriebssystem, Browser, Treiber, Auflösung, Stufe und Versionsstand angeben. Ladezeit, Bildrate, 95. Perzentil der Bilddauer, Speicher und sichtbare Aussetzer erfassen. Messung bei kaltem und warmem Cache trennen. 30 Bilder/s entsprechen rund 33,3 ms pro Bild, 60 rund 16,7 ms.

## Speichern, Verteilen und Prüfen

- IndexedDB mit versionierten lokalen Spielständen, automatischen Sicherungen zwischen Wellen sowie geprüftem Dateiimport und -export. Bei beschädigter Datei den letzten lesbaren Stand erhalten. Ironman und Wiederherstellung nach Browserabbruch getrennt testen.
- [Vite](https://vite.dev/guide/build) für eine statisch auslieferbare Anwendung. Optionaler Docker-Container für Selbsthosting, später installierbare PWA. Offline zunächst nur vollständig geladene Kapitel anbieten. Keine Anmeldung und kein vorgeschriebener Backend-Dienst.
- Vitest für Simulation, Wirtschaft, Zeitsteuerung und Speicherformat. Playwright für deutschsprachige Bedienung, Tastatur, Auswahl, Untertitel, Speichern und Fortsetzen. Tatsächliche Hardwaremessungen zusätzlich zu automatisierten Tests.
- Ein eigener Missionseditor lohnt die Prüfung erst, wenn der erste wiederverwendbare Missionsdatensatz vorliegt.
