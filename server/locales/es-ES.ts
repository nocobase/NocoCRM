import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: 'Limpiar los comprobantes de envío',
      description:
        'Elimina los comprobantes caducados que evitan envíos duplicados.',
    },
    leadSignals: {
      title: 'Revisión diaria de leads',
      description:
        'La IA hace seguimiento de los leads sin contactar, estancados o pendientes de revisión de maduración. Los responsables deciden sobre las sugerencias.',
    },
    leadPoolRecall: {
      title: 'Devolución diaria a la bolsa de leads',
      description:
        'Devuelve los leads estancados a la bolsa y avisa a sus responsables el día anterior. Solo se ejecuta si está activado en la configuración del negocio.',
    },
    dealSignals: {
      title: 'Revisión diaria de oportunidades',
      description:
        'La IA hace seguimiento de las oportunidades estancadas, cerca o pasadas de su fecha de cierre prevista, o pendientes de reanudar. Los responsables deciden sobre las sugerencias.',
    },
    fileSweep: {
      title: 'Limpieza diaria de adjuntos',
      description:
        'Elimina los adjuntos que ningún registro ni comentario ha usado en 7 días.',
    },
    searchAnswerSweep: {
      title: 'Limpieza diaria de respuestas de búsqueda',
      description:
        'Elimina las respuestas de la IA pedidas desde la búsqueda global que nadie continuó.',
    },
    taskPreparation: {
      title: 'Preparación diaria de tareas',
      description:
        'La IA prepara las tareas del día con hora vinculadas a un lead, una oportunidad o una empresa. Solo el responsable y los participantes ven el resultado.',
    },
    companySignals: {
      title: 'Revisión diaria de señales de empresas',
      description:
        'La IA busca en la web novedades de las empresas con una oportunidad abierta o en seguimiento, como máximo una vez por semana cada una. Necesita un modelo que pueda buscar en la web.',
    },
  },
};

export default locale;
