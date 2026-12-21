import type { LocaleResource } from '@nocobase/i18n';
import type settingsEnUS from '../system/settings-en-US.js';

// The template's Settings copy (client/locales/system/settings-en-US.ts): the
// prepared Users and Roles pages and the permission editor, in ru-RU.
const settings: LocaleResource<typeof settingsEnUS> = {
  listChanged: 'Список изменился. Повторите попытку.',
  setup: {
    title: 'Предварительные условия функции',
    checking: 'Проверка текущей конфигурации…',
    checkAgain: 'Проверить снова',
    ready: 'Проверенные предварительные условия выполнены.',
    missing: 'Проверьте пункты конфигурации ниже.',
    manageMembers: 'Управление участниками',
    manageMembersFor: 'Управление участниками роли {{role}}',
    unavailable: 'Сейчас проверить не удаётся. Повторите попытку.',
    signIn: 'Ваш сеанс истёк. Войдите снова, чтобы проверить конфигурацию.',
    forbidden:
      'У вас нет доступа для проверки этой конфигурации. Обратитесь к администратору.',
    invalid:
      'Это предварительное условие не удалось проверить. Попросите разработчиков приложения проверить его конфигурацию.',
  },
  permissionManagement: 'Управление разрешениями',
  defaultAccess: { title: 'Области данных по умолчанию' },
  identityConflict: 'Эта эл. почта или имя пользователя уже используется.',
  signInAgain: 'Войти снова',
  title: 'Системные настройки',
  back: 'Назад',
  navigation: 'Навигация по настройкам',
  open: 'Открыть настройки системы',
  leave: 'Выйти из настроек системы',
  search: 'Поиск по настройкам',
  clearSearch: 'Очистить поиск',
  noMatches: 'Подходящих настроек нет',
  personal: {
    title: 'Личные настройки',
    navigation: 'Навигация по личным настройкам',
    empty: 'Личных настроек пока нет.',
    appearance: {
      title: 'Предпочтения',
      description:
        'Те же параметры, что «Язык» и «Тема» в меню учётной записи; они действуют для вас в этом браузере.',
      pageDescription:
        'Выберите язык интерфейса, цветовую схему и тему. Изменения действуют только для вашей учётной записи.',
      languageSection: 'Язык',
      language: 'Язык интерфейса',
      appearanceSection: 'Цветовая схема и тема',
      preset: 'Тема',
    },
  },
  home: { empty: 'Доступных вам настроек пока нет.' },
  permissionManagementDescription:
    'Задайте, что каждая роль может открывать и делать и какие данные видеть.',
  roles: 'Роли и разрешения',
  newRole: 'Новая роль',
  editRole: 'Изменить роль',
  users: 'Пользователи',
  newUser: 'Новый пользователь',
  name: 'Имя',
  enabled: 'Включён',
  disabled: 'Отключён',
  cancel: 'Отмена',
  saving: 'Сохранение…',
  confirm: 'Подтвердить',
  discardTitle: 'Отменить изменения?',
  discardHint: 'Ваши несохранённые изменения будут потеряны.',
  failed: 'Не удалось выполнить запрос. Повторите попытку.',
  invalidRequest:
    'Некоторые значения недопустимы. Проверьте введённые данные или фильтры и повторите попытку.',
  retry: 'Повторить',
  loading: 'Загрузка',
  denied: 'У вас нет доступа. Обратитесь к администратору.',
  missing: 'Эта запись не существует или удалена.',
  conflict:
    'Запрос конфликтует с текущими данными. Проверьте актуальную запись, прежде чем повторить попытку.',
  sessionEnded: 'Ваш сеанс завершён. Войдите снова.',
  access: 'Доступ',
};

export default settings;
