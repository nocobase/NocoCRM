import type { AppServerResource } from './en-US.js';

const zhTW: AppServerResource = {
  scheduler: {
    prune: {
      title: '清理提交回執',
      description: '刪除用於防止重複提交的過期回執。',
    },
    leadSignals: {
      title: '每日線索檢查',
      description:
        'AI 跟進尚未聯絡、停滯或該複查培育的線索，建議交給負責人決定。',
    },
    leadPoolRecall: {
      title: '每日線索公海收回',
      description:
        '把停滯線索收回公海，前一天提醒負責人。僅在業務設定裡開啟後執行。',
    },
    dealSignals: {
      title: '每日商機檢查',
      description:
        'AI 跟進停滯、臨近或超過預計成交日期，以及該恢復的商機，建議交給負責人決定。',
    },
    fileSweep: {
      title: '每日附件清理',
      description: '刪除連續 7 天沒有任何記錄或評論使用的附件。',
    },
    searchAnswerSweep: {
      title: '每日搜尋回答清理',
      description: '刪除在全域搜尋裡提問後沒有繼續的 AI 回答。',
    },
    taskPreparation: {
      title: '每日任務準備',
      description:
        'AI 為當天有具體時間、並關聯線索、商機或公司的任務做準備，只有負責人和參與人能看到。',
    },
    companySignals: {
      title: '每日公司訊號檢查',
      description:
        'AI 連網查找有進行中商機或已關注的公司的最新動態，每家公司每週最多一次。需要能連網搜尋的模型。',
    },
  },
};

export default zhTW;
