import type { LocaleResource } from '@nocobase/i18n';
import type databaseExplorerEnUS from '../../pages/settings/database-explorer/en-US.js';

// The template's Database Explorer copy (client/pages/settings/database-explorer/en-US.ts), which the template's
// own copy (client/locales/system/) carries since 1.0.0-beta.92, in pt-BR.
const databaseExplorer: LocaleResource<typeof databaseExplorerEnUS> = {
  title: 'Explorador de banco de dados',
  description:
    'Navegue pelas conexões de banco de dados, tabelas e campos da aplicação.',
  refresh: 'Atualizar',
  connection: 'Conexão',
  chooseConnection: 'Escolha uma conexão',
  defaultConnection: 'Padrão',
  schemaManagement: {
    managed: 'Gerenciado pela aplicação',
    external: 'Gerenciado externamente',
  },
  tables: 'Tabelas',
  tablesIn: 'Tabelas em {{connection}}',
  searchTables: 'Pesquisar por nome ou título da tabela',
  clearSearch: 'Limpar pesquisa',
  tableCount_one: '{{count}} tabela',
  tableCount_other: '{{count}} tabelas',
  tablesMatched_one: '{{count}} de {{total}} tabelas corresponde',
  tablesMatched_other: '{{count}} de {{total}} tabelas correspondem',
  loadingTables_one: 'Carregando tabelas… {{count}} lidas até agora',
  loadingTables_other: 'Carregando tabelas… {{count}} lidas até agora',
  truncated_one:
    'Apenas a primeira tabela ({{count}}) é listada; a pesquisa abrange somente ela.',
  truncated_other:
    'Apenas as primeiras {{count}} tabelas são listadas; a pesquisa abrange somente essas tabelas.',
  partial_one:
    'O carregamento parou após {{count}} tabela; a pesquisa abrange somente essas tabelas.',
  partial_other:
    'O carregamento parou após {{count}} tabelas; a pesquisa abrange somente essas tabelas.',
  selectedHidden: 'A tabela aberta “{{table}}” não corresponde à pesquisa.',
  kind: {
    table: 'Tabela',
    view: 'View',
    materializedView: 'View materializada',
  },
  kindLabel: 'Tipo',
  collectionName: 'Nome',
  tableName: 'Tabela',
  schema: 'Esquema',
  tableComment: 'Comentário:',
  structureView: 'Visualização da estrutura',
  view: { logical: 'Definição lógica', physical: 'Estrutura física' },
  fields: 'Campos',
  fieldsOf: 'Campos de {{table}}',
  searchFields: 'Pesquisar por nome, título ou tipo do campo',
  fieldCount_one: '{{count}} campo',
  fieldCount_other: '{{count}} campos',
  fieldsMatched_one: '{{count}} de {{total}} campos corresponde',
  fieldsMatched_other: '{{count}} de {{total}} campos correspondem',
  column: {
    field: 'Campo',
    type: 'Tipo',
    nullable: 'Aceita nulo',
    references: 'Referencia',
  },
  primaryKey: 'Chave primária',
  attribute: {
    default: 'Padrão {{value}}',
    autoIncrement: 'Autoincremento',
    unique: 'Único',
    length: 'Comprimento {{value}}',
    precision: 'Precisão {{value}}',
    values_one: '{{count}} opção',
    values_other: '{{count}} opções',
  },
  relation: {
    belongsTo: 'Muitos para um',
    hasOne: 'Um para um',
    hasMany: 'Um para muitos',
    belongsToMany: 'Muitos para muitos',
  },
  indexes: 'Índices',
  constraints: 'Restrições',
  itemCount_one: '{{count}} item',
  itemCount_other: '{{count}} itens',
  index: { partial: 'Parcial', valid: 'Válido', invalid: 'Inválido' },
  sql: {
    viewDefinition: 'Definição da view (SQL somente leitura)',
    copy: 'Copiar SQL',
    copied: 'SQL copiado',
    copyFailed: 'Não foi possível copiar o SQL',
    expand: 'Mostrar tudo',
    collapse: 'Mostrar menos',
  },
  physical: {
    loading: 'Lendo a estrutura física',
    columns: 'Colunas',
    foreignKeys: 'Chaves estrangeiras',
    indexes: 'Índices',
    constraints: 'Restrições de unicidade e de verificação',
    noDefault: 'Sem valor padrão',
  },
  yes: 'Sim',
  no: 'Não',
  notReported: 'Não informado',
  notApplicable: 'Não se aplica',
  relationNullable: 'Relação, não coluna',
  nullableTag: {
    yes: 'Aceita nulo',
    no: 'Não nulo',
    unknown: 'Nulidade não informada',
  },
  none: 'Nenhum',
  warnings_one: '{{count}} observação de inspeção',
  warnings_other: '{{count}} observações de inspeção',
  warningDescription: 'Alguns detalhes podem estar incompletos.',
  warning: {
    partial: 'Só foi possível ler parte do seguinte: {{aspect}}.',
    incomplete: 'Só foi possível ler parte do seguinte: {{aspect}}.',
    unsupported: 'Este banco de dados não informa o seguinte: {{aspect}}.',
    jsonDefault:
      'O valor padrão de um campo JSON não é um JSON válido; ele é exibido como o banco de dados o gravou.',
  },
  aspect: {
    columns: 'colunas',
    primaryKey: 'chave primária',
    uniqueConstraints: 'restrições de unicidade',
    indexes: 'índices',
    foreignKeys: 'chaves estrangeiras',
    checkConstraints: 'restrições de verificação',
    comments: 'comentários',
    viewDefinition: 'definição da view',
    unknown: 'estrutura',
  },
  backToTables: 'Todas as tabelas',
  selectTable: 'Selecione uma tabela para ver seus campos.',
  loading: 'Carregando',
  signIn: 'Entrar',
  retry: 'Tentar novamente',
  notice: {
    unauthenticated: 'Sessão expirada',
    forbidden: 'Você não tem permissão para navegar pelos bancos de dados',
    connectionNotFound: 'Esta conexão não existe',
    tableNotFound: 'Esta tabela não existe na conexão',
    unresolvable:
      'A definição salva desta tabela não corresponde ao banco de dados, por isso não pode ser exibida. Peça a um administrador para conciliá-las.',
    nameConflict:
      'O nome de uma tabela não segue as regras de nomenclatura da conexão, ou duas tabelas recebem o mesmo nome com elas, por isso as tabelas não podem ser listadas. Renomeie a tabela ou altere as configurações de nomenclatura da conexão.',
    tableNameConflict:
      'O nome desta tabela não segue as regras de nomenclatura da conexão ou resulta no mesmo nome de outra tabela, por isso seus detalhes não podem ser exibidos. Renomeie a tabela ou altere as configurações de nomenclatura da conexão.',
    readDenied:
      'A conta do banco de dados não tem permissão para ler este esquema',
    invalidRequest: 'O banco de dados recusou esta solicitação',
    timeout: 'O banco de dados não respondeu a tempo',
    unavailable: 'O banco de dados está indisponível no momento',
    failed: 'Não foi possível carregar as informações do banco de dados',
    noConnections: 'Nenhuma conexão de banco de dados está configurada',
    noTables: 'Esta conexão não tem tabelas',
    noFields: 'Esta tabela não tem campos',
  },
  hint: {
    noConnections:
      'Adicione uma em database.connections no config.yml e reinicie o aplicativo.',
    noTables:
      'As tabelas aparecerão aqui quando forem criadas neste banco de dados.',
    noFields:
      'Os campos aparecerão aqui quando forem adicionados a esta tabela.',
  },
};

export default databaseExplorer;
