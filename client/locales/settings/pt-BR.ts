import type { LocaleResource } from '@nocobase/i18n';
import type settingsEnUS from '../system/settings-en-US.js';

// The template's Settings copy (client/locales/system/settings-en-US.ts): the
// prepared Users and Roles pages and the permission editor, in pt-BR.
const settings: LocaleResource<typeof settingsEnUS> = {
  listChanged: 'A lista mudou. Tente novamente.',
  setup: {
    title: 'Pré-requisitos do recurso',
    checking: 'Verificando a configuração atual…',
    checkAgain: 'Verificar novamente',
    ready: 'Os pré-requisitos verificados estão prontos.',
    missing: 'Revise os itens de configuração abaixo.',
    manageMembers: 'Gerenciar membros',
    manageMembersFor: 'Gerenciar membros de {{role}}',
    unavailable: 'Não foi possível verificar agora. Tente novamente.',
    signIn:
      'Sua sessão expirou. Entre novamente para verificar a configuração.',
    forbidden:
      'Você não tem acesso para verificar esta configuração. Fale com um administrador.',
    invalid:
      'Não foi possível verificar este pré-requisito. Peça a quem mantém o aplicativo para verificar a configuração.',
  },
  permissionManagement: 'Gerenciamento de permissões',
  defaultAccess: { title: 'Escopos de dados padrão' },
  identityConflict: 'Este e-mail ou nome de usuário já está em uso.',
  signInAgain: 'Entrar novamente',
  title: 'Configurações do sistema',
  back: 'Voltar',
  navigation: 'Navegação das configurações',
  open: 'Abrir configurações do sistema',
  leave: 'Sair das configurações do sistema',
  search: 'Pesquisar configurações',
  clearSearch: 'Limpar pesquisa',
  noMatches: 'Nenhuma configuração correspondente',
  personal: {
    title: 'Configurações pessoais',
    navigation: 'Navegação das configurações pessoais',
    empty: 'Ainda não há configurações pessoais.',
    appearance: {
      title: 'Preferências',
      description:
        'As mesmas opções de Idioma e Tema no menu da conta; valem para você neste navegador.',
      pageDescription:
        'Escolha seu próprio idioma da interface, esquema de cores e tema. As alterações se aplicam somente à sua conta.',
      languageSection: 'Idioma',
      language: 'Idioma da interface',
      appearanceSection: 'Esquema de cores e tema',
      preset: 'Tema',
    },
  },
  home: { empty: 'Ainda não há configurações disponíveis para você.' },
  permissionManagementDescription:
    'Defina o que cada função pode abrir e fazer, e os dados que pode ver.',
  roles: 'Funções e permissões',
  newRole: 'Nova função',
  editRole: 'Editar função',
  users: 'Usuários',
  newUser: 'Novo usuário',
  name: 'Nome',
  enabled: 'Ativado',
  disabled: 'Desativado',
  cancel: 'Cancelar',
  saving: 'Salvando…',
  confirm: 'Confirmar',
  discardTitle: 'Descartar as alterações?',
  discardHint: 'Suas alterações não salvas serão perdidas.',
  failed: 'Não foi possível concluir a solicitação. Tente novamente.',
  invalidRequest:
    'Alguns valores são inválidos. Verifique o que foi digitado ou os filtros e tente novamente.',
  retry: 'Tentar novamente',
  loading: 'Carregando',
  denied: 'Você não tem acesso. Fale com um administrador.',
  missing: 'Este registro não existe ou foi excluído.',
  conflict:
    'A solicitação conflita com os dados atuais. Revise o registro mais recente antes de tentar novamente.',
  sessionEnded: 'Sua sessão foi encerrada. Entre novamente.',
  access: 'Acesso',
};

export default settings;
