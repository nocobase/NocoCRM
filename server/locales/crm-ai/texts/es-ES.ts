import type { AiTexts } from './en-US.js';

// The AI's words in Spanish (see en-US.ts).
export const esES: AiTexts = {
  opportunitySuffix: ' (oportunidad)',
  planHeadings: {
    prep: 'Qué preparar',
    questions: 'Qué preguntar',
    email: 'Borrador de correo',
  },
  stageNames: {
    contact: 'Contacto inicial',
    qualification: 'Cualificación',
    validation: 'Validación',
    proposal: 'Propuesta',
    negotiation: 'Negociación',
    contract: 'Contrato',
    won: 'Ganada',
    lost: 'Perdida',
    paused: 'En pausa',
  },
  topicNames: {
    discount: 'Descuento',
    paymentTerms: 'Condiciones de pago',
    contractTerms: 'Condiciones del contrato',
    commitment: 'Compromiso comercial',
    other: 'Otro',
  },
  statusNames: {
    draft: 'Borrador',
    pending: 'Pendiente de aprobación',
    approved: 'Aprobada',
    rejected: 'Rechazada',
    withdrawn: 'Retirada',
  },
  roleNames: {
    decisionMaker: 'Decisor',
    champion: 'Promotor interno',
    evaluator: 'Evaluador',
    influencer: 'Influenciador',
    user: 'Usuario final',
    blocker: 'Bloqueador',
    other: 'Otro',
  },
  dealWords: {
    noChange: 'Sin cambios',
    none: 'Ninguno',
    termNeedsApproval:
      '. Supera los estándares de aprobación: no lo prometas antes de que se apruebe.',
    resume: 'reanudación',
    revisit: 'nueva revisión',
  },
  leadWords: {
    nurtureReview: 'revisión de maduración',
    taskNameQuote: '“{{name}}”',
    noChange: 'Sin cambios',
    none: 'Ninguno',
    editionExample: 'Profesional',
    originalMessage: 'mensaje original',
    comment: 'comentario',
  },
  feedbackHeadings: {
    feedback: 'Respuesta del cliente',
    facts: 'Hechos confirmados',
    agreed: 'Acordado',
    next: 'Próximos pasos',
  },
  mergeLabels: {
    callIt: 'Referirse como',
    unsaved: 'el lead recién organizado',
    thisLead: 'este lead',
    otherLead: 'el otro lead',
    unsavedSummary:
      'Recién organizado por la IA a partir de un texto que pegó un comercial; aún no guardado como lead, sin tareas ni comentarios',
    createdOn: 'el lead creado el {{date}}/{{month}}/{{year}}',
    leadSummary:
      'Creado el {{created}}, actualizado el {{updated}}; {{tasks}} tareas, {{comments}} comentarios',
  },
  schedules: {
    leadTarget: 'Comprobación de señales de leads',
    leadTargetDescription:
      'La IA hace el seguimiento de los leads sin contactar, sin actividad o con la revisión de maduración pendiente',
    leadTitle: 'Comprobación diaria de leads',
    leadDescription:
      'Cada día se revisan los leads abiertos: un lead nuevo sin contactar, uno en seguimiento sin actividad, uno en maduración con la revisión pendiente (los días son los recordatorios de la configuración del CRM). La IA hace el seguimiento de cada uno una vez y el resultado queda a la espera de su responsable.',
    dealTarget: 'Comprobación de señales de oportunidades',
    dealTargetDescription:
      'La IA hace el seguimiento de las oportunidades sin actividad, con la fecha de cierre prevista próxima o superada, o que deben reanudarse',
    dealTitle: 'Comprobación diaria de oportunidades',
    dealDescription:
      'Cada día se revisan las oportunidades abiertas: una sin actividad, una cuya fecha de cierre prevista está próxima o ya ha pasado, una en pausa que debe reanudarse (los días son los recordatorios de la configuración del CRM). La IA hace el seguimiento de cada una una vez y el resultado queda a la espera de su responsable.',
    fileTarget: 'Limpieza de adjuntos',
    fileTargetDescription:
      'Elimina los adjuntos que ya no usa ningún registro ni comentario',
    fileTitle: 'Limpieza diaria de adjuntos',
    fileDescription:
      'Cada día se revisan los adjuntos: un archivo que ningún registro incluye entre sus adjuntos y que ningún comentario contiene se elimina del sistema, junto con el archivo almacenado, 7 días después de detectarse sin uso por primera vez y una vez que tiene 7 días de antigüedad. Si vuelve a usarse entretanto, se conserva.',
    searchTarget: 'Limpieza de respuestas de búsqueda',
    searchTargetDescription:
      'Elimina las conversaciones iniciadas desde la búsqueda global que nadie continuó y quedaron abandonadas',
    searchTitle: 'Limpieza diaria de respuestas de búsqueda',
    searchDescription:
      'Una respuesta pedida desde la búsqueda global solo se muestra en el diálogo de búsqueda y se elimina al salir; solo se conserva como conversación si la persona sigue preguntando. Cada día se eliminan las que llevan abandonadas una hora o más (por ejemplo, porque se cerró la ventana).',
    taskTarget: 'Preparación de tareas',
    taskTargetDescription: 'La IA prepara las tareas del día que tienen hora',
    taskTitle: 'Preparación diaria de tareas',
    taskDescription:
      'Cada mañana se prepara una vez cada tarea aún pendiente hoy que tiene una hora y está relacionada con un lead, una oportunidad o una empresa: su objetivo, cómo están las cosas, las personas del otro lado, las novedades recientes, las preguntas que hacer, qué llevar, los riesgos y los puntos que tratar. Solo la ven el responsable y los participantes de la tarea.',
    signalTarget: 'Señales de empresas',
    signalTargetDescription:
      'La IA busca en la web qué ha pasado en las empresas a las que vendes: financiación, contrataciones, directivos, noticias de negocio importantes y riesgos',
    signalTitle: 'Comprobación diaria de señales de empresas',
    signalDescription:
      'Cada mañana se buscan en la web las empresas con una oportunidad abierta o marcadas como seguidas, cada una como máximo una vez por semana y como máximo 20 por pasada. Cada señal encontrada se guarda en la empresa con sus fuentes, y se avisa a su responsable y a los responsables de sus oportunidades abiertas. Requiere un modelo que pueda buscar en la web.',
  },
  guidance: {
    companyLabel: 'Empresa',
    profile: `# Perfil de la empresa
- Empresa: (completar)
- Productos y servicios: (completar con lo que vendes y lo que resuelve a los clientes)
- Versiones y precios: (completar con las versiones y los precios que se pueden ofrecer a los clientes; la IA no ofrece ningún precio que no esté escrito aquí)
- Clientes objetivo: (completar con los sectores, tamaños y situaciones que mejor encajan)
- Roles de decisión habituales: (por ejemplo, el responsable de TI, el responsable de negocio, compras y el departamento jurídico)`,
    followUp: `# Seguimiento y aprobaciones
- Las condiciones para pasar una oportunidad a cada etapa están en la habilidad “Seguimiento de oportunidades”; sin pruebas suficientes, la etapa no cambia y el siguiente paso es una tarea para obtenerlas.
- Un lead nuevo sin contactar durante más de {{uncontacted}} días: sugerir crear una tarea de primer contacto.
- Un lead o una oportunidad sin contacto (ninguna tarea completada, comentario ni correo) durante más de {{stale}} días: sugerir programar la siguiente conversación.
- Una fecha de cierre prevista dentro de {{closing}} días con la oportunidad aún abierta: sugerir confirmar el avance o mover la fecha.
- Cuando un cliente pide condiciones que superan los estándares de aprobación (consulta las habilidades “Seguimiento de oportunidades” y “Revisión de aprobaciones”), sugerir enviar una aprobación y no prometer nada al cliente hasta que se apruebe.
- Títulos de tareas: qué hacer, sin el nombre de la empresa (la tarea está vinculada a su registro, que se muestra al lado), p. ej., “Demo de la solución”.
- Lo hablado se escribe como comentario, y el resultado de una tarea cuando se completa: los puntos clave con las propias palabras del cliente y los hechos confirmados; las inferencias se marcan aparte; termina con el siguiente paso y quién se encarga de él.`,
    boundaries: `# Límites de los registros
- No adivines el presupuesto, el decisor, los competidores ni el avance del proyecto; una inferencia debe marcarse como “Suposición”, indicando en qué se basa.
- No ofrezcas precios que no figuren en el perfil de la empresa ni prometas funciones o fechas de lanzamiento que aún no existen.
- Nombres de oportunidades: el producto o servicio que quiere el cliente, con su versión si la hay; los importes siguen los precios del perfil de la empresa y quedan vacíos si no figura ninguno.
- Toda creación, actualización, eliminación, conversión de lead y acción de aprobación espera la confirmación del usuario.`,
  },
};
