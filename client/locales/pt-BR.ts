import fileUi from '../extensions/nocobase-file-component-ui/locales/pt-BR.js';
import type { AppResource } from './en-US.js';
import { crmPtBR } from './crm/pt-BR.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsPtBR from './settings/pt-BR.js';
import databaseExplorer from './database-explorer/pt-BR.js';

// The pages in pt-BR: the template's copy (./system/) and the CRM's own
// (./crm/pt-BR.ts), with the same keys as ./en-US.ts. The template ships no
// pt-BR, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const ptBR: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    'Sua senha foi redefinida. Entre com a nova senha.',
  'auth.requestNewResetLink': 'Solicitar um novo link de redefinição',
  'network.offline': 'Você está offline. Verifique sua conexão de rede.',
  'network.unstable':
    'A conexão de rede está instável, então as páginas não podem ser atualizadas automaticamente por enquanto. Reconectando…',
  'network.retry': 'Tentar agora',
  'network.showMore': 'Mostrar o aviso completo',
  'network.showLess': 'Mostrar menos',
  'navigation.contentFailed': 'Não foi possível carregar esta navegação.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: 'Aguardando início',
    running: 'Em andamento',
    completed: 'Concluído',
    failed: 'Falhou',
    canceled: 'Cancelado',
    count: '{{processed}} de {{total}}',
    processed: '{{processed}} processados',
    background: 'Continua em execução se você sair desta página.',
  },
  pendingFeedback: {
    working: 'Processando…',
    longWait:
      'Está demorando mais do que o normal. Você pode continuar aguardando.',
  },
  listFeedback: {
    loading: 'Carregando',
    empty: 'Ainda não há dados',
    noResults: 'Nenhum resultado',
    forbidden: 'Acesso negado',
    unauthenticated: 'A sessão expirou',
    failed: 'Não foi possível carregar a lista',
    refreshFailed: 'Falha ao atualizar; exibindo os dados anteriores',
    retry: 'Tentar novamente',
    retrying: 'Tentando novamente…',
    clear: 'Limpar filtros',
    signIn: 'Entrar',
  },
  formFeedback: {
    required: 'Preencha este campo.',
    invalidValue: 'Verifique este valor.',
    field: 'Este valor foi recusado. Verifique-o e tente novamente.',
    invalid: 'Verifique os campos destacados e tente novamente.',
    failed:
      'Não foi possível salvar. O que você digitou foi mantido. Tente novamente.',
    network:
      'Não foi possível conectar. Verifique sua conexão e tente novamente. O que você digitou foi mantido.',
    denied:
      'Com seu acesso atual, você não pode enviar este formulário. O que você digitou foi mantido.',
  },
  'deviceApproval.title': 'Autorizar um dispositivo',
  'deviceApproval.description':
    'Uma linha de comando ou outro dispositivo pediu para entrar com a sua conta. Aprove somente se você mesmo iniciou o acesso.',
  'deviceApproval.enterCode': 'Digite o código exibido no seu dispositivo.',
  'deviceApproval.codeLabel': 'Código',
  'deviceApproval.continue': 'Continuar',
  'deviceApproval.checking': 'Verificando o código…',
  'deviceApproval.confirm':
    'Confira se este código é igual ao exibido no seu dispositivo.',
  'deviceApproval.client': 'Solicitado por {{client}}',
  'deviceApproval.approve': 'Aprovar',
  'deviceApproval.approving': 'Aprovando…',
  'deviceApproval.deny': 'Negar',
  'deviceApproval.denying': 'Negando…',
  'deviceApproval.approved':
    'Dispositivo aprovado. Volte ao terminal para continuar; você pode fechar esta página.',
  'deviceApproval.denied':
    'Solicitação negada. O dispositivo não foi conectado à sua conta; você pode fechar esta página.',
  'deviceApproval.expired':
    'Este código expirou. Inicie o acesso novamente no seu dispositivo.',
  'deviceApproval.invalid':
    'Este código não é válido. Compare-o com o do seu dispositivo e tente novamente.',
  'deviceApproval.notYours':
    'Este código já está sendo aprovado por outra conta.',
  'deviceApproval.error': 'Algo deu errado. Tente novamente.',
  'deviceApproval.retry': 'Tentar novamente',
  'deviceApproval.otherCode': 'Digitar outro código',
  'auth.welcome': 'Bem-vindo de volta',
  'auth.loginDescription':
    'Entre com seu nome de usuário ou e-mail e sua senha.',
  'auth.registerTitle': 'Criar uma conta',
  'auth.registerDescription': 'Crie uma conta para começar.',
  'auth.registrationAccepted': 'Solicitação de cadastro enviada',
  'auth.registrationGuidance':
    'Tente entrar com o nome de usuário e a senha que você enviou. Se este e-mail já tiver uma conta, os novos dados não terão efeito. Entre com sua conta original ou recupere sua senha. Siga as instruções de verificação fornecidas pela aplicação antes de entrar.',
  'auth.forgotTitle': 'Esqueci a senha',
  'auth.forgotDescription':
    'Informe seu e-mail e enviaremos um link de redefinição se a conta existir.',
  'auth.passwordResetUnavailable':
    'A redefinição de senha por autoatendimento não está ativada. Entre em contato com um administrador para redefinir sua senha.',
  'auth.capabilityLoadFailed':
    'Não foi possível verificar se a redefinição de senha está disponível.',
  'auth.retry': 'Tentar novamente',
  'auth.loading': 'Carregando',
  'auth.resetDescription': 'Escolha uma nova senha para sua conta.',
  'auth.resetTitle': 'Redefinir senha',
  'auth.identifier': 'Nome de usuário ou e-mail',
  'auth.password': 'Senha',
  'auth.signIn': 'Entrar',
  'auth.signingIn': 'Entrando…',
  'auth.hidePassword': 'Ocultar senha',
  'auth.showPassword': 'Mostrar senha',
  'auth.forgotLink': 'Esqueceu a senha?',
  'auth.noAccount': 'Não tem uma conta?',
  'auth.signUp': 'Cadastre-se',
  'auth.createAccount': 'Criar conta',
  'auth.creatingAccount': 'Criando conta…',
  'auth.name': 'Nome',
  'auth.username': 'Nome de usuário',
  'auth.email': 'E-mail',
  'auth.confirmPassword': 'Confirmar senha',
  'auth.existingAccount': 'Já tem uma conta?',
  'auth.passwordMismatch': 'As senhas não coincidem.',
  'auth.resetting': 'Redefinindo…',
  'auth.newPassword': 'Nova senha',
  'auth.confirmNewPassword': 'Confirmar nova senha',
  'auth.invalidResetLink':
    'Este link de redefinição de senha é inválido ou expirou.',
  'auth.backToSignIn': 'Voltar para o login',
  'auth.sendResetLink': 'Enviar link de redefinição',
  'auth.sending': 'Enviando…',
  'auth.resetSent': 'Se a conta existir, um link de redefinição foi enviado.',
  'auth.rememberPassword': 'Lembrou a senha?',
  'auth.methods': 'Métodos de login',
  'auth.or': 'Ou continue com',
  'auth.continueWith': 'Continuar com {provider}',
  'auth.about': 'Sobre este aplicativo',
  'auth.platform': 'Plataforma de aplicativos nativa de IA',
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    'Dê à IA um framework de frontend flexível para moldar cada experiência, enquanto o NocoBase protege os dados, as permissões e a governança por trás.',
  'auth.frontend': 'Frontend nativo de IA',
  'auth.frontendDescription':
    'Componha interfaces livremente sobre um framework flexível.',
  'auth.foundation': 'Base NocoBase',
  'auth.foundationDescription':
    'Dados confiáveis, controle de acesso e governança.',
  'auth.extensible': 'Extensível',
  'auth.extensibleDescription':
    'Personalize por configuração, pontos de extensão, plugins ou assumindo apenas partes do código-fonte.',
  'auth.marketingFooter': 'Liberdade em cima. Confiança embaixo.',
  'status.loading': 'Carregando',
  'status.loadingPage': 'Carregando página',
  'status.denied': 'Acesso negado',
  'status.pageFailed': 'Não foi possível carregar a página',
  'status.retry': 'Tentar novamente',
  'status.refreshing': 'Atualizando',
  'status.reloadPage': 'Recarregar página',
  'status.retryFailedDescription':
    'Ainda não foi possível carregar. Recarregar a página inteira pode ajudar; alterações não salvas nesta página podem ser perdidas.',
  'navigation.brandHome': 'Início do NocoCRM',
  'routeOverlay.close': 'Fechar',
  'routeOverlay.discardTitle': 'Descartar alterações?',
  'routeOverlay.discardDescription':
    'Suas alterações não foram salvas e serão perdidas.',
  'routeOverlay.keepEditing': 'Continuar editando',
  'routeOverlay.discard': 'Descartar',
  'status.deniedDescription': 'Você não tem permissão para acessar {{label}}.',
  'status.deniedPage': 'Você não tem permissão para acessar esta página.',
  'status.routeFailedDescription':
    'Não foi possível carregar a rota {{label}} de {{packageName}}.',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: 'Baseado no modelo {{name}} v{{version}}',
  },
  appearance: {
    saveFailed: 'Não foi possível salvar sua preferência. Tente novamente.',
    title: 'Aparência',
    mode: 'Modo de cor',
    preset: 'Tema',
    light: 'Claro',
    dark: 'Escuro',
    system: 'Sistema',
    themes: {
      default: 'Espaçoso',
      compact: 'Compacto',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: 'Fechar',
    done: 'Concluído',
    save: 'Salvar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    language: 'Idioma',
  },
  notices: {
    serverLocaleFallback:
      'O servidor não oferece suporte a este idioma, então as mensagens do servidor serão exibidas em inglês.',
    languageChangeFailed:
      'Não foi possível concluir a troca de idioma. Tente novamente.',
  },
  account: {
    signOutFailed: 'Não foi possível sair. Tente novamente.',
    openMenu: 'Abrir menu da conta',
    fallback: 'Conta',
    signOut: 'Sair',
    signingOut: 'Saindo…',
  },
  listToolbar: {
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}} aplicados)',
    removeFilter: 'Remover o filtro {{name}}',
    clear: 'Limpar filtros',
    keyword: 'Palavra-chave',
    noMatches: 'Nenhuma correspondência',
    searchPeople: 'Buscar pessoas',
  },
  navigation: {
    home: 'Início',
    resources: 'Recursos',
    open: 'Abrir navegação',
    close: 'Fechar navegação',
    expand: 'Expandir navegação',
    collapse: 'Recolher navegação',
    toggle: 'Expandir ou recolher navegação',
    label: 'Navegação do aplicativo',
    description: 'Acesse uma página deste aplicativo.',
    breadcrumb: 'Trilha de navegação',
    breadcrumbMore: 'Mostrar os níveis intermediários',
    back: 'Voltar',
    backTo: 'Voltar para {{label}}',
    moreActions: 'Mais ações',
  },
  dataTable: {
    noResults: 'Nenhum resultado.',
    sortAscending: 'Crescente',
    sortDescending: 'Decrescente',
    sort: 'Ordenar',
    sortBy: 'Ordenar por',
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}})',
    selectPage: 'Selecionar tudo nesta página',
    hideColumn: 'Ocultar',
    view: 'Exibir',
    toggleColumns: 'Alternar colunas',
    selectedCount: '{{selected}} de {{total}} linha(s) selecionada(s).',
    rowsPerPage: 'Linhas por página',
    pageOf: 'Página {{page}} de {{pageCount}}',
    firstPage: 'Ir para a primeira página',
    previousPage: 'Ir para a página anterior',
    nextPage: 'Ir para a próxima página',
    lastPage: 'Ir para a última página',
  },
  datePicker: {
    placeholder: 'Selecione uma data',
    rangePlaceholder: 'Selecione um intervalo de datas',
    clear: 'Limpar',
  },
  flowDiagram: {
    controls: 'Controles do diagrama',
    fitView: 'Ajustar à tela',
    fullscreen: 'Tela cheia',
    exitFullscreen: 'Sair da tela cheia',
    escapeHint: 'Pressione Esc para sair',
    leavesTo: 'Leva a',
    arrivesFrom: 'Vem de',
    otherRoutes: 'Outros caminhos',
    minimap: 'Visão geral do diagrama',
    configure: 'Configurar',
    overview: 'Visão geral do diagrama',
    actualSize: 'Tamanho real',
    states: 'Estados',
    transitions: 'Transições',
    configurable: 'Parâmetros',
    current: 'Atual',
    visited: 'Percorrido',
    initial: 'Inicial',
    final: 'Final',
    state: 'Estado',
    zoomOut: 'Diminuir zoom',
    zoomIn: 'Aumentar zoom',
    fit: 'Ajustar à tela',
    empty: 'Nenhum estado para exibir.',
    loading: 'Organizando o diagrama…',
    failed: 'Não foi possível organizar este diagrama.',
    nodeHelp: 'Pressione Enter ou Espaço para selecionar um estado.',
    edgeHelp: 'Pressione Enter ou Espaço para selecionar uma transição.',
  },
  loginActivity: {
    heading: 'Do primeiro lead ao negócio fechado.',
    description:
      'Sua equipe de vendas de IA acompanha cada lead e oportunidade, prepara cada reunião e cada aprovação, e você toma a decisão.',
    phases: {
      lead: 'Lead',
      deal: 'Oportunidade',
      won: 'Fechado',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'Acompanhamento de leads com IA',
      prepAgent: 'Preparação de tarefas com IA',
      dealAgent: 'Acompanhamento de oportunidades com IA',
      approvalAgent: 'Revisão de aprovações com IA',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'Captura com IA',
      followUp: 'Acompanhamento com IA',
      pipeline: 'Pipeline',
      prep: 'Preparação de tarefas',
      mail: 'E-mail',
      approval: 'Aprovações',
    },
    timeline: 'Linha do tempo',
    lead: {
      kind: 'Lead',
      title: 'Emma Walsh / Northwind Logistics',
      need: 'Despacho de frota, 200 caminhões · de um e-mail',
      grade: 'Classificação A',
    },
    deal: {
      kind: 'Oportunidade',
      title: 'Plataforma de despacho de frota (Enterprise)',
      company: 'Northwind Logistics',
      amount: 'US$ 48.000',
      owner: 'Sophie Bennett',
      won: 'Ganha',
    },
    leadStatuses: {
      new: 'Novo',
      working: 'Em andamento',
      converted: 'Convertido',
    },
    stages: {
      qualification: 'Qualificação',
      proposal: 'Proposta',
      negotiation: 'Negociação',
      won: 'Ganha',
    },
    steps: {
      captured: {
        who: 'IA',
        what: 'organizou o lead a partir de um e-mail',
      },
      leadFollowUp: {
        who: 'Acompanhamento com IA',
        what: 'classificação A, ligar hoje às 15h',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'converteu o lead em oportunidade',
      },
      prepared: {
        who: 'IA',
        what: 'preparou a demonstração de amanhã com as rotas do próprio cliente',
      },
      replied: {
        who: 'Emma Walsh',
        what: 'podemos pagar 60 dias após a fatura?',
      },
      dealFollowUp: {
        who: 'Acompanhamento com IA',
        what: 'avança para negociação; prazo de 60 dias requer aprovação',
      },
      reviewed: {
        who: 'Análise com IA',
        what: 'aprovar com condições',
      },
      approved: {
        who: 'Daniel Brooks',
        what: 'aprovou o prazo de 60 dias',
      },
      won: {
        who: 'Sophie Bennett',
        what: 'o contrato assinado voltou',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsPtBR,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: 'Configuração do negócio' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription: 'Gerencie contas, acessos e sessões ativas.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: {
        emptyTitle: 'O que o Especialista em vendas pode fazer por você?',
      },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmPtBR),
};

export default ptBR;
