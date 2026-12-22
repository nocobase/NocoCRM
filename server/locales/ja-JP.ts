import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: '送信記録のクリーンアップ',
      description: '二重送信の防止に使う、期限切れの送信記録を削除します。',
    },
    leadSignals: {
      title: 'リードの日次チェック',
      description:
        '未接触、停滞中、またはナーチャリングの見直し時期になったリードを AI がフォローアップします。提案は担当者が判断します。',
    },
    leadPoolRecall: {
      title: 'リードプールへの日次回収',
      description:
        '停滞中のリードをリードプールに戻し、前日に担当者へ知らせます。業務設定で有効にした場合のみ実行されます。',
    },
    dealSignals: {
      title: '商談の日次チェック',
      description:
        '停滞中、受注予定日が近いか過ぎた、または再開時期になった商談を AI がフォローアップします。提案は担当者が判断します。',
    },
    fileSweep: {
      title: '添付ファイルの日次整理',
      description:
        'どのレコードやコメントにも 7 日間使われていない添付ファイルを削除します。',
    },
    searchAnswerSweep: {
      title: '検索回答の日次整理',
      description:
        'グローバル検索で質問したまま続けられなかった AI の回答を削除します。',
    },
    taskPreparation: {
      title: 'タスクの日次準備',
      description:
        'リード、商談、会社に関連する当日の時刻付きタスクを AI が準備します。結果は担当者と参加者だけが見られます。',
    },
    companySignals: {
      title: '会社シグナルの日次チェック',
      description:
        '進行中の商談がある会社やウォッチ中の会社の最新情報を AI がウェブで調べます。1 社につき週 1 回までです。ウェブ検索できるモデルが必要です。',
    },
  },
};

export default locale;
