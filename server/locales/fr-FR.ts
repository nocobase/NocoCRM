import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: 'Nettoyer les reçus d’envoi',
      description:
        'Supprime les reçus expirés qui empêchent les envois en double.',
    },
    leadSignals: {
      title: 'Contrôle quotidien des prospects',
      description:
        'L’IA relance les prospects non contactés, au point mort ou à réexaminer. Les responsables décident des suggestions.',
    },
    leadPoolRecall: {
      title: 'Retour quotidien au vivier',
      description:
        'Remet dans le vivier les prospects au point mort et prévient leurs responsables la veille. Ne s’exécute que si l’option est activée dans les paramètres métier.',
    },
    dealSignals: {
      title: 'Contrôle quotidien des opportunités',
      description:
        'L’IA relance les opportunités au point mort, proches ou au-delà de leur date de clôture prévue, ou à reprendre. Les responsables décident des suggestions.',
    },
    fileSweep: {
      title: 'Nettoyage quotidien des pièces jointes',
      description:
        'Supprime les pièces jointes qu’aucune fiche ni aucun commentaire n’utilise depuis 7 jours.',
    },
    searchAnswerSweep: {
      title: 'Nettoyage quotidien des réponses de recherche',
      description:
        'Supprime les réponses de l’IA demandées depuis la recherche globale et restées sans suite.',
    },
    taskPreparation: {
      title: 'Préparation quotidienne des tâches',
      description:
        'L’IA prépare les tâches du jour qui ont une heure et sont liées à un prospect, une opportunité ou une entreprise. Seuls le responsable et les participants voient le résultat.',
    },
    companySignals: {
      title: 'Contrôle quotidien des signaux d’entreprise',
      description:
        'L’IA cherche sur le web l’actualité des entreprises suivies ou ayant une opportunité ouverte, au plus une fois par semaine chacune. Nécessite un modèle capable de chercher sur le web.',
    },
  },
};

export default locale;
