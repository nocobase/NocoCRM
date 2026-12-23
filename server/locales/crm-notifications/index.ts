const labels = {
  // The object is named: "Lead assigned to you", not "record".
  assigned: ['{{entity}} assigned to you', '{{entity}}已分配给你'],
  invited: ['You were added to a task', '你被加入任务'],
  removed: ['You were removed from a task', '你被移出任务'],
  cancelled: ['Task cancelled', '任务已取消'],
  rescheduled: ['Task rescheduled', '任务时间已变更'],
  // A colleague's comment on a record named the reader.
  mentioned: [
    'Someone mentions you in {{record}}',
    '有人在{{entity}}的评论里提到了你',
  ],
  // Someone answered a comment the reader wrote or replied to.
  replied: ['{{entity}} has a new reply', '{{entity}}有新回复'],
  starting: ['Task coming up', '任务时间快到了'],
  // The AI found news about a company the reader sells to
  // (company-signals.ts).
  signal: ['{{entity}} has news', '{{entity}}有新动态'],
  // A lead the lead pool took back, or gave back by someone else, and the
  // day before the daily recall (lead-pool.ts).
  pooled: ['{{entity}} returned to the pool', '{{entity}}已收回公海'],
  poolSoon: [
    '{{entity}} returns to the pool tomorrow',
    '{{entity}}明天将收回公海',
  ],
  // A customer wrote on WhatsApp: on the lead or contact they are, or in a
  // conversation linked to no record yet. Nothing queues these since
  // 2026-10-16; kept for those queued before (index.ts).
  whatsapp: [
    '{{entity}} has a new WhatsApp message',
    '{{entity}}有新的 WhatsApp 消息',
  ],
  whatsappNew: ['New WhatsApp conversation', '新的 WhatsApp 对话'],
  withdrawn: ['Request withdrawn', '审批已撤回'],
} satisfies Record<string, [string, string]>;
const entityLabels = {
  leads: ['Lead', '线索'],
  companies: ['Company', '公司'],
  contacts: ['Contact', '联系人'],
  opportunities: ['Opportunity', '商机'],
  tasks: ['Task', '任务'],
  approvals: ['Approval', '审批'],
} satisfies Record<string, [string, string]>;
// The object as a sentence names it, inside a title: "a lead", "an
// opportunity" (`record`); in Chinese the object's own name.
const recordLabels = {
  leads: ['a lead', '线索'],
  companies: ['a company', '公司'],
  contacts: ['a contact', '联系人'],
  opportunities: ['an opportunity', '商机'],
  tasks: ['a task', '任务'],
  approvals: ['an approval', '审批'],
} satisfies Record<string, [string, string]>;
// The made-up records the Notification plugin's preview names (notification-templates.ts), in
// each language, so a preview reads in the language it is shown in.
const sampleLabels = {
  company: ['Example Trading Co.', '示例贸易有限公司'],
  leadPerson: ['Avery Sample', '张示例'],
  task: ['Sample kickoff call', '示例启动会'],
  opportunity: ['Sample renewal', '示例续约'],
  contactPerson: ['Jordan Example', '李示例'],
  approval: ['Sample discount request', '示例折扣申请'],
} satisfies Record<string, [string, string]>;
// Every other language's titles and names, in full: `{{entity}}` is the
// object's name ("Lead"), `{{record}}` the object inside a sentence ("a
// lead"), each language taking the one its grammar needs.
type Table = {
  titles: Record<keyof typeof labels, string>;
  entities: Record<keyof typeof entityLabels, string>;
  records: Record<keyof typeof recordLabels, string> &
    Partial<Record<`${keyof typeof recordLabels}_assigned`, string>>;
  samples: Record<keyof typeof sampleLabels, string>;
};
const translations: Record<string, Table> = {
  // Traditional Chinese, as Taiwan writes it.
  'zh-TW': {
    titles: {
      assigned: '{{entity}}已指派給你',
      invited: '你被加入任務',
      removed: '你被移出任務',
      cancelled: '任務已取消',
      rescheduled: '任務時間已變更',
      mentioned: '有人在{{entity}}的評論中提到了你',
      replied: '{{entity}}有新回覆',
      starting: '任務時間快到了',
      signal: '{{entity}}有新動態',
      pooled: '{{entity}}已收回公海',
      poolSoon: '{{entity}}明天將收回公海',
      whatsapp: '{{entity}}有新的 WhatsApp 訊息',
      whatsappNew: '新的 WhatsApp 對話',
      withdrawn: '審批已撤回',
    },
    entities: {
      leads: '線索',
      companies: '公司',
      contacts: '聯絡人',
      opportunities: '商機',
      tasks: '任務',
      approvals: '審批',
    },
    records: {
      leads: '線索',
      companies: '公司',
      contacts: '聯絡人',
      opportunities: '商機',
      tasks: '任務',
      approvals: '審批',
    },
    samples: {
      company: '示例貿易有限公司',
      leadPerson: '張示例',
      task: '示例啟動會',
      opportunity: '示例續約',
      contactPerson: '李示例',
      approval: '示例折扣申請',
    },
  },
  'ja-JP': {
    titles: {
      assigned: '{{entity}}があなたに割り当てられました',
      invited: 'タスクに追加されました',
      removed: 'タスクから外されました',
      cancelled: 'タスクがキャンセルされました',
      rescheduled: 'タスクの日時が変更されました',
      mentioned: '{{entity}}のコメントであなたがメンションされました',
      replied: '{{entity}}に新しい返信があります',
      starting: 'まもなくタスクの時間です',
      signal: '{{entity}}に新しい動きがあります',
      pooled: '{{entity}}がリードプールに戻りました',
      poolSoon: '{{entity}}は明日リードプールに戻ります',
      whatsapp: '{{entity}}に新しい WhatsApp メッセージがあります',
      whatsappNew: '新しい WhatsApp の会話',
      withdrawn: '申請が取り下げられました',
    },
    entities: {
      leads: 'リード',
      companies: '会社',
      contacts: '連絡先',
      opportunities: '商談',
      tasks: 'タスク',
      approvals: '承認',
    },
    records: {
      leads: 'リード',
      companies: '会社',
      contacts: '連絡先',
      opportunities: '商談',
      tasks: 'タスク',
      approvals: '承認',
    },
    samples: {
      company: 'サンプル商事',
      leadPerson: '山田 サンプル',
      task: 'サンプルのキックオフ会議',
      opportunity: 'サンプルの契約更新',
      contactPerson: '鈴木 サンプル',
      approval: 'サンプルの値引き申請',
    },
  },
  'es-ES': {
    titles: {
      assigned: 'Se te ha asignado {{record}}',
      invited: 'Te han añadido a una tarea',
      removed: 'Te han quitado de una tarea',
      cancelled: 'Tarea cancelada',
      rescheduled: 'Tarea reprogramada',
      mentioned: 'Alguien te menciona en {{record}}',
      replied: 'Nueva respuesta en {{record}}',
      starting: 'Una tarea está a punto de empezar',
      signal: 'Novedades sobre {{record}}',
      pooled: '{{entity}} devuelto a la bolsa de leads',
      poolSoon: '{{entity}} vuelve mañana a la bolsa de leads',
      whatsapp: 'Nuevo mensaje de WhatsApp en {{record}}',
      whatsappNew: 'Nueva conversación de WhatsApp',
      withdrawn: 'Solicitud retirada',
    },
    entities: {
      leads: 'Lead',
      companies: 'Empresa',
      contacts: 'Contacto',
      opportunities: 'Oportunidad',
      tasks: 'Tarea',
      approvals: 'Aprobación',
    },
    records: {
      leads: 'un lead',
      companies: 'una empresa',
      contacts: 'un contacto',
      opportunities: 'una oportunidad',
      tasks: 'una tarea',
      approvals: 'una aprobación',
    },
    samples: {
      company: 'Comercial Ejemplo S.L.',
      leadPerson: 'Avery Muestra',
      task: 'Reunión inicial de ejemplo',
      opportunity: 'Renovación de ejemplo',
      contactPerson: 'Jordan Ejemplo',
      approval: 'Solicitud de descuento de ejemplo',
    },
  },
  'pt-BR': {
    titles: {
      assigned: '{{record}} a você',
      invited: 'Você foi adicionado a uma tarefa',
      removed: 'Você foi removido de uma tarefa',
      cancelled: 'Tarefa cancelada',
      rescheduled: 'Tarefa reagendada',
      mentioned: 'Alguém mencionou você em {{record}}',
      replied: 'Nova resposta em {{record}}',
      starting: 'Uma tarefa está prestes a começar',
      signal: 'Novidades sobre {{record}}',
      pooled: '{{entity}} devolvido ao pool de leads',
      poolSoon: '{{entity}} volta amanhã ao pool de leads',
      whatsapp: 'Nova mensagem de WhatsApp em {{record}}',
      whatsappNew: 'Nova conversa de WhatsApp',
      withdrawn: 'Solicitação retirada',
    },
    entities: {
      leads: 'Lead',
      companies: 'Empresa',
      contacts: 'Contato',
      opportunities: 'Oportunidade',
      tasks: 'Tarefa',
      approvals: 'Aprovação',
    },
    records: {
      // The participle agrees with the object's gender.
      leads_assigned: 'Lead atribuído',
      companies_assigned: 'Empresa atribuída',
      contacts_assigned: 'Contato atribuído',
      opportunities_assigned: 'Oportunidade atribuída',
      tasks_assigned: 'Tarefa atribuída',
      approvals_assigned: 'Aprovação atribuída',
      leads: 'um lead',
      companies: 'uma empresa',
      contacts: 'um contato',
      opportunities: 'uma oportunidade',
      tasks: 'uma tarefa',
      approvals: 'uma aprovação',
    },
    samples: {
      company: 'Comercial Exemplo Ltda.',
      leadPerson: 'Avery Amostra',
      task: 'Reunião inicial de exemplo',
      opportunity: 'Renovação de exemplo',
      contactPerson: 'Jordan Exemplo',
      approval: 'Pedido de desconto de exemplo',
    },
  },
  'fr-FR': {
    titles: {
      assigned: 'On vous a attribué {{record}}',
      invited: 'Vous avez été ajouté à une tâche',
      removed: 'Vous avez été retiré d’une tâche',
      cancelled: 'Tâche annulée',
      rescheduled: 'Tâche replanifiée',
      mentioned: 'Quelqu’un vous mentionne dans {{record}}',
      replied: 'Nouvelle réponse dans {{record}}',
      starting: 'Une tâche va bientôt commencer',
      signal: 'Du nouveau sur {{record}}',
      pooled: '{{entity}} remis dans le vivier',
      poolSoon: '{{entity}} retourne demain dans le vivier',
      whatsapp: 'Nouveau message WhatsApp sur {{record}}',
      whatsappNew: 'Nouvelle conversation WhatsApp',
      withdrawn: 'Demande retirée',
    },
    entities: {
      leads: 'Prospect',
      companies: 'Entreprise',
      contacts: 'Contact',
      opportunities: 'Opportunité',
      tasks: 'Tâche',
      approvals: 'Approbation',
    },
    records: {
      leads: 'un prospect',
      companies: 'une entreprise',
      contacts: 'un contact',
      opportunities: 'une opportunité',
      tasks: 'une tâche',
      approvals: 'une approbation',
    },
    samples: {
      company: 'Exemple Négoce SARL',
      leadPerson: 'Avery Exemple',
      task: 'Réunion de lancement exemple',
      opportunity: 'Renouvellement exemple',
      contactPerson: 'Jordan Exemple',
      approval: 'Demande de remise exemple',
    },
  },
  'de-DE': {
    titles: {
      assigned: 'Ihnen wurde {{record}} zugewiesen',
      invited: 'Sie wurden zu einer Aufgabe hinzugefügt',
      removed: 'Sie wurden aus einer Aufgabe entfernt',
      cancelled: 'Aufgabe abgesagt',
      rescheduled: 'Aufgabe verschoben',
      mentioned: 'Jemand erwähnt Sie in {{record}}',
      replied: 'Neue Antwort in {{record}}',
      starting: 'Eine Aufgabe beginnt bald',
      signal: 'Neuigkeiten zu {{record}}',
      pooled: '{{entity}} zurück im Lead-Pool',
      poolSoon: '{{entity}} geht morgen zurück in den Lead-Pool',
      whatsapp: 'Neue WhatsApp-Nachricht zu {{record}}',
      whatsappNew: 'Neue WhatsApp-Unterhaltung',
      withdrawn: 'Antrag zurückgezogen',
    },
    entities: {
      leads: 'Lead',
      companies: 'Unternehmen',
      contacts: 'Kontakt',
      opportunities: 'Verkaufschance',
      tasks: 'Aufgabe',
      approvals: 'Genehmigung',
    },
    records: {
      // The subject of "wurde ... zugewiesen" is nominative. The other
      // titles use the dative after "in" or "zu".
      leads_assigned: 'ein Lead',
      companies_assigned: 'ein Unternehmen',
      contacts_assigned: 'ein Kontakt',
      opportunities_assigned: 'eine Verkaufschance',
      tasks_assigned: 'eine Aufgabe',
      approvals_assigned: 'eine Genehmigung',
      leads: 'einem Lead',
      companies: 'einem Unternehmen',
      contacts: 'einem Kontakt',
      opportunities: 'einer Verkaufschance',
      tasks: 'einer Aufgabe',
      approvals: 'einer Genehmigung',
    },
    samples: {
      company: 'Beispiel Handels GmbH',
      leadPerson: 'Avery Beispiel',
      task: 'Beispiel-Kick-off',
      opportunity: 'Beispiel-Verlängerung',
      contactPerson: 'Jordan Beispiel',
      approval: 'Beispiel-Rabattantrag',
    },
  },
  'vi-VN': {
    titles: {
      assigned: '{{entity}} đã được giao cho bạn',
      invited: 'Bạn đã được thêm vào một công việc',
      removed: 'Bạn đã bị gỡ khỏi một công việc',
      cancelled: 'Công việc đã bị hủy',
      rescheduled: 'Công việc đã được đổi lịch',
      mentioned: 'Có người nhắc đến bạn trong {{record}}',
      replied: '{{entity}} có phản hồi mới',
      starting: 'Sắp đến giờ thực hiện công việc',
      signal: '{{entity}} có tin mới',
      pooled: '{{entity}} đã trả về kho chung',
      poolSoon: '{{entity}} sẽ trả về kho chung vào ngày mai',
      whatsapp: '{{entity}} có tin nhắn WhatsApp mới',
      whatsappNew: 'Cuộc trò chuyện WhatsApp mới',
      withdrawn: 'Yêu cầu đã được rút lại',
    },
    entities: {
      leads: 'Khách hàng tiềm năng',
      companies: 'Công ty',
      contacts: 'Liên hệ',
      opportunities: 'Cơ hội',
      tasks: 'Công việc',
      approvals: 'Phê duyệt',
    },
    records: {
      leads: 'một khách hàng tiềm năng',
      companies: 'một công ty',
      contacts: 'một liên hệ',
      opportunities: 'một cơ hội',
      tasks: 'một công việc',
      approvals: 'một phê duyệt',
    },
    samples: {
      company: 'Công ty Thương mại Mẫu',
      leadPerson: 'Nguyễn Mẫu',
      task: 'Cuộc họp khởi động mẫu',
      opportunity: 'Gia hạn mẫu',
      contactPerson: 'Trần Mẫu',
      approval: 'Yêu cầu chiết khấu mẫu',
    },
  },
  'id-ID': {
    titles: {
      assigned: '{{entity}} ditugaskan kepada Anda',
      invited: 'Anda ditambahkan ke sebuah tugas',
      removed: 'Anda dikeluarkan dari sebuah tugas',
      cancelled: 'Tugas dibatalkan',
      rescheduled: 'Jadwal tugas diubah',
      mentioned: 'Seseorang menyebut Anda di {{record}}',
      replied: 'Ada balasan baru di {{record}}',
      starting: 'Tugas akan segera dimulai',
      signal: 'Ada kabar baru tentang {{record}}',
      pooled: '{{entity}} dikembalikan ke kolam prospek',
      poolSoon: '{{entity}} kembali ke kolam prospek besok',
      whatsapp: 'Pesan WhatsApp baru di {{record}}',
      whatsappNew: 'Percakapan WhatsApp baru',
      withdrawn: 'Permintaan ditarik',
    },
    entities: {
      leads: 'Prospek',
      companies: 'Perusahaan',
      contacts: 'Kontak',
      opportunities: 'Peluang',
      tasks: 'Tugas',
      approvals: 'Persetujuan',
    },
    records: {
      leads: 'sebuah prospek',
      companies: 'sebuah perusahaan',
      contacts: 'sebuah kontak',
      opportunities: 'sebuah peluang',
      tasks: 'sebuah tugas',
      approvals: 'sebuah persetujuan',
    },
    samples: {
      company: 'PT Dagang Contoh',
      leadPerson: 'Avery Contoh',
      task: 'Rapat awal contoh',
      opportunity: 'Perpanjangan contoh',
      contactPerson: 'Jordan Contoh',
      approval: 'Permintaan diskon contoh',
    },
  },
  // Korean: the object named as is; Korean needs no article.
  'ko-KR': {
    titles: {
      assigned: '{{entity}}이(가) 배정되었습니다',
      invited: '작업에 추가되었습니다',
      removed: '작업에서 제외되었습니다',
      cancelled: '작업이 취소되었습니다',
      rescheduled: '작업 일정이 변경되었습니다',
      mentioned: '{{entity}} 댓글에서 회원님이 언급되었습니다',
      replied: '{{entity}}에 새 답글이 있습니다',
      starting: '곧 작업 시간입니다',
      signal: '{{entity}}에 새 소식이 있습니다',
      pooled: '{{entity}}이(가) 리드 풀로 돌아갔습니다',
      poolSoon: '{{entity}}이(가) 내일 리드 풀로 돌아갑니다',
      whatsapp: '{{entity}}에 새 WhatsApp 메시지가 있습니다',
      whatsappNew: '새 WhatsApp 대화',
      withdrawn: '요청이 철회되었습니다',
    },
    entities: {
      leads: '리드',
      companies: '회사',
      contacts: '연락처',
      opportunities: '영업 기회',
      tasks: '작업',
      approvals: '승인',
    },
    records: {
      leads: '리드',
      companies: '회사',
      contacts: '연락처',
      opportunities: '영업 기회',
      tasks: '작업',
      approvals: '승인',
    },
    samples: {
      company: '예시무역',
      leadPerson: '김예시',
      task: '예시 킥오프 미팅',
      opportunity: '예시 갱신',
      contactPerson: '이예시',
      approval: '예시 할인 요청',
    },
  },
  // Russian: the object's name before a colon, so no word has to agree
  // with its gender.
  'ru-RU': {
    titles: {
      assigned: 'Вам назначено: {{entity}}',
      invited: 'Вас добавили в задачу',
      removed: 'Вас исключили из задачи',
      cancelled: 'Задача отменена',
      rescheduled: 'Время задачи изменено',
      mentioned: '{{entity}}: вас упомянули в комментарии',
      replied: '{{entity}}: новый ответ',
      starting: 'Скоро начало задачи',
      signal: '{{entity}}: новые события',
      pooled: '{{entity}} возвращён в общий пул',
      poolSoon: '{{entity}} завтра вернётся в общий пул',
      whatsapp: '{{entity}}: новое сообщение WhatsApp',
      whatsappNew: 'Новый разговор в WhatsApp',
      withdrawn: 'Запрос отозван',
    },
    entities: {
      leads: 'Лид',
      companies: 'Компания',
      contacts: 'Контакт',
      opportunities: 'Сделка',
      tasks: 'Задача',
      approvals: 'Согласование',
    },
    records: {
      leads: 'лид',
      companies: 'компания',
      contacts: 'контакт',
      opportunities: 'сделка',
      tasks: 'задача',
      approvals: 'согласование',
    },
    samples: {
      company: 'ООО «Пример Трейд»',
      leadPerson: 'Эвери Пример',
      task: 'Пример стартовой встречи',
      opportunity: 'Пример продления',
      contactPerson: 'Джордан Пример',
      approval: 'Пример запроса скидки',
    },
  },
};
const pick = (
  table: Record<string, [string, string]>,
  index: 0 | 1,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(table).map(([key, pair]) => [key, pair[index]]),
  );
export const notificationLocales = {
  'en-US': async (): Promise<{
    titles: Record<string, string>;
    entities: Record<string, string>;
    records: Record<string, string>;
    samples: Record<string, string>;
    body: string;
  }> => ({
    titles: pick(labels, 0),
    entities: pick(entityLabels, 0),
    records: pick(recordLabels, 0),
    samples: pick(sampleLabels, 0),
    // The record's name alone: the inbox shows the title itself.
    body: '{{name}}',
  }),
  'zh-CN': async (): Promise<{
    titles: Record<string, string>;
    entities: Record<string, string>;
    records: Record<string, string>;
    samples: Record<string, string>;
    body: string;
  }> => ({
    titles: pick(labels, 1),
    entities: pick(entityLabels, 1),
    records: pick(recordLabels, 1),
    samples: pick(sampleLabels, 1),
    body: '{{name}}',
  }),
  ...Object.fromEntries(
    Object.entries(translations).map(([locale, table]) => [
      locale,
      async (): Promise<Table & { body: string }> => ({
        ...table,
        body: '{{name}}',
      }),
    ]),
  ),
};
