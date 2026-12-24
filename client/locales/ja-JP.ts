import fileUi from '../extensions/nocobase-file-component-ui/locales/ja-JP.js';
import type { AppResource } from './en-US.js';
import { crmJaJP } from './crm/ja-JP.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import systemJaJP from './system/ja-JP.js';

const jaJP: AppResource = {
  // The template's own copy; see `./en-US.ts`.
  ...systemJaJP,
  ...fileUi,
  settings: {
    ...systemJaJP.settings,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: '業務設定' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription: 'アカウント、アクセス、有効なセッションを管理します。',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: '営業エキスパートに何を手伝ってもらいますか？' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmJaJP),
  'navigation.brandHome': 'NocoCRM ホーム',
  app: { ...systemJaJP.app, title: 'NocoCRM' },
  // The account menu's Appearance entry (appearance-menu.tsx); the template
  // renamed its own entry Theme in 1.0.0-beta.92.
  appearance: { ...systemJaJP.appearance, title: '外観' },
  loginActivity: {
    heading: '最初のリードから、契約締結まで。',
    description:
      'AI 営業チームがすべてのリードと商談をフォローアップし、すべての打ち合わせと承認を準備します。決めるのはあなたです。',
    phases: {
      lead: 'リード',
      deal: '商談',
      won: '成約',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'AI リードフォローアップ',
      prepAgent: 'AI タスク準備',
      dealAgent: 'AI 商談フォローアップ',
      approvalAgent: 'AI 承認レビュー',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'AI 取り込み',
      followUp: 'AI フォローアップ',
      pipeline: 'パイプライン',
      prep: 'タスクの準備',
      mail: 'メール',
      approval: '承認',
    },
    timeline: 'タイムライン',
    lead: {
      kind: 'リード',
      title: 'Emma Walsh / Northwind Logistics',
      need: '車両 200 台の配車管理 · メールから',
      grade: 'グレード A',
    },
    deal: {
      kind: '商談',
      title: '配車管理プラットフォーム（Enterprise）',
      company: 'Northwind Logistics',
      amount: '$48,000',
      owner: 'Sophie Bennett',
      won: '受注',
    },
    leadStatuses: {
      new: '新規',
      working: '対応中',
      converted: 'コンバート済み',
    },
    stages: {
      qualification: '要件確認',
      proposal: '提案',
      negotiation: '交渉',
      won: '受注',
    },
    steps: {
      captured: {
        who: 'AI',
        what: 'メールからリードを整理しました',
      },
      leadFollowUp: {
        who: 'AI フォローアップ',
        what: 'グレード A、本日 15:00 に電話',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'リードを商談にコンバートしました',
      },
      prepared: {
        who: 'AI',
        what: '先方の実際のルートで明日のデモを準備しました',
      },
      replied: {
        who: 'Emma Walsh',
        what: '請求書発行から 60 日後の支払いは可能でしょうか？',
      },
      dealFollowUp: {
        who: 'AI フォローアップ',
        what: '交渉フェーズへ。60 日の支払条件には承認が必要です',
      },
      reviewed: {
        who: 'AI レビュー',
        what: '条件付きで承認',
      },
      approved: {
        who: 'Daniel Brooks',
        what: '60 日の支払条件を承認しました',
      },
      won: {
        who: 'Sophie Bennett',
        what: '署名済みの契約書が戻ってきました',
      },
    },
  },
  listToolbar: {
    filters: 'フィルター',
    filtersApplied: 'フィルター（{{count}} 件適用中）',
    removeFilter: '「{{name}}」フィルターを解除',
    clear: 'フィルターをクリア',
    keyword: 'キーワード',
    noMatches: '一致する項目はありません',
    searchPeople: 'ユーザーを検索',
  },
  navigation: { ...systemJaJP.navigation, home: 'ホーム' },
};

export default jaJP;
