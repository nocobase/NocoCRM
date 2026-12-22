import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: 'Übermittlungsbelege bereinigen',
      description:
        'Löscht abgelaufene Belege, die doppelte Übermittlungen verhindern.',
    },
    leadSignals: {
      title: 'Tägliche Lead-Prüfung',
      description:
        'Die KI kümmert sich um Leads, die nicht kontaktiert wurden, stagnieren oder zur Pflege-Überprüfung anstehen. Über die Vorschläge entscheiden die Verantwortlichen.',
    },
    leadPoolRecall: {
      title: 'Tägliche Rückgabe in den Lead-Pool',
      description:
        'Gibt stagnierende Leads in den Lead-Pool zurück und informiert die Verantwortlichen am Vortag. Läuft nur, wenn es in den Geschäftseinstellungen aktiviert ist.',
    },
    dealSignals: {
      title: 'Tägliche Prüfung der Verkaufschancen',
      description:
        'Die KI kümmert sich um Verkaufschancen, die stagnieren, deren erwartetes Abschlussdatum naht oder überschritten ist oder die fortgesetzt werden sollen. Über die Vorschläge entscheiden die Verantwortlichen.',
    },
    fileSweep: {
      title: 'Tägliche Bereinigung der Anhänge',
      description:
        'Löscht Anhänge, die seit 7 Tagen in keinem Datensatz oder Kommentar verwendet werden.',
    },
    searchAnswerSweep: {
      title: 'Tägliche Bereinigung der Suchantworten',
      description:
        'Löscht KI-Antworten aus der globalen Suche, die niemand weitergeführt hat.',
    },
    taskPreparation: {
      title: 'Tägliche Aufgabenvorbereitung',
      description:
        'Die KI bereitet die Aufgaben des Tages mit Uhrzeit vor, die zu einem Lead, einer Verkaufschance oder einem Unternehmen gehören. Nur Verantwortliche und Teilnehmende sehen das Ergebnis.',
    },
    companySignals: {
      title: 'Tägliche Prüfung der Unternehmenssignale',
      description:
        'Die KI sucht im Web nach Neuigkeiten zu Unternehmen mit offener Verkaufschance oder unter Beobachtung, je Unternehmen höchstens einmal pro Woche. Benötigt ein Modell mit Websuche.',
    },
  },
};

export default locale;
