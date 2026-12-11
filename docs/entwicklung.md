# Entwicklungsplan

[Übersicht](../README.md) · [Entscheidungen](entscheidungen.md) · [Technik](technik.md)

**Aktuell · Phase 0, Entwurf zur Durchsicht.** Die Vorproduktion umfasst Konzeptbilder und Markdown. Es gibt noch keine spielbare Fassung und keine Messwerte. Als Nächstes sollen Bildrichtung, erster Missionsumfang und Technikvorschlag zusammen geprüft werden. Der Start der Implementierung ist eine eigene Entscheidung.

| Phase | Ergebnis | Prüfpunkt vor dem nächsten Schritt |
| --- | --- | --- |
| 0 · Vorproduktion | [Bildstudien](concepts/README.md), [Spielregeln](spielentwurf.md), [Kampagne](kampagne.md), [Kostüme](kostueme.md) und technischer Entwurf | Ist der Entwurf für den visuellen Prototyp freigegeben? |
| 1 · Visueller Prototyp | Ein echter 3D-Güterbahnhof mit erhöhter Kamera, Schnee, Beleuchtung und vier Grafikstufen | Vergleich mit Bild 03 aus allen vier Richtungen. Lesbare Szene bei 720p auf einem Laptop. Messprotokoll und visuelle Durchsicht vor der Vertiefung. |
| 2 · Spielbarer Versuch | Bauvorschau, Kosten, Gebäudenutzung, Wellen, Pause, ein Liefertermin, Sieg und Niederlage | Ein vollständiger Durchlauf und eine absichtliche Niederlage sind reproduzierbar. Speichern verändert das Ergebnis nicht. |
| 3 · Erste vollständige Mission | [Der letzte Zug](der-letzte-zug.md) mit deutschem Ton, Untertiteln, HUD, Brief und beiden Wagenentscheidungen | Abnahmekriterien der Mission einschließlich 3×, stummem Spiel und Laptopmessung erfüllt. |
| 4 · Kampagne | Bunker, Karte, Akten, Fortschritt, zwei Verläufe und mehrere Spielstände | Eine Entscheidung verändert ein späteres Kapitel. Der historische Verlauf und die Einzelmission bleiben unabhängig. |
| 5 · Weitere Inhalte | Wiederverwendbare Gebäude, Figuren und Kapitel | Jede Mission hat eigene Ziele, Belege, Kostümprüfung und ein überprüftes Ressourcenbudget. |
| 6 · Veröffentlichung | Statischer Build, Docker, Offlinebetrieb und Sicherung | Neuinstallation, Update, Spielstandübernahme, Offlinepartie und Wiederherstellung auf realen Zielgeräten prüfen. |

## Zuerst klären

- Welche zwei Geräte bilden die Referenz für niedrige und mittlere Qualität? Messwerte erst nach einem tatsächlichen Durchlauf eintragen.
- Reichen die Silhouetten aus der geplanten Entfernung? Besonders die Wintermäntel bei 720p und alle vier Kamerawinkel betrachten.
- Wie viel Platz benötigen die größten deutschen Befehle und zwei Zeilen Untertitel gleichzeitig? Die erste grobe Anzeige mit einer langen Meldung prüfen.
- Eröffnet die Wagenwahl zwei nachvollziehbare Folgen? Im Test mit beiden Ergebnissen prüfen, ob der Spieler den Zusammenhang im Brief erkennt.
- Welche Nutzungsrechte gelten später für Schriften, Bilder, Modelle und Ton? Für die Veröffentlichung getrennte Entscheidungen über Quellcode und künstlerische Inhalte treffen.

## Ablauf nach einer Freigabe

Je Arbeitsschritt eine beobachtbare Änderung mit einem konkreten Test verbinden. Ein kurzer Ergebnisvermerk nennt Version, Gerät, Soll, Ist und offenen Punkt. Bei Abweichungen die verantwortliche Fachseite aktualisieren. Spätere Agenten sollen anhand des Repositories nachvollziehen können, was tatsächlich läuft und was weiter nur geplant ist.
