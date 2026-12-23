import fileUi from '../extensions/nocobase-file-component-ui/locales/ja-JP.js';
import type { AppResource } from './en-US.js';
import { crmJaJP } from './crm/ja-JP.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsJaJP from './settings/ja-JP.js';
import databaseExplorer from './database-explorer/ja-JP.js';

// The pages in ja-JP: the template's copy (./system/) and the CRM's own
// (./crm/ja-JP.ts), with the same keys as ./en-US.ts. The template ships no
// ja-JP, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const jaJP: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    'パスワードがリセットされました。新しいパスワードでログインしてください。',
  'auth.requestNewResetLink': 'リセットリンクを再申請',
  'network.offline': 'オフラインです。ネットワーク接続を確認してください。',
  'network.unstable':
    'ネットワーク接続が不安定なため、現在ページを自動更新できません。再接続しています…',
  'network.retry': '今すぐ再試行',
  'network.showMore': '通知をすべて表示',
  'network.showLess': '折りたたむ',
  'navigation.contentFailed': 'このナビゲーションを読み込めません。',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: '開始待ち',
    running: '実行中',
    completed: '完了',
    failed: '失敗',
    canceled: 'キャンセル済み',
    count: '{{total}} 件中 {{processed}} 件',
    processed: '{{processed}} 件処理済み',
    background: 'このページを離れても処理は続きます。',
  },
  pendingFeedback: {
    working: '処理中…',
    longWait: 'いつもより時間がかかっています。このままお待ちいただけます。',
  },
  listFeedback: {
    loading: '読み込み中',
    empty: 'データがありません',
    noResults: '結果がありません',
    forbidden: 'アクセス権がありません',
    unauthenticated: 'セッションの有効期限が切れました',
    failed: '一覧を読み込めませんでした',
    refreshFailed: '更新に失敗しました。以前のデータを表示しています',
    retry: '再試行',
    retrying: '再試行しています…',
    clear: 'フィルターをクリア',
    signIn: 'サインイン',
  },
  formFeedback: {
    required: 'この項目を入力してください。',
    invalidValue: 'この値を確認してください。',
    field:
      'この値は受け付けられませんでした。確認してからもう一度お試しください。',
    invalid: '強調表示された項目を確認してから、もう一度お試しください。',
    failed:
      '保存できませんでした。入力内容は保持されています。もう一度お試しください。',
    network:
      '接続できません。接続を確認してから、もう一度お試しください。入力内容は保持されています。',
    denied:
      '現在のアクセス権ではこのフォームを送信できません。入力内容は保持されています。',
  },
  'deviceApproval.title': 'デバイスを認可',
  'deviceApproval.description':
    'コマンドラインまたは別のデバイスが、あなたとしてログインしようとしています。ご自身でログインを開始した場合にのみ承認してください。',
  'deviceApproval.enterCode':
    'デバイスに表示されているコードを入力してください。',
  'deviceApproval.codeLabel': 'コード',
  'deviceApproval.continue': '続行',
  'deviceApproval.checking': 'コードを確認中…',
  'deviceApproval.confirm':
    'このコードがデバイスに表示されているものと一致することを確認してください。',
  'deviceApproval.client': '{{client}} からのリクエスト',
  'deviceApproval.approve': '承認',
  'deviceApproval.approving': '承認中…',
  'deviceApproval.deny': '拒否',
  'deviceApproval.denying': '拒否中…',
  'deviceApproval.approved':
    'デバイスを承認しました。ターミナルに戻って操作を続けてください。このページは閉じてかまいません。',
  'deviceApproval.denied':
    'リクエストを拒否しました。デバイスはログインしていません。このページは閉じてかまいません。',
  'deviceApproval.expired':
    'このコードは有効期限が切れています。デバイスでもう一度ログインを開始してください。',
  'deviceApproval.invalid':
    'このコードは無効です。デバイスの表示と照らし合わせて、もう一度お試しください。',
  'deviceApproval.notYours': 'このコードは別のアカウントで承認処理中です。',
  'deviceApproval.error': '問題が発生しました。もう一度お試しください。',
  'deviceApproval.retry': '再試行',
  'deviceApproval.otherCode': '別のコードを入力',
  'auth.welcome': 'おかえりなさい',
  'auth.loginDescription':
    'ユーザー名またはメールアドレスとパスワードでログインしてください。',
  'auth.registerTitle': 'アカウントを作成',
  'auth.registerDescription': 'アカウントを作成して始めましょう。',
  'auth.registrationAccepted': '登録リクエストを送信しました',
  'auth.registrationGuidance':
    '送信したユーザー名とパスワードでサインインしてみてください。このメールアドレスのアカウントが既にある場合、新しい情報は反映されません。元のアカウントでサインインするか、パスワードを再設定してください。サインインの前に、アプリケーションが示す確認手順に従ってください。',
  'auth.forgotTitle': 'パスワードをお忘れの場合',
  'auth.forgotDescription':
    'メールアドレスを入力してください。アカウントが存在する場合、リセットリンクをお送りします。',
  'auth.passwordResetUnavailable':
    'セルフサービスのパスワードリセットは有効になっていません。パスワードのリセットは管理者にお問い合わせください。',
  'auth.capabilityLoadFailed':
    'パスワードリセットが利用可能か確認できませんでした。',
  'auth.retry': '再試行',
  'auth.loading': '読み込み中',
  'auth.resetDescription': 'アカウントの新しいパスワードを設定してください。',
  'auth.resetTitle': 'パスワードをリセット',
  'auth.identifier': 'ユーザー名またはメールアドレス',
  'auth.password': 'パスワード',
  'auth.signIn': 'ログイン',
  'auth.signingIn': 'ログイン中…',
  'auth.hidePassword': 'パスワードを隠す',
  'auth.showPassword': 'パスワードを表示',
  'auth.forgotLink': 'パスワードをお忘れですか？',
  'auth.noAccount': 'アカウントをお持ちでない場合',
  'auth.signUp': '新規登録',
  'auth.createAccount': 'アカウントを作成',
  'auth.creatingAccount': 'アカウントを作成中…',
  'auth.name': '氏名',
  'auth.username': 'ユーザー名',
  'auth.email': 'メールアドレス',
  'auth.confirmPassword': 'パスワード（確認）',
  'auth.existingAccount': 'すでにアカウントをお持ちの場合',
  'auth.passwordMismatch': 'パスワードが一致しません。',
  'auth.resetting': 'リセット中…',
  'auth.newPassword': '新しいパスワード',
  'auth.confirmNewPassword': '新しいパスワード（確認）',
  'auth.invalidResetLink':
    'このパスワードリセットリンクは無効か、有効期限が切れています。',
  'auth.backToSignIn': 'ログインに戻る',
  'auth.sendResetLink': 'リセットリンクを送信',
  'auth.sending': '送信中…',
  'auth.resetSent': 'アカウントが存在する場合、リセットリンクを送信しました。',
  'auth.rememberPassword': 'パスワードを思い出した場合',
  'auth.methods': 'ログイン方法',
  'auth.or': 'または次の方法で続行',
  'auth.continueWith': '{provider} で続行',
  'auth.about': 'このアプリケーションについて',
  'auth.platform': 'NocoBase 3',
  'auth.marketingTitleFirst': 'AI でつくる。',
  'auth.marketingTitleSecond': 'NocoBase から始める。',
  'auth.marketingDescription':
    'AI で業務システムを開発するための、オープンソースの基盤です。',
  'auth.frontend': 'すぐに使える',
  'auth.frontendDescription':
    '企業向けの機能一式と管理画面を、初日から利用できます。',
  'auth.foundation': 'エージェントが扱いやすい',
  'auth.foundationDescription':
    '統一されたプロジェクト構成、API 仕様、CLI、エージェント用スキルにより、コーディングエージェントが組み込み機能を確実に呼び出せます。',
  'auth.extensible': '拡張しやすい',
  'auth.extensibleDescription':
    '設定、拡張ポイント、プラグイン、必要な部分だけのソースコードの取り出しで、自由にカスタマイズできます。',
  'auth.marketingFooter':
    'AI はコードをすばやく書けます。それでも、信頼できる業務システムを毎回ゼロからつくる必要はありません。',
  'status.loading': '読み込み中',
  'status.loadingPage': 'ページを読み込み中',
  'status.denied': 'アクセスが拒否されました',
  'status.pageFailed': 'ページを読み込めません',
  'status.retry': '再試行',
  'status.refreshing': '更新中',
  'status.reloadPage': 'ページを再読み込み',
  'status.retryFailedDescription':
    'まだ読み込めません。ページ全体を再読み込みすると解決する場合がありますが、このページの未保存の変更は失われる可能性があります。',
  'navigation.brandHome': 'NocoCRM ホーム',
  'routeOverlay.close': '閉じる',
  'routeOverlay.discardTitle': '変更を破棄しますか？',
  'routeOverlay.discardDescription': '変更は保存されておらず、失われます。',
  'routeOverlay.keepEditing': '編集を続ける',
  'routeOverlay.discard': '破棄',
  'status.deniedDescription': '{{label}} にアクセスする権限がありません。',
  'status.routeFailedDescription':
    '{{packageName}} のルート {{label}} を読み込めませんでした。',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'AI でつくる。NocoBase から始める。',
    basedOnTemplate: '{{name}} テンプレート v{{version}} ベース',
  },
  appearance: {
    saveFailed: '設定を保存できませんでした。もう一度お試しください。',
    title: '外観',
    mode: 'カラーモード',
    preset: 'テーマ',
    light: 'ライト',
    dark: 'ダーク',
    system: 'システム設定に従う',
    themes: {
      default: 'ゆったり',
      compact: 'コンパクト',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: '閉じる',
    done: '完了',
    save: '保存',
    cancel: 'キャンセル',
    confirm: '確定',
    language: '言語',
  },
  notices: {
    serverLocaleFallback:
      'サーバーはこの言語に対応していないため、サーバーからのメッセージは英語で表示されます。',
    languageChangeFailed:
      '言語を切り替えられませんでした。もう一度お試しください。',
  },
  account: {
    signOutFailed: 'ログアウトできませんでした。もう一度お試しください。',
    openMenu: 'アカウントメニューを開く',
    fallback: 'アカウント',
    signOut: 'ログアウト',
    signingOut: 'ログアウト中…',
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
  navigation: {
    home: 'ホーム',
    resources: 'リソース',
    open: 'ナビゲーションを開く',
    close: 'ナビゲーションを閉じる',
    expand: 'ナビゲーションを展開',
    collapse: 'ナビゲーションを折りたたむ',
    toggle: 'ナビゲーションの展開／折りたたみ',
    label: 'アプリケーションのナビゲーション',
    description: 'このアプリケーションのページに移動します。',
    breadcrumb: 'パンくずリスト',
    breadcrumbMore: '中間の階層を表示',
    back: '戻る',
    backTo: '{{label}} に戻る',
    moreActions: 'その他の操作',
  },
  dataTable: {
    noResults: '結果がありません。',
    sortAscending: '昇順',
    sortDescending: '降順',
    sort: '並べ替え',
    sortBy: '並べ替えの基準',
    filters: 'フィルター',
    filtersApplied: 'フィルター（{{count}}）',
    selectPage: 'このページをすべて選択',
    hideColumn: '非表示',
    view: '表示',
    toggleColumns: '列の表示切り替え',
    selectedCount: '{{total}} 行中 {{selected}} 行を選択中。',
    rowsPerPage: '1 ページあたりの行数',
    pageOf: '{{page}} / {{pageCount}} ページ',
    firstPage: '最初のページへ',
    previousPage: '前のページへ',
    nextPage: '次のページへ',
    lastPage: '最後のページへ',
  },
  datePicker: {
    placeholder: '日付を選択',
    rangePlaceholder: '期間を選択',
    clear: 'クリア',
  },
  flowDiagram: {
    controls: '図の操作',
    fitView: '全体を表示',
    fullscreen: '全画面表示',
    exitFullscreen: '全画面表示を終了',
    escapeHint: 'Esc キーで終了',
    leavesTo: '遷移先',
    arrivesFrom: '遷移元',
    otherRoutes: 'その他の経路',
    minimap: '図の概観',
    configure: '設定',
    overview: '図の概観',
    actualSize: '実寸',
    states: '状態',
    transitions: '遷移',
    configurable: 'パラメーター',
    current: '現在',
    visited: '通過済み',
    initial: '初期状態',
    final: '終了状態',
    state: '状態',
    zoomOut: '縮小',
    zoomIn: '拡大',
    fit: '全体を表示',
    empty: '表示する状態がありません。',
    loading: '図をレイアウト中…',
    failed: 'この図をレイアウトできません。',
    nodeHelp: 'Enter キーまたは Space キーで状態を選択します。',
    edgeHelp: 'Enter キーまたは Space キーで遷移を選択します。',
  },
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
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsJaJP,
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
};

export default jaJP;
