import fileUi from '../extensions/nocobase-file-component-ui/locales/ru-RU.js';
import type { AppResource } from './en-US.js';
import { crmRuRU } from './crm/ru-RU.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsRuRU from './settings/ru-RU.js';
import databaseExplorer from './database-explorer/ru-RU.js';

// The pages in ru-RU: the template's copy (./system/) and the CRM's own
// (./crm/ru-RU.ts), with the same keys as ./en-US.ts. The template ships no
// ru-RU, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const ruRU: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess': 'Ваш пароль сброшен. Войдите с новым паролем.',
  'auth.requestNewResetLink': 'Запросить новую ссылку для сброса',
  'network.offline': 'Нет подключения к сети. Проверьте сетевое соединение.',
  'network.unstable':
    'Сетевое соединение нестабильно, поэтому страницы пока не обновляются автоматически. Переподключение…',
  'network.retry': 'Повторить сейчас',
  'network.showMore': 'Показать уведомление полностью',
  'network.showLess': 'Свернуть',
  'navigation.contentFailed': 'Не удалось загрузить это меню.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: 'Ожидает запуска',
    running: 'Выполняется',
    completed: 'Завершено',
    failed: 'Ошибка',
    canceled: 'Отменено',
    count: '{{processed}} из {{total}}',
    processed: 'Обработано: {{processed}}',
    background: 'Работа продолжится, если вы покинете эту страницу.',
  },
  pendingFeedback: {
    working: 'Выполняется…',
    longWait: 'Это занимает больше времени, чем обычно. Можно подождать ещё.',
  },
  listFeedback: {
    loading: 'Загрузка',
    empty: 'Данных пока нет',
    noResults: 'Нет результатов',
    forbidden: 'Доступ запрещён',
    unauthenticated: 'Сеанс истёк',
    failed: 'Не удалось загрузить список',
    refreshFailed: 'Не удалось обновить; показаны прежние данные',
    retry: 'Повторить',
    retrying: 'Повторная попытка…',
    clear: 'Сбросить фильтры',
    signIn: 'Войти',
  },
  formFeedback: {
    required: 'Заполните это поле.',
    invalidValue: 'Проверьте это значение.',
    field: 'Это значение не принято. Проверьте его и повторите попытку.',
    invalid: 'Проверьте отмеченные поля и повторите попытку.',
    failed:
      'Не удалось сохранить. Введённые данные сохранены. Повторите попытку.',
    network:
      'Не удалось подключиться. Проверьте подключение и повторите попытку. Введённые данные сохранены.',
    denied:
      'С текущими правами доступа вы не можете отправить эту форму. Введённые данные сохранены.',
  },
  'deviceApproval.title': 'Авторизация устройства',
  'deviceApproval.description':
    'Командная строка или другое устройство запрашивает вход от вашего имени. Подтверждайте, только если вы сами начали вход.',
  'deviceApproval.enterCode':
    'Введите код, который показывает ваше устройство.',
  'deviceApproval.codeLabel': 'Код',
  'deviceApproval.continue': 'Продолжить',
  'deviceApproval.checking': 'Проверка кода…',
  'deviceApproval.confirm':
    'Убедитесь, что этот код совпадает с кодом на вашем устройстве.',
  'deviceApproval.client': 'Запрос от {{client}}',
  'deviceApproval.approve': 'Подтвердить',
  'deviceApproval.approving': 'Подтверждение…',
  'deviceApproval.deny': 'Отклонить',
  'deviceApproval.denying': 'Отклонение…',
  'deviceApproval.approved':
    'Устройство подтверждено. Вернитесь в терминал, чтобы продолжить; эту страницу можно закрыть.',
  'deviceApproval.denied':
    'Запрос отклонён. Вход на устройстве не выполнен; эту страницу можно закрыть.',
  'deviceApproval.expired':
    'Срок действия кода истёк. Начните вход на устройстве заново.',
  'deviceApproval.invalid':
    'Этот код недействителен. Сверьте его с устройством и повторите попытку.',
  'deviceApproval.notYours':
    'Этот код уже подтверждается другой учётной записью.',
  'deviceApproval.error': 'Что-то пошло не так. Повторите попытку.',
  'deviceApproval.retry': 'Повторить',
  'deviceApproval.otherCode': 'Ввести другой код',
  'auth.welcome': 'С возвращением',
  'auth.loginDescription':
    'Войдите с именем пользователя или эл. почтой и паролем.',
  'auth.registerTitle': 'Создание учётной записи',
  'auth.registerDescription': 'Создайте учётную запись, чтобы начать работу.',
  'auth.registrationAccepted': 'Запрос на регистрацию отправлен',
  'auth.registrationGuidance':
    'Попробуйте войти с отправленными именем пользователя и паролем. Если для этого адреса уже есть учётная запись, новые данные не вступят в силу. Войдите в исходную учётную запись или восстановите пароль. Перед входом выполните инструкции по подтверждению, которые даёт приложение.',
  'auth.forgotTitle': 'Забыли пароль',
  'auth.forgotDescription':
    'Введите адрес эл. почты, и мы отправим ссылку для сброса, если такая учётная запись существует.',
  'auth.passwordResetUnavailable':
    'Самостоятельный сброс пароля не включён. Обратитесь к администратору, чтобы сбросить пароль.',
  'auth.capabilityLoadFailed':
    'Не удалось проверить доступность сброса пароля.',
  'auth.retry': 'Повторить',
  'auth.loading': 'Загрузка',
  'auth.resetDescription': 'Выберите новый пароль для своей учётной записи.',
  'auth.resetTitle': 'Сброс пароля',
  'auth.identifier': 'Имя пользователя или эл. почта',
  'auth.password': 'Пароль',
  'auth.signIn': 'Войти',
  'auth.signingIn': 'Вход…',
  'auth.hidePassword': 'Скрыть пароль',
  'auth.showPassword': 'Показать пароль',
  'auth.forgotLink': 'Забыли пароль?',
  'auth.noAccount': 'Нет учётной записи?',
  'auth.signUp': 'Зарегистрироваться',
  'auth.createAccount': 'Создать учётную запись',
  'auth.creatingAccount': 'Создание учётной записи…',
  'auth.name': 'Имя',
  'auth.username': 'Имя пользователя',
  'auth.email': 'Эл. почта',
  'auth.confirmPassword': 'Подтверждение пароля',
  'auth.existingAccount': 'Уже есть учётная запись?',
  'auth.passwordMismatch': 'Пароли не совпадают.',
  'auth.resetting': 'Сброс…',
  'auth.newPassword': 'Новый пароль',
  'auth.confirmNewPassword': 'Подтверждение нового пароля',
  'auth.invalidResetLink':
    'Эта ссылка для сброса пароля недействительна или устарела.',
  'auth.backToSignIn': 'Назад ко входу',
  'auth.sendResetLink': 'Отправить ссылку для сброса',
  'auth.sending': 'Отправка…',
  'auth.resetSent':
    'Если учётная запись существует, ссылка для сброса отправлена.',
  'auth.rememberPassword': 'Вспомнили пароль?',
  'auth.methods': 'Способы входа',
  'auth.or': 'Или продолжите через',
  'auth.continueWith': 'Продолжить через {provider}',
  'auth.about': 'Об этом приложении',
  'auth.platform': 'ИИ-нативная платформа приложений',
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    'Дайте ИИ гибкий фронтенд-фреймворк, чтобы формировать любой интерфейс, а NocoBase защитит данные, разрешения и управление под ним.',
  'auth.frontend': 'ИИ-нативный фронтенд',
  'auth.frontendDescription':
    'Свободно собирайте интерфейсы на гибком фреймворке.',
  'auth.foundation': 'Основа NocoBase',
  'auth.foundationDescription':
    'Надёжные данные, контроль доступа и управление.',
  'auth.extensible': 'Расширяемость',
  'auth.extensibleDescription':
    'Настраивайте с помощью конфигурации, точек расширения, плагинов или замены отдельных частей исходного кода.',
  'auth.marketingFooter': 'Свобода сверху. Уверенность в основе.',
  'status.loading': 'Загрузка',
  'status.loadingPage': 'Загрузка страницы',
  'status.denied': 'Доступ запрещён',
  'status.pageFailed': 'Не удалось загрузить страницу',
  'status.retry': 'Повторить',
  'status.refreshing': 'Обновление',
  'status.reloadPage': 'Перезагрузить страницу',
  'status.retryFailedDescription':
    'Загрузить по-прежнему не удаётся. Может помочь перезагрузка всей страницы; несохранённые изменения на этой странице могут быть потеряны.',
  'navigation.brandHome': 'Главная NocoCRM',
  'routeOverlay.close': 'Закрыть',
  'routeOverlay.discardTitle': 'Отменить изменения?',
  'routeOverlay.discardDescription': 'Изменения не сохранены и будут потеряны.',
  'routeOverlay.keepEditing': 'Продолжить редактирование',
  'routeOverlay.discard': 'Отменить',
  'status.deniedDescription': 'У вас нет разрешения на доступ: {{label}}.',
  'status.deniedPage': 'У вас нет разрешения на доступ к этой странице.',
  'status.routeFailedDescription':
    'Не удалось загрузить маршрут {{label}} из {{packageName}}.',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: 'На основе шаблона {{name}} v{{version}}',
  },
  appearance: {
    saveFailed: 'Не удалось сохранить настройку. Повторите попытку.',
    title: 'Оформление',
    mode: 'Цветовой режим',
    preset: 'Тема',
    light: 'Светлый',
    dark: 'Тёмный',
    system: 'Системный',
    themes: {
      default: 'Просторная',
      compact: 'Компактная',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: 'Закрыть',
    done: 'Готово',
    save: 'Сохранить',
    cancel: 'Отмена',
    confirm: 'Подтвердить',
    language: 'Язык',
  },
  notices: {
    serverLocaleFallback:
      'Сервер не поддерживает этот язык, поэтому сообщения сервера будут на английском.',
    languageChangeFailed: 'Не удалось сменить язык. Повторите попытку.',
  },
  account: {
    signOutFailed: 'Не удалось выйти. Повторите попытку.',
    openMenu: 'Открыть меню учётной записи',
    fallback: 'Учётная запись',
    signOut: 'Выйти',
    signingOut: 'Выход…',
  },
  listToolbar: {
    filters: 'Фильтры',
    filtersApplied: 'Фильтры (применено: {{count}})',
    removeFilter: 'Убрать фильтр «{{name}}»',
    clear: 'Сбросить фильтры',
    keyword: 'Ключевое слово',
    noMatches: 'Нет совпадений',
    searchPeople: 'Поиск людей',
  },
  navigation: {
    home: 'Обзор',
    resources: 'Ресурсы',
    open: 'Открыть навигацию',
    close: 'Закрыть навигацию',
    expand: 'Развернуть навигацию',
    collapse: 'Свернуть навигацию',
    toggle: 'Развернуть или свернуть навигацию',
    label: 'Навигация приложения',
    description: 'Перейти на страницу этого приложения.',
    breadcrumb: 'Навигационная цепочка',
    breadcrumbMore: 'Показать промежуточные уровни',
    back: 'Назад',
    backTo: 'Назад: {{label}}',
    moreActions: 'Другие действия',
  },
  dataTable: {
    noResults: 'Нет результатов.',
    sortAscending: 'По возрастанию',
    sortDescending: 'По убыванию',
    sort: 'Сортировка',
    sortBy: 'Сортировать по',
    filters: 'Фильтры',
    filtersApplied: 'Фильтры ({{count}})',
    selectPage: 'Выбрать всё на этой странице',
    hideColumn: 'Скрыть',
    view: 'Вид',
    toggleColumns: 'Показать или скрыть столбцы',
    selectedCount: 'Выбрано строк: {{selected}} из {{total}}.',
    rowsPerPage: 'Строк на странице',
    pageOf: 'Страница {{page}} из {{pageCount}}',
    firstPage: 'На первую страницу',
    previousPage: 'На предыдущую страницу',
    nextPage: 'На следующую страницу',
    lastPage: 'На последнюю страницу',
  },
  datePicker: {
    placeholder: 'Выберите дату',
    rangePlaceholder: 'Выберите период',
    clear: 'Очистить',
  },
  flowDiagram: {
    controls: 'Управление схемой',
    fitView: 'Вписать в экран',
    fullscreen: 'Во весь экран',
    exitFullscreen: 'Выйти из полноэкранного режима',
    escapeHint: 'Нажмите Escape, чтобы выйти',
    leavesTo: 'Переходит в',
    arrivesFrom: 'Приходит из',
    otherRoutes: 'Другие пути',
    minimap: 'Обзор схемы',
    configure: 'Настроить',
    overview: 'Обзор схемы',
    actualSize: 'Фактический размер',
    states: 'Состояния',
    transitions: 'Переходы',
    configurable: 'Параметры',
    current: 'Текущее',
    visited: 'Пройдено',
    initial: 'Начальное',
    final: 'Конечное',
    state: 'Состояние',
    zoomOut: 'Уменьшить',
    zoomIn: 'Увеличить',
    fit: 'Вписать в экран',
    empty: 'Нет состояний для отображения.',
    loading: 'Построение схемы…',
    failed: 'Не удалось построить эту схему.',
    nodeHelp: 'Нажмите Enter или Пробел, чтобы выбрать состояние.',
    edgeHelp: 'Нажмите Enter или Пробел, чтобы выбрать переход.',
  },
  loginActivity: {
    heading: 'От первого лида до подписанной сделки.',
    description:
      'Ваша ИИ-команда продаж сопровождает каждый лид и каждую сделку, готовит каждую встречу и каждое согласование, а решение принимаете вы.',
    phases: {
      lead: 'Лид',
      deal: 'Сделка',
      won: 'Закрыто',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'ИИ-сопровождение лидов',
      prepAgent: 'ИИ-подготовка к задачам',
      dealAgent: 'ИИ-сопровождение сделок',
      approvalAgent: 'ИИ-проверка согласований',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'ИИ-захват',
      followUp: 'ИИ-сопровождение',
      pipeline: 'Воронка',
      prep: 'Подготовка к задачам',
      mail: 'Почта',
      approval: 'Согласования',
    },
    timeline: 'Лента',
    lead: {
      kind: 'Лид',
      title: 'Emma Walsh / Northwind Logistics',
      need: 'Диспетчеризация автопарка, 200 грузовиков · из письма',
      grade: 'Категория A',
    },
    deal: {
      kind: 'Сделка',
      title: 'Платформа диспетчеризации автопарка (Enterprise)',
      company: 'Northwind Logistics',
      amount: '$48,000',
      owner: 'Sophie Bennett',
      won: 'Выиграна',
    },
    leadStatuses: {
      new: 'Новый',
      working: 'В работе',
      converted: 'Конвертирован',
    },
    stages: {
      qualification: 'Квалификация',
      proposal: 'Предложение',
      negotiation: 'Переговоры',
      won: 'Выиграна',
    },
    steps: {
      captured: {
        who: 'ИИ',
        what: 'оформил лид из письма',
      },
      leadFollowUp: {
        who: 'ИИ-сопровождение',
        what: 'категория A, позвонить сегодня в 15:00',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'конвертировала лид в сделку',
      },
      prepared: {
        who: 'ИИ',
        what: 'подготовил завтрашнюю демонстрацию на их собственных маршрутах',
      },
      replied: {
        who: 'Emma Walsh',
        what: 'можно оплатить через 60 дней после выставления счёта?',
      },
      dealFollowUp: {
        who: 'ИИ-сопровождение',
        what: 'переход к переговорам; 60 дней требуют согласования',
      },
      reviewed: {
        who: 'ИИ-проверка',
        what: 'одобрить с условиями',
      },
      approved: {
        who: 'Daniel Brooks',
        what: 'одобрил отсрочку платежа на 60 дней',
      },
      won: {
        who: 'Sophie Bennett',
        what: 'подписанный договор получен',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsRuRU,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: 'Бизнес-настройки' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription:
      'Управление учётными записями, доступом и активными сеансами.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: 'Чем Эксперт по продажам может вам помочь?' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmRuRU),
};

// Russian counts in four plural forms (one, few, many, other), while the
// copy has `_one` and `_other` alone; i18next shows English for a form it
// does not find (2 and 5 among them). Every `_other` is worded to fit any
// number ("Сделок: {{count}}"), so it stands for `_few` and `_many` too.
function withRussianPlurals<T>(resource: T): T {
  if (!resource || typeof resource !== 'object') return resource;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(resource)) {
    out[key] = withRussianPlurals(value);
    if (key.endsWith('_other') && typeof value === 'string') {
      const stem = key.slice(0, -'_other'.length);
      out[`${stem}_few`] ??= value;
      out[`${stem}_many`] ??= value;
    }
  }
  return out as T;
}

export default withRussianPlurals(ruRU);
