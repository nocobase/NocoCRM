import type { AiTexts } from './en-US.js';

// The AI's words in German (see en-US.ts).
export const deDE: AiTexts = {
  opportunitySuffix: ' – Verkaufschance',
  planHeadings: {
    prep: 'Vorzubereiten',
    questions: 'Zu fragen',
    email: 'E-Mail-Entwurf',
  },
  stageNames: {
    contact: 'Erstkontakt',
    qualification: 'Qualifizierung',
    validation: 'Validierung',
    proposal: 'Angebot',
    negotiation: 'Verhandlung',
    contract: 'Vertrag',
    won: 'Gewonnen',
    lost: 'Verloren',
    paused: 'Pausiert',
  },
  topicNames: {
    discount: 'Rabatt',
    paymentTerms: 'Zahlungsbedingungen',
    contractTerms: 'Vertragsbedingungen',
    commitment: 'Zusage',
    other: 'Sonstiges',
  },
  statusNames: {
    draft: 'Entwurf',
    pending: 'Genehmigung ausstehend',
    approved: 'Genehmigt',
    rejected: 'Abgelehnt',
    withdrawn: 'Zurückgezogen',
  },
  roleNames: {
    decisionMaker: 'Entscheider',
    champion: 'Fürsprecher',
    evaluator: 'Bewerter',
    influencer: 'Beeinflusser',
    user: 'Endanwender',
    blocker: 'Blockierer',
    other: 'Sonstiges',
  },
  dealWords: {
    noChange: 'Keine Änderung',
    none: 'Keine',
    termNeedsApproval:
      '. Geht über die Genehmigungsstandards hinaus: vor der Genehmigung nicht zusagen.',
    resume: 'Fortsetzung',
    revisit: 'Wiedervorlage',
  },
  leadWords: {
    nurtureReview: 'Pflege-Überprüfung',
    taskNameQuote: '„{{name}}“',
    noChange: 'Keine Änderung',
    none: 'Keine',
    editionExample: 'Professional',
    originalMessage: 'ursprüngliche Nachricht',
    comment: 'Kommentar',
  },
  feedbackHeadings: {
    feedback: 'Rückmeldung des Kunden',
    facts: 'Bestätigte Fakten',
    agreed: 'Vereinbart',
    next: 'Nächste Schritte',
  },
  mergeLabels: {
    callIt: 'Bezeichnung',
    unsaved: 'der neu aufbereitete Lead',
    thisLead: 'dieser Lead',
    otherLead: 'der andere Lead',
    unsavedSummary:
      'Gerade von der KI aus Text aufbereitet, den ein Vertriebsmitarbeiter eingefügt hat; noch nicht als Lead gespeichert, ohne Aufgaben oder Kommentare',
    createdOn: 'der am {{date}}.{{month}}.{{year}} erstellte Lead',
    leadSummary:
      'Erstellt am {{created}}, aktualisiert am {{updated}}; {{tasks}} Aufgaben, {{comments}} Kommentare',
  },
  schedules: {
    leadTarget: 'Lead-Signalprüfung',
    leadTargetDescription:
      'Die KI fasst bei Leads nach, die nicht kontaktiert wurden, still geworden sind oder deren Pflege-Überprüfung fällig ist',
    leadTitle: 'Tägliche Lead-Prüfung',
    leadDescription:
      'Täglich werden die offenen Leads geprüft: ein neuer Lead, der nicht kontaktiert wurde, ein Lead in Bearbeitung, der still geworden ist, ein Lead in Pflege, dessen Überprüfung fällig ist (die Tage sind die Erinnerungen in den CRM-Einstellungen). Die KI fasst bei jedem einmal nach, und das Ergebnis wartet auf die zuständige Person.',
    dealTarget: 'Signalprüfung für Verkaufschancen',
    dealTargetDescription:
      'Die KI fasst bei Verkaufschancen nach, die still geworden sind, deren erwartetes Abschlussdatum naht oder überschritten ist oder die wieder aufgenommen werden sollen',
    dealTitle: 'Tägliche Prüfung der Verkaufschancen',
    dealDescription:
      'Täglich werden die offenen Verkaufschancen geprüft: eine, die still geworden ist, eine, deren erwartetes Abschlussdatum naht oder überschritten ist, eine pausierte, die wieder aufgenommen werden soll (die Tage sind die Erinnerungen in den CRM-Einstellungen). Die KI fasst bei jeder einmal nach, und das Ergebnis wartet auf die zuständige Person.',
    fileTarget: 'Bereinigung der Anhänge',
    fileTargetDescription:
      'Löscht die Anhänge, die kein Datensatz und kein Kommentar mehr verwendet',
    fileTitle: 'Tägliche Bereinigung der Anhänge',
    fileDescription:
      'Täglich werden die Anhänge geprüft: Eine Datei, die kein Datensatz unter seinen Anhängen führt und kein Kommentar enthält, wird samt der gespeicherten Datei aus dem System gelöscht, 7 Tage nachdem sie erstmals als ungenutzt erkannt wurde und sobald sie 7 Tage alt ist. Eine zwischenzeitlich wieder verwendete Datei bleibt erhalten.',
    searchTarget: 'Bereinigung der Suchantworten',
    searchTargetDescription:
      'Löscht die aus der globalen Suche gestellten Unterhaltungen, die niemand fortgesetzt hat und die liegen geblieben sind',
    searchTitle: 'Tägliche Bereinigung der Suchantworten',
    searchDescription:
      'Eine Antwort auf eine Frage aus der globalen Suche erscheint nur im Suchdialog und wird beim Verlassen gelöscht; als Unterhaltung bleibt sie nur erhalten, wenn die Person weiterfragt. Täglich werden die gelöscht, die seit einer Stunde oder länger liegen geblieben sind (etwa weil das Fenster geschlossen wurde).',
    taskTarget: 'Aufgabenvorbereitung',
    taskTargetDescription:
      'Die KI bereitet die heutigen Aufgaben mit Uhrzeit vor',
    taskTitle: 'Tägliche Aufgabenvorbereitung',
    taskDescription:
      'Jeden Morgen wird jede heute noch anstehende Aufgabe mit Uhrzeit, die einen Lead, eine Verkaufschance oder ein Unternehmen betrifft, einmal vorbereitet: ihr Ziel, der Stand der Dinge, die Personen auf der Gegenseite, aktuelle Neuigkeiten, die zu stellenden Fragen, was mitzubringen ist, die Risiken und die zu besprechenden Punkte. Nur die zuständige Person und die Teilnehmenden der Aufgabe sehen sie.',
    signalTarget: 'Unternehmenssignale',
    signalTargetDescription:
      'Die KI sucht im Web, was bei den Unternehmen passiert ist, an die Sie verkaufen: Finanzierung, Einstellungen, Führungskräfte, wichtige Geschäftsnachrichten und Risiken',
    signalTitle: 'Tägliche Prüfung der Unternehmenssignale',
    signalDescription:
      'Jeden Morgen werden die Unternehmen mit einer offenen Verkaufschance oder mit Beobachtungsmarkierung im Web nachgeschlagen, jedes höchstens einmal pro Woche und höchstens 20 pro Durchlauf. Jedes gefundene Signal wird mit seinen Quellen beim Unternehmen gespeichert, und die zuständige Person sowie die Zuständigen seiner offenen Verkaufschancen werden benachrichtigt. Erfordert ein Modell, das im Web suchen kann.',
  },
  guidance: {
    companyLabel: 'Unternehmen',
    profile: `# Unternehmensprofil
- Unternehmen: (ausfüllen)
- Produkte und Leistungen: (ausfüllen, was Sie verkaufen und welches Problem es für Kunden löst)
- Versionen und Preise: (die Versionen und Preise ausfüllen, die Kunden genannt werden dürfen; die KI nennt keinen Preis, der hier nicht steht)
- Zielkunden: (die Branchen, Größen und Situationen ausfüllen, die am besten passen)
- Typische Entscheidungsrollen: (zum Beispiel IT-Leitung, Fachbereichsleitung, Einkauf und Rechtsabteilung)`,
    followUp: `# Nachfassen und Genehmigungen
- Die Bedingungen, um eine Verkaufschance in die jeweilige Phase zu bringen, stehen im Skill „Nachfassen bei Verkaufschancen“; ohne ausreichende Belege wird die Phase nicht geändert, und der nächste Schritt ist eine Aufgabe, die die Belege beschafft.
- Ein neuer Lead, der seit mehr als {{uncontacted}} Tagen nicht kontaktiert wurde: vorschlagen, eine Aufgabe für den Erstkontakt anzulegen.
- Ein Lead oder eine Verkaufschance ohne Kontakt (keine erledigte Aufgabe, kein Kommentar, keine E-Mail) seit mehr als {{stale}} Tagen: vorschlagen, das nächste Gespräch einzuplanen.
- Ein erwartetes Abschlussdatum innerhalb von {{closing}} Tagen, während die Verkaufschance noch offen ist: vorschlagen, den Fortschritt zu bestätigen oder das Datum zu verschieben.
- Wenn ein Kunde Bedingungen über die Genehmigungsstandards hinaus verlangt (siehe die Skills „Nachfassen bei Verkaufschancen“ und „Genehmigungsprüfung“), vorschlagen, eine Genehmigung einzureichen, und dem Kunden vor der Genehmigung nichts zusagen.
- Aufgabentitel: was zu tun ist, ohne den Namen des Unternehmens (die Aufgabe ist mit ihrem Datensatz verknüpft, der daneben angezeigt wird), z. B. „Lösungsdemo“.
- Was besprochen wurde, wird als Kommentar festgehalten, das Ergebnis einer Aufgabe, wenn sie erledigt ist: die Kernpunkte in den eigenen Worten des Kunden und die bestätigten Fakten; Schlussfolgerungen werden gesondert gekennzeichnet; am Ende stehen der nächste Schritt und wer dafür zuständig ist.`,
    boundaries: `# Grenzen bei Datensätzen
- Budget, Entscheider, Wettbewerber oder Projektfortschritt nicht raten; eine Schlussfolgerung muss als „Annahme“ gekennzeichnet werden, mit Angabe ihrer Grundlage.
- Keine Preise nennen, die nicht im Unternehmensprofil stehen, und keine Funktionen oder Veröffentlichungstermine zusagen, die es noch nicht gibt.
- Namen von Verkaufschancen: das Produkt oder die Leistung, die der Kunde möchte, mit der Version, sofern es eine gibt; Beträge richten sich nach den Preisen im Unternehmensprofil und bleiben leer, wenn dort keine stehen.
- Jedes Anlegen, Ändern, Löschen, jede Lead-Konvertierung und jede Genehmigungsaktion wartet auf die Bestätigung des Benutzers.`,
  },
};
