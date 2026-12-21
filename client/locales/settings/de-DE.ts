import type { LocaleResource } from '@nocobase/i18n';
import type settingsEnUS from '../system/settings-en-US.js';

// The template's Settings copy (client/locales/system/settings-en-US.ts): the
// prepared Users and Roles pages and the permission editor, in de-DE.
const settings: LocaleResource<typeof settingsEnUS> = {
  listChanged: 'Die Liste hat sich geändert. Versuchen Sie es erneut.',
  setup: {
    title: 'Voraussetzungen der Funktion',
    checking: 'Aktuelle Konfiguration wird geprüft…',
    checkAgain: 'Erneut prüfen',
    ready: 'Die geprüften Voraussetzungen sind erfüllt.',
    missing: 'Prüfen Sie die folgenden Konfigurationspunkte.',
    manageMembers: 'Mitglieder verwalten',
    manageMembersFor: 'Mitglieder von {{role}} verwalten',
    unavailable:
      'Die Prüfung ist gerade nicht möglich. Versuchen Sie es erneut.',
    signIn:
      'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an, um die Konfiguration zu prüfen.',
    forbidden:
      'Sie haben keinen Zugriff, um diese Konfiguration zu prüfen. Wenden Sie sich an einen Administrator.',
    invalid:
      'Diese Voraussetzung konnte nicht überprüft werden. Bitten Sie die Betreuer der Anwendung, ihre Konfiguration zu prüfen.',
  },
  permissionManagement: 'Berechtigungsverwaltung',
  defaultAccess: { title: 'Standard-Datenbereiche' },
  identityConflict:
    'Diese E-Mail-Adresse oder dieser Benutzername wird bereits verwendet.',
  signInAgain: 'Erneut anmelden',
  title: 'Systemeinstellungen',
  back: 'Zurück',
  navigation: 'Einstellungsnavigation',
  open: 'Systemeinstellungen öffnen',
  leave: 'Systemeinstellungen verlassen',
  search: 'Einstellungen durchsuchen',
  clearSearch: 'Suche löschen',
  noMatches: 'Keine passenden Einstellungen',
  personal: {
    title: 'Persönliche Einstellungen',
    navigation: 'Navigation der persönlichen Einstellungen',
    empty: 'Es gibt noch keine persönlichen Einstellungen.',
    appearance: {
      title: 'Präferenzen',
      description:
        'Dieselben Optionen wie Sprache und Design im Kontomenü; sie gelten für Sie in diesem Browser.',
      pageDescription:
        'Wählen Sie Ihre eigene Oberflächensprache, Ihr Farbschema und Ihr Design. Änderungen gelten nur für Ihr Konto.',
      languageSection: 'Sprache',
      language: 'Oberflächensprache',
      appearanceSection: 'Farbschema und Design',
      preset: 'Design',
    },
  },
  home: { empty: 'Für Sie sind noch keine Einstellungen verfügbar.' },
  permissionManagementDescription:
    'Legen Sie fest, was jede Rolle öffnen und tun darf und welche Daten sie sieht.',
  roles: 'Rollen und Berechtigungen',
  newRole: 'Neue Rolle',
  editRole: 'Rolle bearbeiten',
  users: 'Benutzer',
  newUser: 'Neuer Benutzer',
  name: 'Name',
  enabled: 'Aktiviert',
  disabled: 'Deaktiviert',
  cancel: 'Abbrechen',
  saving: 'Wird gespeichert…',
  confirm: 'Bestätigen',
  discardTitle: 'Änderungen verwerfen?',
  discardHint: 'Ihre ungespeicherten Änderungen gehen verloren.',
  failed:
    'Die Anfrage konnte nicht abgeschlossen werden. Versuchen Sie es erneut.',
  invalidRequest:
    'Einige Werte sind ungültig. Prüfen Sie Ihre Eingaben oder Filter und versuchen Sie es erneut.',
  retry: 'Erneut versuchen',
  loading: 'Wird geladen',
  denied: 'Sie haben keinen Zugriff. Wenden Sie sich an einen Administrator.',
  missing: 'Dieser Datensatz existiert nicht oder wurde gelöscht.',
  conflict:
    'Die Anfrage steht im Konflikt mit den aktuellen Daten. Prüfen Sie den neuesten Stand, bevor Sie es erneut versuchen.',
  sessionEnded: 'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.',
  access: 'Zugriff',
};

export default settings;
