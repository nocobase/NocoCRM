import type { AiTexts } from './en-US.js';

// The AI's words in Simplified Chinese (see en-US.ts).
export const zhCN: AiTexts = {
  opportunitySuffix: '商机',
  planHeadings: {
    prep: '准备要点',
    questions: '要问的问题',
    email: '邮件草稿',
  },
  stageNames: {
    contact: '初步接触',
    qualification: '需求确认',
    validation: '方案验证',
    proposal: '方案报价',
    negotiation: '商务谈判',
    contract: '合同签署',
    won: '赢单',
    lost: '输单',
    paused: '暂停',
  },
  topicNames: {
    discount: '折扣',
    paymentTerms: '付款条款',
    contractTerms: '合同条款',
    commitment: '商务承诺',
    other: '其他',
  },
  statusNames: {
    draft: '草稿',
    pending: '审批中',
    approved: '已通过',
    rejected: '已驳回',
    withdrawn: '已撤回',
  },
  roleNames: {
    decisionMaker: '决策',
    champion: '推动',
    evaluator: '评估',
    influencer: '影响',
    user: '使用',
    blocker: '阻碍',
    other: '其他',
  },
  dealWords: {
    noChange: '没有变化',
    none: '无',
    termNeedsApproval: '。超出审批标准，审批通过前不要答应客户。',
    resume: '恢复跟进',
    revisit: '回访',
  },
  leadWords: {
    nurtureReview: '培育复查',
    taskNameQuote: '「{{name}}」',
    noChange: '没有变化',
    none: '无',
    editionExample: '专业版',
    originalMessage: '原始信息',
    comment: '评论',
  },
  feedbackHeadings: {
    feedback: '对方反馈',
    facts: '确认的事实',
    agreed: '约定',
    next: '下一步',
  },
  mergeLabels: {
    callIt: '称呼',
    unsaved: '新整理的内容',
    thisLead: '本页这条',
    otherLead: '另一条',
    unsavedSummary:
      '刚由 AI 从销售粘贴的文字整理出来，还没有保存成线索，没有任务和评论',
    createdOn: '{{month}} 月 {{date}} 日创建的那条',
    leadSummary:
      '创建于 {{created}}，更新于 {{updated}}；任务 {{tasks}} 条，评论 {{comments}} 条',
  },
  schedules: {
    leadTarget: '线索巡检',
    leadTargetDescription: 'AI 跟进长时间未联系、没有动静或培育复查到期的线索',
    leadTitle: '线索每日巡检',
    leadDescription:
      '每天检查进行中的线索：新线索太久没联系、跟进中太久没有联系、培育复查到期（天数见 CRM 设置的提醒）。AI 对每条跟进一次，结果进线索负责人收件箱的「AI 建议」。',
    dealTarget: '商机巡检',
    dealTargetDescription:
      'AI 跟进没有动静、临近或超过预计成交日期、暂停到期的商机',
    dealTitle: '商机每日巡检',
    dealDescription:
      '每天检查进行中的商机：太久没有联系、预计成交日期临近或已过、暂停到了预计恢复日期（天数见 CRM 设置的提醒）。AI 对每个跟进一次，结果进商机负责人收件箱的「AI 建议」。',
    fileTarget: '附件清理',
    fileTargetDescription: '删除不再被任何记录或评论使用的附件',
    fileTitle: '附件每日清理',
    fileDescription:
      '每天检查附件：不在任何记录的附件里、也不在任何评论里的文件，第一次发现后再过 7 天、且上传满 7 天，从系统中删除（包括存储的文件）。期间重新被使用的文件会保留。',
    searchTarget: '搜索问答清理',
    searchTargetDescription: '删除在全局搜索里问 AI、没有继续追问而遗留的对话',
    searchTitle: '搜索问答每日清理',
    searchDescription:
      '在全局搜索里问 AI 的回答只在搜索弹窗里显示，离开时即删除，继续追问才保留为对话。每天删除其中因关闭窗口等原因遗留、超过 1 小时的对话。',
    taskTarget: '任务准备',
    taskTargetDescription: 'AI 为当天有具体时间的任务做准备',
    taskTitle: '任务每日准备',
    taskDescription:
      '每天早上为当天还没开始、有具体时间、关联了线索、商机或公司的任务做一次准备：目标、进展、对方的人、近况、要问的问题、要带的材料、风险和要点。结果只有任务负责人和参与人能看到。',
    signalTarget: '公司信号',
    signalTargetDescription:
      'AI 联网查看重点客户的新动态：融资、扩张招聘、高管变动、重大业务动态、风险',
    signalTitle: '公司信号每日检查',
    signalDescription:
      '每天早上联网检查有进行中商机或被标记关注的公司，每家每周最多一次，每次最多 20 家。发现的信号带出处记在公司上，并通知公司和商机的负责人。需要能联网搜索的模型。',
  },
  guidance: {
    companyLabel: '公司名称',
    profile: `# 公司定位
- 公司名称：（请填写）
- 产品与服务：（请填写卖什么、为客户解决什么问题）
- 版本与价格：（请填写可以报给客户的版本和价格；这里没有写的价格，AI 不会报给客户）
- 目标客户：（请填写哪些行业、规模和场景的客户最合适）
- 典型决策角色：（例如 IT 负责人、业务负责人、采购和法务）`,
    followUp: `# 跟进和审批
- 商机各阶段的推进条件见「跟进商机」技能；证据不足时不推进阶段，下一步是去拿证据的任务。
- 新线索超过 {{uncontacted}} 天未首次联系，建议创建首次联系的任务。
- 线索或商机超过 {{stale}} 天没有联系（没有完成的任务、评论或邮件往来），建议安排下一步沟通。
- 预计成交日期 {{closing}} 天内到达但仍未关闭，建议确认进展或调整日期。
- 客户要的条件超出审批标准（见「跟进商机」和「审批辅助」技能）时，建议发起审批，审批通过前不答应客户。
- 任务标题：只写要做的事，不带公司名称（任务关联了记录，列表里会显示），例如"方案演示"。
- 沟通过的内容写成评论，任务完成时写结果：记客户的原话要点和已确认的事实，推测单独标出，并写下一步和负责人。`,
    boundaries: `# 记录边界
- 不猜预算、决策人、竞争对手和项目进度；推测必须标成"推测"，并说明依据。
- 不报公司定位里没有写的价格，不承诺还没有的功能和上线时间。
- 商机名称写客户要的产品或服务，有版本的带上版本；金额按公司定位里的价格填，没有写价格的留空。
- 所有新增、修改、删除、线索转化和审批操作都必须等待用户确认。`,
  },
};
