# Arbeiten an FELDGRAU

## Einstieg

1. Lies den [Überblick](README.md), den [Entscheidungsstand](docs/entscheidungen.md) und die aktuelle Phase im [Entwicklungsplan](docs/entwicklung.md).
2. Öffne für die erste Mission [Der letzte Zug](docs/der-letzte-zug.md) und vergleiche die [Szene](docs/concepts/03-stalingrad.png) mit dem [HUD](docs/concepts/06-spielansicht.png). Die Bilder beschreiben die gewünschte Wirkung. Die Regeln stehen im [Spielentwurf](docs/spielentwurf.md).
3. Prüfe den tatsächlichen Arbeitsbaum und bestehende Änderungen. Der jetzige Bestand umfasst Vorproduktion. Es gibt noch keinen Installations-, Build- oder Testbefehl. Beginne die Spielimplementierung erst, wenn der Projektinhaber den Entwurf dafür freigibt.

## Leitplanken

- Das Spiel bleibt ein deutsches Einzelspielererlebnis. Menüs, Fehlermeldungen, Ton und optionale Untertitel sind deutsch. Englische Bildprompts dienen allein der Dokumentation.
- Die Kamera bleibt erhöht. Auch Fotomodus und Szenenübergänge erlauben keine Boden- oder Ichperspektive. Ruinen werden gestaltet. Dynamisch zerstörbare Umgebungen gehören nicht zum ersten Prototyp.
- Lies vor jeder Figurenarbeit das [Kostümhandbuch](docs/kostueme.md). Prüfe jede Seite nach Jahr, Ort, Rolle und Wetter. Ersetze NS-Zeichen durch eigenständige fiktive Motive. Kein generiertes Gesicht, Dokument oder Kartenbild ist ein historischer Beleg.
- Trenne in der [Kampagne](docs/kampagne.md) belegte Geschichte, erfundene Szenen und alternative Folgen. Kennzeichne Spielwerte als Spielwerte. Erfinde keine Zitate realer Personen.
- Halte Simulation und Darstellung getrennt. Auch auf einem Laptop müssen Missionsregeln, Auswahl und Untertitel vollständig nutzbar bleiben. Die [Technik](docs/technik.md) beschreibt Ziele, keine gemessenen Bildraten.

## Pflege mit jeder Änderung

- Halte die betroffene Fachseite gemeinsam mit der Änderung aktuell. Bei einer neuen Richtungsentscheidung Datum, Grund, Folgen und gegebenenfalls die abgelöste Entscheidung in [Entscheidungen](docs/entscheidungen.md) ergänzen. Unbestätigte Vorschläge als solche ausweisen.
- Neue Entwürfe im [Bildverzeichnis](docs/concepts/README.md) mit Zweck, Herkunft, Referenz und Einschränkung erfassen. Nur freigegebene oder selbst erstellte Dateien aufnehmen. Quellen verlinken, Nutzungsrechte separat prüfen. Keine privaten Pfade, Schlüssel oder ungeprüften Drittinhalte im öffentlichen Repository.
- Bei Änderungen an Markdown relative Links und Bildpfade einschließlich Großschreibung prüfen. Bilder tatsächlich öffnen. Auf deutsche Schreibweise, unbeabsichtigte Zeichen, Kleidung und Kamerahöhe achten. Vor einem Commit die vorgemerkten Dateien und Leerraumfehler prüfen.
- Wenn es ausführbaren Code gibt, dokumentiere reproduzierbare Start- und Prüfabläufe. Nenne in der Übergabe die tatsächlichen Tests, verbleibende Unsicherheiten und den nächsten offenen Prüfpunkt.
