import type { LocaleResource } from '@nocobase/i18n';
import type databaseExplorerEnUS from '../../pages/settings/database-explorer/en-US.js';

// The template's Database Explorer copy (client/pages/settings/database-explorer/en-US.ts), which the template's
// own copy (client/locales/system/) carries since 1.0.0-beta.92, in es-ES.
const databaseExplorer: LocaleResource<typeof databaseExplorerEnUS> = {
  title: 'Explorador de base de datos',
  description:
    'Explora las conexiones de base de datos, las tablas y los campos de la aplicación.',
  refresh: 'Actualizar',
  connection: 'Conexión',
  chooseConnection: 'Elige una conexión',
  defaultConnection: 'Predeterminada',
  schemaManagement: {
    managed: 'Gestionado por la aplicación',
    external: 'Gestionado externamente',
  },
  tables: 'Tablas',
  tablesIn: 'Tablas en {{connection}}',
  searchTables: 'Buscar por nombre o título de tabla',
  clearSearch: 'Borrar búsqueda',
  tableCount_one: '{{count}} tabla',
  tableCount_other: '{{count}} tablas',
  tablesMatched_one: '{{count}} de {{total}} tablas coincide',
  tablesMatched_other: '{{count}} de {{total}} tablas coinciden',
  loadingTables_one: 'Cargando tablas… {{count}} leídas hasta ahora',
  loadingTables_other: 'Cargando tablas… {{count}} leídas hasta ahora',
  truncated_one:
    'Solo se muestra la primera tabla ({{count}}); la búsqueda solo la incluye a ella.',
  truncated_other:
    'Solo se muestran las primeras {{count}} tablas; la búsqueda solo incluye estas tablas.',
  partial_one:
    'La carga se detuvo tras {{count}} tabla; la búsqueda solo incluye estas tablas.',
  partial_other:
    'La carga se detuvo tras {{count}} tablas; la búsqueda solo incluye estas tablas.',
  selectedHidden: 'La tabla abierta «{{table}}» no coincide con la búsqueda.',
  kind: {
    table: 'Tabla',
    view: 'Vista',
    materializedView: 'Vista materializada',
  },
  kindLabel: 'Tipo',
  collectionName: 'Nombre',
  tableName: 'Tabla',
  schema: 'Esquema',
  tableComment: 'Comentario:',
  structureView: 'Vista de estructura',
  view: { logical: 'Definición lógica', physical: 'Estructura física' },
  fields: 'Campos',
  fieldsOf: 'Campos de {{table}}',
  searchFields: 'Buscar por nombre, título o tipo de campo',
  fieldCount_one: '{{count}} campo',
  fieldCount_other: '{{count}} campos',
  fieldsMatched_one: '{{count}} de {{total}} campos coincide',
  fieldsMatched_other: '{{count}} de {{total}} campos coinciden',
  column: {
    field: 'Campo',
    type: 'Tipo',
    nullable: 'Admite nulos',
    references: 'Referencia a',
  },
  primaryKey: 'Clave primaria',
  attribute: {
    default: 'Predeterminado {{value}}',
    autoIncrement: 'Autoincremental',
    unique: 'Único',
    length: 'Longitud {{value}}',
    precision: 'Precisión {{value}}',
    values_one: '{{count}} opción',
    values_other: '{{count}} opciones',
  },
  relation: {
    belongsTo: 'Muchos a uno',
    hasOne: 'Uno a uno',
    hasMany: 'Uno a muchos',
    belongsToMany: 'Muchos a muchos',
  },
  indexes: 'Índices',
  constraints: 'Restricciones',
  itemCount_one: '{{count}} elemento',
  itemCount_other: '{{count}} elementos',
  index: { partial: 'Parcial', valid: 'Válido', invalid: 'No válido' },
  sql: {
    viewDefinition: 'Definición de la vista (SQL de solo lectura)',
    copy: 'Copiar SQL',
    copied: 'SQL copiado',
    copyFailed: 'No se pudo copiar el SQL',
    expand: 'Mostrar todo',
    collapse: 'Mostrar menos',
  },
  physical: {
    loading: 'Leyendo la estructura física',
    columns: 'Columnas',
    foreignKeys: 'Claves externas',
    indexes: 'Índices',
    constraints: 'Restricciones únicas y de comprobación',
    noDefault: 'Sin valor predeterminado',
  },
  yes: 'Sí',
  no: 'No',
  notReported: 'No informado',
  notApplicable: 'No aplicable',
  relationNullable: 'Relación, no columna',
  nullableTag: {
    yes: 'Admite nulos',
    no: 'No nulo',
    unknown: 'Nulabilidad no informada',
  },
  none: 'Ninguno',
  warnings_one: '{{count}} nota de inspección',
  warnings_other: '{{count}} notas de inspección',
  warningDescription: 'Algunos detalles pueden estar incompletos.',
  warning: {
    partial: 'Solo se pudo leer una parte de lo siguiente: {{aspect}}.',
    incomplete: 'Solo se pudo leer una parte de lo siguiente: {{aspect}}.',
    unsupported: 'Esta base de datos no informa de lo siguiente: {{aspect}}.',
    jsonDefault:
      'El valor predeterminado de un campo JSON no es un JSON válido; se muestra tal como lo escribió la base de datos.',
  },
  aspect: {
    columns: 'columnas',
    primaryKey: 'clave principal',
    uniqueConstraints: 'restricciones únicas',
    indexes: 'índices',
    foreignKeys: 'claves externas',
    checkConstraints: 'restricciones de comprobación',
    comments: 'comentarios',
    viewDefinition: 'definición de la vista',
    unknown: 'estructura',
  },
  backToTables: 'Todas las tablas',
  selectTable: 'Selecciona una tabla para ver sus campos.',
  loading: 'Cargando',
  signIn: 'Iniciar sesión',
  retry: 'Reintentar',
  notice: {
    unauthenticated: 'La sesión ha caducado',
    forbidden: 'No tienes permiso para explorar bases de datos',
    connectionNotFound: 'Esta conexión no existe',
    tableNotFound: 'Esta tabla no existe en la conexión',
    unresolvable:
      'La definición guardada de esta tabla no coincide con la base de datos, por lo que no se puede mostrar. Pida a un administrador que las concilie.',
    nameConflict:
      'El nombre de una tabla no cumple las reglas de nomenclatura de la conexión, o dos tablas obtienen el mismo nombre con ellas, por lo que no se pueden listar las tablas. Cambie el nombre de la tabla o la configuración de nomenclatura de la conexión.',
    tableNameConflict:
      'El nombre de esta tabla no cumple las reglas de nomenclatura de la conexión o coincide con el de otra tabla, por lo que no se pueden mostrar sus detalles. Cambie el nombre de la tabla o la configuración de nomenclatura de la conexión.',
    readDenied:
      'La cuenta de la base de datos no tiene permiso para leer este esquema',
    invalidRequest: 'La base de datos rechazó esta solicitud',
    timeout: 'La base de datos no respondió a tiempo',
    unavailable: 'La base de datos no está disponible en este momento',
    failed: 'No se pudo cargar la información de la base de datos',
    noConnections: 'No hay conexiones de base de datos configuradas',
    noTables: 'Esta conexión no tiene tablas',
    noFields: 'Esta tabla no tiene campos',
  },
  hint: {
    noConnections:
      'Añada una en database.connections de config.yml y reinicie la aplicación.',
    noTables:
      'Las tablas aparecerán aquí cuando se creen en esta base de datos.',
    noFields: 'Los campos aparecerán aquí cuando se añadan a esta tabla.',
  },
};

export default databaseExplorer;
