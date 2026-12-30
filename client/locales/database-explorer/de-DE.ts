import type { LocaleResource } from '@nocobase/i18n';
import type databaseExplorerEnUS from '../../pages/settings/database-explorer/en-US.js';

// The template's Database Explorer copy (client/pages/settings/database-explorer/en-US.ts), which the template's
// own copy (client/locales/system/) carries since 1.0.0-beta.92, in de-DE.
const databaseExplorer: LocaleResource<typeof databaseExplorerEnUS> = {
  title: 'Datenbank-Explorer',
  description:
    'Datenbankverbindungen, Tabellen und Felder der Anwendung durchsuchen.',
  refresh: 'Aktualisieren',
  connection: 'Verbindung',
  chooseConnection: 'Verbindung auswählen',
  defaultConnection: 'Standard',
  schemaManagement: {
    managed: 'Von der Anwendung verwaltet',
    external: 'Extern verwaltet',
  },
  tables: 'Tabellen',
  tablesIn: 'Tabellen in {{connection}}',
  searchTables: 'Nach Tabellenname oder Titel suchen',
  clearSearch: 'Suche löschen',
  tableCount_one: '{{count}} Tabelle',
  tableCount_other: '{{count}} Tabellen',
  tablesMatched_one: '{{count}} von {{total}} Tabellen passt',
  tablesMatched_other: '{{count}} von {{total}} Tabellen passen',
  loadingTables_one: 'Tabellen werden geladen… {{count}} bisher gelesen',
  loadingTables_other: 'Tabellen werden geladen… {{count}} bisher gelesen',
  truncated_one:
    'Nur die erste Tabelle ({{count}}) wird aufgeführt; die Suche umfasst nur sie.',
  truncated_other:
    'Nur die ersten {{count}} Tabellen werden aufgeführt; die Suche umfasst nur diese Tabellen.',
  partial_one:
    'Das Laden wurde nach {{count}} Tabelle abgebrochen; die Suche umfasst nur diese Tabellen.',
  partial_other:
    'Das Laden wurde nach {{count}} Tabellen abgebrochen; die Suche umfasst nur diese Tabellen.',
  selectedHidden: 'Die geöffnete Tabelle „{{table}}“ passt nicht zur Suche.',
  kind: {
    table: 'Tabelle',
    view: 'Ansicht',
    materializedView: 'Materialisierte Ansicht',
  },
  kindLabel: 'Art',
  collectionName: 'Name',
  tableName: 'Tabelle',
  schema: 'Schema',
  tableComment: 'Kommentar:',
  structureView: 'Strukturansicht',
  view: { logical: 'Logische Definition', physical: 'Physische Struktur' },
  fields: 'Felder',
  fieldsOf: 'Felder von {{table}}',
  searchFields: 'Nach Feldname, Titel oder Typ suchen',
  fieldCount_one: '{{count}} Feld',
  fieldCount_other: '{{count}} Felder',
  fieldsMatched_one: '{{count}} von {{total}} Feldern passt',
  fieldsMatched_other: '{{count}} von {{total}} Feldern passen',
  column: {
    field: 'Feld',
    type: 'Typ',
    nullable: 'Nullwerte erlaubt',
    references: 'Verweist auf',
  },
  primaryKey: 'Primärschlüssel',
  attribute: {
    default: 'Standard {{value}}',
    autoIncrement: 'Automatisch hochzählend',
    unique: 'Eindeutig',
    length: 'Länge {{value}}',
    precision: 'Genauigkeit {{value}}',
    values_one: '{{count}} Option',
    values_other: '{{count}} Optionen',
  },
  relation: {
    belongsTo: 'n:1',
    hasOne: '1:1',
    hasMany: '1:n',
    belongsToMany: 'n:m',
  },
  indexes: 'Indizes',
  constraints: 'Constraints',
  itemCount_one: '{{count}} Eintrag',
  itemCount_other: '{{count}} Einträge',
  index: { partial: 'Partiell', valid: 'Gültig', invalid: 'Ungültig' },
  sql: {
    viewDefinition: 'Sichtdefinition (schreibgeschütztes SQL)',
    copy: 'SQL kopieren',
    copied: 'SQL kopiert',
    copyFailed: 'SQL konnte nicht kopiert werden',
    expand: 'Alles anzeigen',
    collapse: 'Weniger anzeigen',
  },
  physical: {
    loading: 'Physische Struktur wird gelesen',
    columns: 'Spalten',
    foreignKeys: 'Fremdschlüssel',
    indexes: 'Indizes',
    constraints: 'Unique- und Check-Constraints',
    noDefault: 'Kein Standardwert',
  },
  yes: 'Ja',
  no: 'Nein',
  notReported: 'Nicht angegeben',
  notApplicable: 'Nicht zutreffend',
  relationNullable: 'Beziehung, keine Spalte',
  nullableTag: {
    yes: 'Nullwerte erlaubt',
    no: 'Nicht null',
    unknown: 'Nullwerte nicht angegeben',
  },
  none: 'Keine',
  warnings_one: '{{count}} Prüfhinweis',
  warnings_other: '{{count}} Prüfhinweise',
  warningDescription: 'Einige Angaben sind möglicherweise unvollständig.',
  warning: {
    partial:
      'Folgende Angaben konnten nur teilweise gelesen werden: {{aspect}}.',
    incomplete:
      'Folgende Angaben konnten nur teilweise gelesen werden: {{aspect}}.',
    unsupported: 'Diese Datenbank liefert folgende Angaben nicht: {{aspect}}.',
    jsonDefault:
      'Der Standardwert eines JSON-Felds ist kein gültiges JSON; er wird so angezeigt, wie die Datenbank ihn gespeichert hat.',
  },
  aspect: {
    columns: 'Spalten',
    primaryKey: 'Primärschlüssel',
    uniqueConstraints: 'Unique-Constraints',
    indexes: 'Indizes',
    foreignKeys: 'Fremdschlüssel',
    checkConstraints: 'Check-Constraints',
    comments: 'Kommentare',
    viewDefinition: 'Sichtdefinition',
    unknown: 'Struktur',
  },
  backToTables: 'Alle Tabellen',
  selectTable: 'Wählen Sie eine Tabelle, um ihre Felder anzuzeigen.',
  loading: 'Wird geladen',
  signIn: 'Anmelden',
  retry: 'Erneut versuchen',
  notice: {
    unauthenticated: 'Sitzung abgelaufen',
    forbidden: 'Sie haben keine Berechtigung, Datenbanken zu durchsuchen',
    connectionNotFound: 'Diese Verbindung existiert nicht',
    tableNotFound: 'Diese Tabelle existiert in der Verbindung nicht',
    unresolvable:
      'Die gespeicherte Definition dieser Tabelle stimmt nicht mit der Datenbank überein und kann daher nicht angezeigt werden. Bitten Sie einen Administrator, sie abzugleichen.',
    nameConflict:
      'Ein Tabellenname entspricht nicht den Benennungsregeln der Verbindung, oder zwei Tabellen erhalten danach denselben Namen; daher können die Tabellen nicht aufgelistet werden. Benennen Sie die Tabelle um oder ändern Sie die Benennungseinstellungen der Verbindung.',
    tableNameConflict:
      'Der Name dieser Tabelle entspricht nicht den Benennungsregeln der Verbindung oder ergibt denselben Namen wie eine andere Tabelle; daher können ihre Details nicht angezeigt werden. Benennen Sie die Tabelle um oder ändern Sie die Benennungseinstellungen der Verbindung.',
    readDenied: 'Das Datenbankkonto darf dieses Schema nicht lesen',
    invalidRequest: 'Die Datenbank hat diese Anfrage abgelehnt',
    timeout: 'Die Datenbank hat nicht rechtzeitig geantwortet',
    unavailable: 'Die Datenbank ist derzeit nicht verfügbar',
    failed: 'Datenbankinformationen konnten nicht geladen werden',
    noConnections: 'Es sind keine Datenbankverbindungen konfiguriert',
    noTables: 'Diese Verbindung hat keine Tabellen',
    noFields: 'Diese Tabelle hat keine Felder',
  },
  hint: {
    noConnections:
      'Fügen Sie eine unter database.connections in config.yml hinzu und starten Sie die Anwendung neu.',
    noTables:
      'Tabellen erscheinen hier, sobald sie in dieser Datenbank angelegt sind.',
    noFields:
      'Felder erscheinen hier, sobald sie zu dieser Tabelle hinzugefügt sind.',
  },
};

export default databaseExplorer;
