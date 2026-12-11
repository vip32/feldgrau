# Entscheidungsprotokoll

**Entwurfsstand vom 11. Dezember 2026** · [Übersicht](../README.md) · [Nächster Prüfpunkt](entwicklung.md)

Die folgenden Punkte verdichten die Designgespräche. Eine Festlegung beschreibt das Ziel. Der Entwicklungsplan hält getrennt fest, wie weit die Umsetzung ist. Bei späteren Änderungen die alte Entscheidung datiert ablösen.

## Festgelegt

| Nr. | Entscheidung | Grund und Folge |
| --- | --- | --- |
| 01 | FELDGRAU · 1939–1945, Einzelspieler im Desktop-Browser | Vom deutschen Blickwinkel aus führt die Kampagne durch den gesamten Krieg. Die einzelnen Kapitel können eigenständig gespielt werden. |
| 02 | Historisch inspirierte Schauplätze, zwei Verläufe und Endlosmodus | Reale Zusammenhänge und fiktive Ausgänge werden im Spiel erkennbar getrennt. Siege dürfen im alternativen Modus spätere Kapitel ersetzen. |
| 03 | Klassische Wege, wechselnde Ziele und wenige mobile Gruppen | Die Planung bleibt überschaubar. Ereignisse verändern die Prioritäten während einer Welle. Bauen auf unsichtbarem Raster und Nutzung vorhandener Gebäude gehören zusammen. |
| 04 | Reichsmark für Bau und Ausbau, Kommandopunkte für Fähigkeiten, begrenzte Lieferungen | Auch bei ausreichend Geld bleibt die Wagenkapazität knapp. Der anfangs erwogene allgemeine Vorratswert entfällt. |
| 05 | Fünf Motive für Mechanik und Erzählung | Der letzte Zug, Feldpost, Befehle, Kriegsverlauf und Dämmerung werden im [Spielentwurf](spielentwurf.md) miteinander verbunden. |
| 06 | Handgebaute Miniaturwelten mit glaubwürdigen Materialien | Kalte Industriearchitektur, punktuelles Rot und warmes Arbeitslicht prägen die Bilder. Wetter, Ton und Alterung tragen die Stimmung. |
| 07 | Erhöhte Kamera mit Schwenken, Zoom und Drehung in Vierteldrehungen | Die spätere Entscheidung streicht sämtliche bodennahen Ansichten einschließlich fester Zuschauerplätze. Fotomodus und Kamerafahrten bleiben oben. |
| 08 | Vorgebaute Ruinen für die erste Fassung | Die spätere Einschränkung ersetzt die frühere Zusage dynamischer Zerstörung. Keine laufenden Gebäudeeinstürze, Geländeänderungen oder gespeicherten Trümmerzustände im ersten Umfang. |
| 09 | Ausschließlich Deutsch mit zuschaltbaren Untertiteln | Die frühere Idee einer zweisprachigen Oberfläche ist verworfen. Untertitel werden zunächst als deutsche Untertitel verstanden. |
| 10 | Zeittypische Kleidung auf allen Seiten, fiktive Ersatzzeichen für NS-Symbole | Die spätere Bildvorgabe ersetzt die ursprüngliche Forderung nach Originalzeichen. Schnitt, Stoff, Verwendung und Maßstab sind wichtig. Das [Kostümhandbuch](kostueme.md) trennt Kleidung und Embleme. |
| 11 | Skalierbare Grafik einschließlich älterer Laptops | Einsteigergeräte gehören von Anfang an zur Planung. Effekte lassen sich reduzieren, die Spielregeln bleiben gleich. |
| 12 | Zuerst Bildentwürfe und Dokumentation, danach eine einzelne Probemission | Stalingrad dient als gestalterische und technische Probe. Die zwölf Kapitel sind ein langfristiges Ziel. |
| 13 | Öffentliches GitHub-Repository und fortlaufende Markdown-Dokumentation | Die Entscheidung für öffentliche Sichtbarkeit ersetzt die anfängliche private Einrichtung. Es gibt keine implizite Entscheidung über eine Lizenz. |

## Zur Durchsicht

- **Technikvorschlag** · Babylon.js, TypeScript und Vite. WebGL 2 als Basis. Der [technische Entwurf](technik.md) erklärt die Aufgaben und die offenen Messungen.
- **Szenarioentwurf** · Eine fiktive lokale Bahnfahrt in Stalingrad, zehn Wellen als Testwert, konkrete Wagenwahl und Missionsbedingungen. Die Logistik ist eine Spielabstraktion.
- **Grafikvorschlag** · Drei Schornsteine und zwei Schienen als Werkzeichen am Bahnhof. Die Abbildungen legen Material und Maßstab nahe. Weitere Dienststellen und fiktive Kragenspiegel brauchen eigene Studien.
- **Offen** · Verbindliche Zielgeräte, genauer Inhalt der ersten spielbaren Version, weitere Untertitelsprachen bei Bedarf, Lizenzen und Umfang der späteren Kapitel. Kein Echtgeldsystem oder Onlineprofil ist vorgesehen.

## Änderungsverfahren

Eine neue Zeile hält Datum, Anlass, Entscheidung, betroffene Dokumente und abgelöste Nummer fest. Ändert sich ein Ziel, auch das konkrete Prüfbeispiel auf der jeweiligen Fachseite aktualisieren.
