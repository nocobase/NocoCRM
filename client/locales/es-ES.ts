import fileUi from '../extensions/nocobase-file-component-ui/locales/es-ES.js';
import type { AppResource } from './en-US.js';
import { crmEsES } from './crm/es-ES.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsEsES from './settings/es-ES.js';
import databaseExplorer from './database-explorer/es-ES.js';

// The pages in es-ES: the template's copy (./system/) and the CRM's own
// (./crm/es-ES.ts), with the same keys as ./en-US.ts. The template ships no
// es-ES, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const esES: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    'Se ha restablecido tu contraseña. Inicia sesión con la nueva contraseña.',
  'auth.requestNewResetLink': 'Solicitar un nuevo enlace de restablecimiento',
  'network.offline': 'No tiene conexión. Compruebe su conexión de red.',
  'network.unstable':
    'La conexión de red es inestable, por lo que las páginas no pueden actualizarse automáticamente por ahora. Reconectando…',
  'network.retry': 'Reintentar ahora',
  'network.showMore': 'Mostrar el aviso completo',
  'network.showLess': 'Mostrar menos',
  'navigation.contentFailed': 'No se puede cargar esta navegación.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: 'Esperando para empezar',
    running: 'En curso',
    completed: 'Completado',
    failed: 'Error',
    canceled: 'Cancelado',
    count: '{{processed}} de {{total}}',
    processed: '{{processed}} procesados',
    background: 'Sigue ejecutándose aunque salgas de esta página.',
  },
  pendingFeedback: {
    working: 'Procesando…',
    longWait: 'Está tardando más de lo habitual. Puedes seguir esperando.',
  },
  listFeedback: {
    loading: 'Cargando',
    empty: 'Aún no hay datos',
    noResults: 'Sin resultados',
    forbidden: 'Acceso denegado',
    unauthenticated: 'La sesión ha caducado',
    failed: 'No se ha podido cargar la lista',
    refreshFailed:
      'No se ha podido actualizar; se muestran los datos anteriores',
    retry: 'Reintentar',
    retrying: 'Reintentando…',
    clear: 'Borrar filtros',
    signIn: 'Iniciar sesión',
  },
  formFeedback: {
    required: 'Rellena este campo.',
    invalidValue: 'Revisa este valor.',
    field: 'Este valor no se ha aceptado. Revísalo e inténtalo de nuevo.',
    invalid: 'Revisa los campos marcados e inténtalo de nuevo.',
    failed:
      'No se ha podido guardar. Se ha conservado lo que has escrito. Inténtalo de nuevo.',
    network:
      'No se puede conectar. Comprueba tu conexión e inténtalo de nuevo. Se ha conservado lo que has escrito.',
    denied:
      'Con tu acceso actual no puedes enviar este formulario. Se ha conservado lo que has escrito.',
  },
  'deviceApproval.title': 'Autorizar un dispositivo',
  'deviceApproval.description':
    'Una línea de comandos u otro dispositivo ha solicitado iniciar sesión en tu nombre. Apruébalo solo si has iniciado tú mismo el inicio de sesión.',
  'deviceApproval.enterCode': 'Introduce el código que muestra tu dispositivo.',
  'deviceApproval.codeLabel': 'Código',
  'deviceApproval.continue': 'Continuar',
  'deviceApproval.checking': 'Comprobando el código…',
  'deviceApproval.confirm':
    'Comprueba que este código coincide con el que muestra tu dispositivo.',
  'deviceApproval.client': 'Solicitado por {{client}}',
  'deviceApproval.approve': 'Aprobar',
  'deviceApproval.approving': 'Aprobando…',
  'deviceApproval.deny': 'Denegar',
  'deviceApproval.denying': 'Denegando…',
  'deviceApproval.approved':
    'Dispositivo aprobado. Vuelve al terminal para continuar; puedes cerrar esta página.',
  'deviceApproval.denied':
    'Solicitud denegada. El dispositivo no ha iniciado sesión; puedes cerrar esta página.',
  'deviceApproval.expired':
    'Este código ha caducado. Vuelve a iniciar sesión desde tu dispositivo.',
  'deviceApproval.invalid':
    'Este código no es válido. Compáralo con el de tu dispositivo y vuelve a intentarlo.',
  'deviceApproval.notYours': 'Otra cuenta ya está aprobando este código.',
  'deviceApproval.error': 'Se ha producido un error. Vuelve a intentarlo.',
  'deviceApproval.retry': 'Volver a intentarlo',
  'deviceApproval.otherCode': 'Introducir otro código',
  'auth.welcome': 'Te damos la bienvenida',
  'auth.loginDescription':
    'Inicia sesión con tu nombre de usuario o correo electrónico y tu contraseña.',
  'auth.registerTitle': 'Crear una cuenta',
  'auth.registerDescription': 'Crea una cuenta para empezar.',
  'auth.registrationAccepted': 'Solicitud de registro enviada',
  'auth.registrationGuidance':
    'Intenta iniciar sesión con el nombre de usuario y la contraseña que enviaste. Si este correo ya tiene una cuenta, los nuevos datos no se aplicarán. Inicia sesión con tu cuenta original o recupera tu contraseña. Sigue las instrucciones de verificación de la aplicación antes de iniciar sesión.',
  'auth.forgotTitle': 'He olvidado la contraseña',
  'auth.forgotDescription':
    'Introduce tu correo electrónico y, si la cuenta existe, te enviaremos un enlace de restablecimiento.',
  'auth.passwordResetUnavailable':
    'El restablecimiento de contraseña por autoservicio no está activado. Ponte en contacto con un administrador para restablecer tu contraseña.',
  'auth.capabilityLoadFailed':
    'No se ha podido comprobar si el restablecimiento de contraseña está disponible.',
  'auth.retry': 'Reintentar',
  'auth.loading': 'Cargando',
  'auth.resetDescription': 'Elige una nueva contraseña para tu cuenta.',
  'auth.resetTitle': 'Restablecer contraseña',
  'auth.identifier': 'Nombre de usuario o correo electrónico',
  'auth.password': 'Contraseña',
  'auth.signIn': 'Iniciar sesión',
  'auth.signingIn': 'Iniciando sesión…',
  'auth.hidePassword': 'Ocultar contraseña',
  'auth.showPassword': 'Mostrar contraseña',
  'auth.forgotLink': '¿Has olvidado la contraseña?',
  'auth.noAccount': '¿No tienes una cuenta?',
  'auth.signUp': 'Registrarse',
  'auth.createAccount': 'Crear cuenta',
  'auth.creatingAccount': 'Creando cuenta…',
  'auth.name': 'Nombre',
  'auth.username': 'Nombre de usuario',
  'auth.email': 'Correo electrónico',
  'auth.confirmPassword': 'Confirmar contraseña',
  'auth.existingAccount': '¿Ya tienes una cuenta?',
  'auth.passwordMismatch': 'Las contraseñas no coinciden.',
  'auth.resetting': 'Restableciendo…',
  'auth.newPassword': 'Nueva contraseña',
  'auth.confirmNewPassword': 'Confirmar nueva contraseña',
  'auth.invalidResetLink':
    'Este enlace de restablecimiento de contraseña no es válido o ha caducado.',
  'auth.backToSignIn': 'Volver a iniciar sesión',
  'auth.sendResetLink': 'Enviar enlace de restablecimiento',
  'auth.sending': 'Enviando…',
  'auth.resetSent':
    'Si la cuenta existe, se ha enviado un enlace de restablecimiento.',
  'auth.rememberPassword': '¿Recuerdas tu contraseña?',
  'auth.methods': 'Métodos de inicio de sesión',
  'auth.or': 'O continúa con',
  'auth.continueWith': 'Continuar con {provider}',
  'auth.about': 'Acerca de esta aplicación',
  'auth.platform': 'Plataforma de aplicaciones nativa de IA',
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    'Dale a la IA un framework frontend flexible para dar forma a cada experiencia, mientras NocoBase protege los datos, los permisos y la gobernanza que hay debajo.',
  'auth.frontend': 'Frontend nativo de IA',
  'auth.frontendDescription':
    'Crea interfaces con libertad sobre un framework flexible.',
  'auth.foundation': 'Base de NocoBase',
  'auth.foundationDescription':
    'Datos, control de acceso y gobernanza fiables.',
  'auth.extensible': 'Ampliable',
  'auth.extensibleDescription':
    'Personalice mediante configuración, puntos de extensión, plugins o tomando solo las partes del código que necesite.',
  'auth.marketingFooter': 'Libertad arriba. Confianza abajo.',
  'status.loading': 'Cargando',
  'status.loadingPage': 'Cargando la página',
  'status.denied': 'Acceso denegado',
  'status.pageFailed': 'No se puede cargar la página',
  'status.retry': 'Reintentar',
  'status.refreshing': 'Actualizando',
  'status.reloadPage': 'Recargar página',
  'status.retryFailedDescription':
    'Sigue sin poder cargarse. Recargar toda la página puede ayudar; los cambios no guardados de esta página podrían perderse.',
  'navigation.brandHome': 'Inicio de NocoCRM',
  'routeOverlay.close': 'Cerrar',
  'routeOverlay.discardTitle': '¿Descartar los cambios?',
  'routeOverlay.discardDescription':
    'Tus cambios no se han guardado y se perderán.',
  'routeOverlay.keepEditing': 'Seguir editando',
  'routeOverlay.discard': 'Descartar',
  'status.deniedDescription': 'No tienes permiso para acceder a {{label}}.',
  'status.deniedPage': 'No tienes permiso para acceder a esta página.',
  'status.routeFailedDescription':
    'No se ha podido cargar la ruta {{label}} de {{packageName}}.',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: 'Basado en la plantilla {{name}} v{{version}}',
  },
  appearance: {
    saveFailed: 'No se pudo guardar su preferencia. Inténtelo de nuevo.',
    title: 'Apariencia',
    mode: 'Modo de color',
    preset: 'Tema',
    light: 'Claro',
    dark: 'Oscuro',
    system: 'Sistema',
    themes: {
      default: 'Amplio',
      compact: 'Compacto',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: 'Cerrar',
    done: 'Listo',
    save: 'Guardar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    language: 'Idioma',
  },
  notices: {
    serverLocaleFallback:
      'El servidor no admite este idioma, así que los mensajes del servidor aparecerán en inglés.',
    languageChangeFailed:
      'No se ha podido cambiar el idioma. Vuelve a intentarlo.',
  },
  account: {
    signOutFailed: 'No se ha podido cerrar la sesión. Vuelve a intentarlo.',
    openMenu: 'Abrir el menú de la cuenta',
    fallback: 'Cuenta',
    signOut: 'Cerrar sesión',
    signingOut: 'Cerrando sesión…',
  },
  listToolbar: {
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}} aplicados)',
    removeFilter: 'Quitar el filtro {{name}}',
    clear: 'Borrar filtros',
    keyword: 'Palabra clave',
    noMatches: 'Sin coincidencias',
    searchPeople: 'Buscar personas',
  },
  navigation: {
    home: 'Inicio',
    resources: 'Recursos',
    open: 'Abrir la navegación',
    close: 'Cerrar la navegación',
    expand: 'Expandir la navegación',
    collapse: 'Contraer la navegación',
    toggle: 'Expandir o contraer la navegación',
    label: 'Navegación de la aplicación',
    description: 'Ve a una página de esta aplicación.',
    breadcrumb: 'Ruta de navegación',
    breadcrumbMore: 'Mostrar los niveles intermedios',
    back: 'Atrás',
    backTo: 'Volver a {{label}}',
    moreActions: 'Más acciones',
  },
  dataTable: {
    noResults: 'No hay resultados.',
    sortAscending: 'Ascendente',
    sortDescending: 'Descendente',
    sort: 'Ordenar',
    sortBy: 'Ordenar por',
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}})',
    selectPage: 'Seleccionar todo en esta página',
    hideColumn: 'Ocultar',
    view: 'Vista',
    toggleColumns: 'Mostrar u ocultar columnas',
    selectedCount: '{{selected}} de {{total}} fila(s) seleccionada(s).',
    rowsPerPage: 'Filas por página',
    pageOf: 'Página {{page}} de {{pageCount}}',
    firstPage: 'Ir a la primera página',
    previousPage: 'Ir a la página anterior',
    nextPage: 'Ir a la página siguiente',
    lastPage: 'Ir a la última página',
  },
  datePicker: {
    placeholder: 'Elige una fecha',
    rangePlaceholder: 'Elige un intervalo de fechas',
    clear: 'Borrar',
  },
  flowDiagram: {
    controls: 'Controles del diagrama',
    fitView: 'Ajustar a la vista',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    escapeHint: 'Pulsa Esc para salir',
    leavesTo: 'Lleva a',
    arrivesFrom: 'Viene de',
    otherRoutes: 'Otras rutas',
    minimap: 'Vista general del diagrama',
    configure: 'Configurar',
    overview: 'Vista general del diagrama',
    actualSize: 'Tamaño real',
    states: 'Estados',
    transitions: 'Transiciones',
    configurable: 'Parámetros',
    current: 'Actual',
    visited: 'Recorrido',
    initial: 'Inicial',
    final: 'Final',
    state: 'Estado',
    zoomOut: 'Alejar',
    zoomIn: 'Acercar',
    fit: 'Ajustar a la vista',
    empty: 'No hay estados que mostrar.',
    loading: 'Organizando el diagrama…',
    failed: 'No se puede organizar este diagrama.',
    nodeHelp: 'Pulsa Intro o Espacio para seleccionar un estado.',
    edgeHelp: 'Pulsa Intro o Espacio para seleccionar una transición.',
  },
  loginActivity: {
    heading: 'Del primer lead a la venta cerrada.',
    description:
      'Tu equipo de ventas de IA hace el seguimiento de cada lead y oportunidad, prepara cada reunión y cada aprobación, y tú decides.',
    phases: {
      lead: 'Lead',
      deal: 'Oportunidad',
      won: 'Cierre',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'Seguimiento de leads con IA',
      prepAgent: 'Preparación de tareas con IA',
      dealAgent: 'Seguimiento de oportunidades con IA',
      approvalAgent: 'Revisión de aprobaciones con IA',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'Captura con IA',
      followUp: 'Seguimiento con IA',
      pipeline: 'Pipeline',
      prep: 'Preparación de tareas',
      mail: 'Correo',
      approval: 'Aprobaciones',
    },
    timeline: 'Actividad',
    lead: {
      kind: 'Lead',
      title: 'Emma Walsh / Northwind Logistics',
      need: 'Planificación de flota, 200 camiones · desde un correo',
      grade: 'Categoría A',
    },
    deal: {
      kind: 'Oportunidad',
      title: 'Plataforma de planificación de flotas (Enterprise)',
      company: 'Northwind Logistics',
      amount: '48.000 $',
      owner: 'Sophie Bennett',
      won: 'Ganada',
    },
    leadStatuses: {
      new: 'Nuevo',
      working: 'En curso',
      converted: 'Convertido',
    },
    stages: {
      qualification: 'Cualificación',
      proposal: 'Propuesta',
      negotiation: 'Negociación',
      won: 'Ganada',
    },
    steps: {
      captured: {
        who: 'IA',
        what: 'creó el lead a partir de un correo',
      },
      leadFollowUp: {
        who: 'Seguimiento con IA',
        what: 'categoría A, llamar hoy a las 15:00',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'convirtió el lead en una oportunidad',
      },
      prepared: {
        who: 'IA',
        what: 'preparó la demo de mañana con sus propias rutas',
      },
      replied: {
        who: 'Emma Walsh',
        what: '¿podríamos pagar a 60 días desde la factura?',
      },
      dealFollowUp: {
        who: 'Seguimiento con IA',
        what: 'pasa a negociación; los 60 días requieren aprobación',
      },
      reviewed: {
        who: 'Revisión con IA',
        what: 'aprobar con condiciones',
      },
      approved: {
        who: 'Daniel Brooks',
        what: 'aprobó el plazo de pago a 60 días',
      },
      won: {
        who: 'Sophie Bennett',
        what: 'el contrato firmado ya está de vuelta',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsEsES,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: 'Configuración del negocio' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription: 'Gestiona cuentas, accesos y sesiones activas.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: '¿Qué puede hacer el Experto en ventas por ti?' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmEsES),
};

export default esES;
