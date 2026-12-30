import type { LocaleResource } from '@nocobase/i18n';
import type databaseExplorerEnUS from '../../pages/settings/database-explorer/en-US.js';

// The template's Database Explorer copy (client/pages/settings/database-explorer/en-US.ts), which the template's
// own copy (client/locales/system/) carries since 1.0.0-beta.92, in fr-FR.
const databaseExplorer: LocaleResource<typeof databaseExplorerEnUS> = {
  title: 'Explorateur de base de données',
  description:
    'Parcourez les connexions de base de données, les tables et les champs de l’application.',
  refresh: 'Actualiser',
  connection: 'Connexion',
  chooseConnection: 'Choisir une connexion',
  defaultConnection: 'Par défaut',
  schemaManagement: {
    managed: 'Géré par l’application',
    external: 'Géré en externe',
  },
  tables: 'Tables',
  tablesIn: 'Tables de {{connection}}',
  searchTables: 'Rechercher par nom ou titre de table',
  clearSearch: 'Effacer la recherche',
  tableCount_one: '{{count}} table',
  tableCount_other: '{{count}} tables',
  tablesMatched_one: '{{count}} table sur {{total}} correspond',
  tablesMatched_other: '{{count}} tables sur {{total}} correspondent',
  loadingTables_one: 'Chargement des tables… {{count}} lues jusqu’ici',
  loadingTables_other: 'Chargement des tables… {{count}} lues jusqu’ici',
  truncated_one:
    'Seule la première table ({{count}}) est listée ; la recherche ne porte que sur elle.',
  truncated_other:
    'Seules les {{count}} premières tables sont listées ; la recherche ne porte que sur ces tables.',
  partial_one:
    'Le chargement s’est arrêté après {{count}} table ; la recherche ne porte que sur ces tables.',
  partial_other:
    'Le chargement s’est arrêté après {{count}} tables ; la recherche ne porte que sur ces tables.',
  selectedHidden:
    'La table ouverte « {{table}} » ne correspond pas à la recherche.',
  kind: { table: 'Table', view: 'Vue', materializedView: 'Vue matérialisée' },
  kindLabel: 'Type',
  collectionName: 'Nom',
  tableName: 'Table',
  schema: 'Schéma',
  tableComment: 'Commentaire :',
  structureView: 'Vue de la structure',
  view: { logical: 'Définition logique', physical: 'Structure physique' },
  fields: 'Champs',
  fieldsOf: 'Champs de {{table}}',
  searchFields: 'Rechercher par nom, titre ou type de champ',
  fieldCount_one: '{{count}} champ',
  fieldCount_other: '{{count}} champs',
  fieldsMatched_one: '{{count}} champ sur {{total}} correspond',
  fieldsMatched_other: '{{count}} champs sur {{total}} correspondent',
  column: {
    field: 'Champ',
    type: 'Type',
    nullable: 'Nullable',
    references: 'Référence',
  },
  primaryKey: 'Clé primaire',
  attribute: {
    default: 'Par défaut {{value}}',
    autoIncrement: 'Auto-incrémenté',
    unique: 'Unique',
    length: 'Longueur {{value}}',
    precision: 'Précision {{value}}',
    values_one: '{{count}} option',
    values_other: '{{count}} options',
  },
  relation: {
    belongsTo: 'Plusieurs à un',
    hasOne: 'Un à un',
    hasMany: 'Un à plusieurs',
    belongsToMany: 'Plusieurs à plusieurs',
  },
  indexes: 'Index',
  constraints: 'Contraintes',
  itemCount_one: '{{count}} élément',
  itemCount_other: '{{count}} éléments',
  index: { partial: 'Partiel', valid: 'Valide', invalid: 'Non valide' },
  sql: {
    viewDefinition: 'Définition de la vue (SQL en lecture seule)',
    copy: 'Copier le SQL',
    copied: 'SQL copié',
    copyFailed: 'Impossible de copier le SQL',
    expand: 'Tout afficher',
    collapse: 'Afficher moins',
  },
  physical: {
    loading: 'Lecture de la structure physique',
    columns: 'Colonnes',
    foreignKeys: 'Clés étrangères',
    indexes: 'Index',
    constraints: 'Contraintes d’unicité et de vérification',
    noDefault: 'Aucune valeur par défaut',
  },
  yes: 'Oui',
  no: 'Non',
  notReported: 'Non renseigné',
  notApplicable: 'Sans objet',
  relationNullable: 'Relation, pas une colonne',
  nullableTag: {
    yes: 'Nullable',
    no: 'Non nul',
    unknown: 'Nullabilité non renseignée',
  },
  none: 'Aucun',
  warnings_one: '{{count}} remarque d’inspection',
  warnings_other: '{{count}} remarques d’inspection',
  warningDescription: 'Certains détails peuvent être incomplets.',
  warning: {
    partial:
      'Seule une partie des éléments suivants a pu être lue : {{aspect}}.',
    incomplete:
      'Seule une partie des éléments suivants a pu être lue : {{aspect}}.',
    unsupported:
      'Cette base de données ne fournit pas les éléments suivants : {{aspect}}.',
    jsonDefault:
      'La valeur par défaut d’un champ JSON n’est pas un JSON valide ; elle est affichée telle que la base de données l’a écrite.',
  },
  aspect: {
    columns: 'colonnes',
    primaryKey: 'clé primaire',
    uniqueConstraints: 'contraintes d’unicité',
    indexes: 'index',
    foreignKeys: 'clés étrangères',
    checkConstraints: 'contraintes de vérification',
    comments: 'commentaires',
    viewDefinition: 'définition de la vue',
    unknown: 'structure',
  },
  backToTables: 'Toutes les tables',
  selectTable: 'Sélectionnez une table pour voir ses champs.',
  loading: 'Chargement',
  signIn: 'Se connecter',
  retry: 'Réessayer',
  notice: {
    unauthenticated: 'Session expirée',
    forbidden:
      'Vous n’avez pas l’autorisation de parcourir les bases de données',
    connectionNotFound: 'Cette connexion n’existe pas',
    tableNotFound: 'Cette table n’existe pas dans la connexion',
    unresolvable:
      'La définition enregistrée de cette table ne correspond pas à la base de données : elle ne peut donc pas être affichée. Demandez à un administrateur de les faire concorder.',
    nameConflict:
      'Le nom d’une table ne respecte pas les règles de nommage de la connexion, ou deux tables obtiennent ainsi le même nom : les tables ne peuvent donc pas être listées. Renommez la table ou modifiez les paramètres de nommage de la connexion.',
    tableNameConflict:
      'Le nom de cette table ne respecte pas les règles de nommage de la connexion ou donne le même nom qu’une autre table : ses détails ne peuvent donc pas être affichés. Renommez la table ou modifiez les paramètres de nommage de la connexion.',
    readDenied:
      'Le compte de base de données n’est pas autorisé à lire ce schéma',
    invalidRequest: 'La base de données a refusé cette requête',
    timeout: 'La base de données n’a pas répondu à temps',
    unavailable: 'La base de données est indisponible pour le moment',
    failed: 'Impossible de charger les informations de la base de données',
    noConnections: 'Aucune connexion de base de données n’est configurée',
    noTables: 'Cette connexion n’a aucune table',
    noFields: 'Cette table n’a aucun champ',
  },
  hint: {
    noConnections:
      'Ajoutez-en une sous database.connections dans config.yml, puis redémarrez l’application.',
    noTables:
      'Les tables apparaîtront ici une fois créées dans cette base de données.',
    noFields: 'Les champs apparaîtront ici une fois ajoutés à cette table.',
  },
};

export default databaseExplorer;
