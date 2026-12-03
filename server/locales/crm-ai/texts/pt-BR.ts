import type { AiTexts } from './en-US.js';

// The AI's words in Brazilian Portuguese (see en-US.ts).
export const ptBR: AiTexts = {
  opportunitySuffix: ' – oportunidade',
  planHeadings: {
    prep: 'A preparar',
    questions: 'A perguntar',
    email: 'Rascunho de e-mail',
  },
  stageNames: {
    contact: 'Contato inicial',
    qualification: 'Qualificação',
    validation: 'Validação',
    proposal: 'Proposta',
    negotiation: 'Negociação',
    contract: 'Contrato',
    won: 'Ganha',
    lost: 'Perdida',
    paused: 'Pausada',
  },
  topicNames: {
    discount: 'Desconto',
    paymentTerms: 'Condições de pagamento',
    contractTerms: 'Termos do contrato',
    commitment: 'Compromisso',
    other: 'Outro',
  },
  statusNames: {
    draft: 'Rascunho',
    pending: 'Aguardando aprovação',
    approved: 'Aprovada',
    rejected: 'Rejeitada',
    withdrawn: 'Retirada',
  },
  roleNames: {
    decisionMaker: 'Decisor',
    champion: 'Defensor',
    evaluator: 'Avaliador',
    influencer: 'Influenciador',
    user: 'Usuário final',
    blocker: 'Bloqueador',
    other: 'Outro',
  },
  dealWords: {
    noChange: 'Sem alteração',
    none: 'Nenhum',
    termNeedsApproval:
      '. Além dos padrões de aprovação: não prometa antes de ser aprovado.',
    resume: 'retomada',
    revisit: 'revisita',
  },
  leadWords: {
    nurtureReview: 'revisão da nutrição',
    taskNameQuote: '“{{name}}”',
    noChange: 'Sem alteração',
    none: 'Nenhum',
    editionExample: 'Profissional',
    originalMessage: 'mensagem original',
    comment: 'comentário',
  },
  feedbackHeadings: {
    feedback: 'Retorno do cliente',
    facts: 'Fatos confirmados',
    agreed: 'Combinado',
    next: 'Próximos passos',
  },
  mergeLabels: {
    callIt: 'Chamar de',
    unsaved: 'o lead recém-organizado',
    thisLead: 'este lead',
    otherLead: 'o outro lead',
    unsavedSummary:
      'Acabou de ser organizado pela IA a partir de um texto colado por um vendedor; ainda não salvo como lead, sem tarefas nem comentários',
    createdOn: 'o lead criado em {{date}}/{{month}}/{{year}}',
    leadSummary:
      'Criado em {{created}}, atualizado em {{updated}}; {{tasks}} tarefas, {{comments}} comentários',
  },
  schedules: {
    leadTarget: 'Verificação de sinais de leads',
    leadTargetDescription:
      'A IA acompanha os leads sem contato, parados ou com a revisão da nutrição pendente',
    leadTitle: 'Verificação diária de leads',
    leadDescription:
      'Todos os dias, os leads abertos são verificados: um lead novo sem contato, um em acompanhamento que ficou parado, um em nutrição com a revisão pendente (os dias são os lembretes das configurações do CRM). A IA acompanha cada um uma vez, e o resultado fica aguardando o responsável.',
    dealTarget: 'Verificação de sinais de oportunidades',
    dealTargetDescription:
      'A IA acompanha as oportunidades paradas, com a data prevista de fechamento próxima ou ultrapassada, ou que devem ser retomadas',
    dealTitle: 'Verificação diária de oportunidades',
    dealDescription:
      'Todos os dias, as oportunidades abertas são verificadas: uma que ficou parada, uma cuja data prevista de fechamento está próxima ou já passou, uma pausada que deve ser retomada (os dias são os lembretes das configurações do CRM). A IA acompanha cada uma uma vez, e o resultado fica aguardando o responsável.',
    fileTarget: 'Limpeza de anexos',
    fileTargetDescription:
      'Exclui os anexos que nenhum registro ou comentário usa mais',
    fileTitle: 'Limpeza diária de anexos',
    fileDescription:
      'Todos os dias, os anexos são verificados: um arquivo que nenhum registro lista entre seus anexos e que nenhum comentário contém é excluído do sistema, incluindo o arquivo armazenado, 7 dias depois de ser encontrado sem uso pela primeira vez e quando já tiver 7 dias. Um arquivo que volte a ser usado nesse meio-tempo é mantido.',
    searchTarget: 'Limpeza de respostas da pesquisa',
    searchTargetDescription:
      'Exclui as conversas iniciadas na pesquisa global que ninguém continuou e ficaram abandonadas',
    searchTitle: 'Limpeza diária de respostas da pesquisa',
    searchDescription:
      'Uma resposta pedida na pesquisa global aparece só na janela de pesquisa e é excluída ao sair; só é mantida como conversa quando a pessoa continua perguntando. Todos os dias, as que estão abandonadas há uma hora ou mais (por exemplo, porque a janela foi fechada) são excluídas.',
    taskTarget: 'Preparação de tarefas',
    taskTargetDescription: 'A IA prepara as tarefas do dia que têm horário',
    taskTitle: 'Preparação diária de tarefas',
    taskDescription:
      'Toda manhã, cada tarefa ainda por fazer hoje que tem horário e diz respeito a um lead, uma oportunidade ou uma empresa é preparada uma vez: seu objetivo, a situação atual, as pessoas do outro lado, as notícias recentes, as perguntas a fazer, o que levar, os riscos e os pontos a abordar. Só o responsável e os participantes da tarefa a veem.',
    signalTarget: 'Sinais de empresas',
    signalTargetDescription:
      'A IA procura na web o que aconteceu com as empresas para as quais você vende: captação de recursos, contratações, executivos, notícias de negócio importantes e riscos',
    signalTitle: 'Verificação diária de sinais de empresas',
    signalDescription:
      'Toda manhã, as empresas com uma oportunidade aberta ou marcadas como acompanhadas são pesquisadas na web, cada uma no máximo uma vez por semana e no máximo 20 por rodada. Cada sinal encontrado é registrado na empresa com suas fontes, e o responsável por ela e os responsáveis por suas oportunidades abertas são avisados. Requer um modelo que possa pesquisar na web.',
  },
  guidance: {
    companyLabel: 'Empresa',
    profile: `# Perfil da empresa
- Empresa: (preencher)
- Produtos e serviços: (preencher com o que você vende e o que isso resolve para os clientes)
- Versões e preços: (preencher com as versões e os preços que podem ser informados aos clientes; a IA não informa nenhum preço que não esteja escrito aqui)
- Clientes-alvo: (preencher com os setores, portes e situações que mais se encaixam)
- Papéis de decisão típicos: (por exemplo, o responsável de TI, o responsável pela área de negócio, compras e jurídico)`,
    followUp: `# Acompanhamento e aprovações
- As condições para levar uma oportunidade a cada etapa estão na habilidade “Acompanhamento de oportunidades”; sem evidências suficientes a etapa não muda, e o próximo passo é uma tarefa que obtenha as evidências.
- Um lead novo sem contato há mais de {{uncontacted}} dias: sugerir criar uma tarefa de primeiro contato.
- Um lead ou uma oportunidade sem contato (nenhuma tarefa concluída, comentário ou e-mail) há mais de {{stale}} dias: sugerir agendar a próxima conversa.
- Uma data prevista de fechamento dentro de {{closing}} dias com a oportunidade ainda aberta: sugerir confirmar o andamento ou mudar a data.
- Quando um cliente pede condições além dos padrões de aprovação (veja as habilidades “Acompanhamento de oportunidades” e “Revisão de aprovações”), sugerir enviar uma aprovação e não prometer nada ao cliente até que seja aprovada.
- Títulos de tarefas: o que fazer, sem o nome da empresa (a tarefa está vinculada ao seu registro, que aparece ao lado), por exemplo “Demonstração da solução”.
- O que foi conversado é registrado como comentário, e o resultado de uma tarefa quando ela é concluída: os pontos principais nas palavras do próprio cliente e os fatos confirmados; inferências são marcadas à parte; termina com o próximo passo e quem é o responsável por ele.`,
    boundaries: `# Limites dos registros
- Não adivinhe o orçamento, o decisor, os concorrentes nem o andamento do projeto; uma inferência deve ser marcada como “Suposição”, com sua base indicada.
- Não informe preços que o perfil da empresa não lista e não prometa funcionalidades ou datas de lançamento que ainda não existem.
- Nomes de oportunidades: o produto ou serviço que o cliente quer, com a versão quando houver; os valores seguem os preços do perfil da empresa e ficam vazios quando ele não lista nenhum.
- Toda criação, atualização, exclusão, conversão de lead e ação de aprovação aguarda a confirmação do usuário.`,
  },
};
