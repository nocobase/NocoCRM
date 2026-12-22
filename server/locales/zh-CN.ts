import type { AppServerResource } from './en-US.js';

const zhCN: AppServerResource = {
  scheduler: {
    prune: {
      title: '清理提交回执',
      description: '删除用于防止重复提交的过期回执。',
    },
    leadSignals: {
      title: '每日线索检查',
      description:
        'AI 跟进尚未联系、停滞或该复查培育的线索，建议交给负责人决定。',
    },
    leadPoolRecall: {
      title: '每日线索公海收回',
      description:
        '把停滞线索收回公海，前一天提醒负责人。仅在业务设置里开启后运行。',
    },
    dealSignals: {
      title: '每日商机检查',
      description:
        'AI 跟进停滞、临近或超过预计成交日期、以及该恢复的商机，建议交给负责人决定。',
    },
    fileSweep: {
      title: '每日附件清理',
      description: '删除连续 7 天没有任何记录或评论使用的附件。',
    },
    searchAnswerSweep: {
      title: '每日搜索回答清理',
      description: '删除在全局搜索里提问后没有继续的 AI 回答。',
    },
    taskPreparation: {
      title: '每日任务准备',
      description:
        'AI 为当天有具体时间、并关联线索、商机或公司的任务做准备，只有负责人和参与人能看到。',
    },
    companySignals: {
      title: '每日公司信号检查',
      description:
        'AI 联网查找有进行中商机或已关注的公司的最新动态，每家公司每周最多一次。需要能联网搜索的模型。',
    },
  },
};

export default zhCN;
