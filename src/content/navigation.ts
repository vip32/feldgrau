/** @file German menu labels and warnings for actions that can discard mission progress. */

export const navigation = {
  menu: 'Menü',
  pause: 'Einsatzpause',
  resume: 'Zurück zum Einsatz',
  report: 'Zurück zum Bericht',
  call: 'Zurück zum Funkspruch',
  noSave: 'Kein Speicherpunkt vorhanden',
  blocked: 'Zuerst den Funkspruch beantworten',
  failed: 'Laden fehlgeschlagen. Der aktuelle Einsatz bleibt erhalten.',
  loadWarning: (time: string) => 'Zum Stand von ' + time + ' zurückkehren? Späterer Fortschritt und vorgemerkte Befehle gehen verloren.',
  restart: 'Einsatz neu starten',
} as const
