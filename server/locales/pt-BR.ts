import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: 'Limpar comprovantes de envio',
      description:
        'Exclui comprovantes expirados usados para evitar envios duplicados.',
    },
    leadSignals: {
      title: 'Verificação diária de leads',
      description:
        'A IA acompanha os leads sem contato, parados ou no momento da revisão da nutrição. Os responsáveis decidem sobre as sugestões.',
    },
    leadPoolRecall: {
      title: 'Devolução diária ao pool de leads',
      description:
        'Devolve os leads parados ao pool e avisa os responsáveis no dia anterior. Só é executada se estiver ativada nas configurações de negócios.',
    },
    dealSignals: {
      title: 'Verificação diária de oportunidades',
      description:
        'A IA acompanha as oportunidades paradas, perto ou depois da data prevista de fechamento, ou no momento de retomar. Os responsáveis decidem sobre as sugestões.',
    },
    fileSweep: {
      title: 'Limpeza diária de anexos',
      description:
        'Exclui os anexos que nenhum registro ou comentário usa há 7 dias.',
    },
    searchAnswerSweep: {
      title: 'Limpeza diária de respostas da pesquisa',
      description:
        'Exclui as respostas da IA pedidas na pesquisa global que ninguém continuou.',
    },
    taskPreparation: {
      title: 'Preparação diária de tarefas',
      description:
        'A IA prepara as tarefas do dia com horário vinculadas a um lead, uma oportunidade ou uma empresa. Só o responsável e os participantes veem o resultado.',
    },
    companySignals: {
      title: 'Verificação diária de sinais das empresas',
      description:
        'A IA busca na web novidades das empresas com oportunidade em aberto ou acompanhadas, no máximo uma vez por semana cada uma. Requer um modelo que possa pesquisar na web.',
    },
  },
};

export default locale;
