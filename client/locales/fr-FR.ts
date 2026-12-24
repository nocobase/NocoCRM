import fileUi from '../extensions/nocobase-file-component-ui/locales/fr-FR.js';
import type { AppResource } from './en-US.js';
import { crmFrFR } from './crm/fr-FR.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsFrFR from './settings/fr-FR.js';
import databaseExplorer from './database-explorer/fr-FR.js';

// The pages in fr-FR: the template's copy (./system/) and the CRM's own
// (./crm/fr-FR.ts), with the same keys as ./en-US.ts. The template ships no
// fr-FR, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const frFR: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    'Votre mot de passe a été réinitialisé. Connectez-vous avec votre nouveau mot de passe.',
  'auth.requestNewResetLink': 'Demander un nouveau lien de réinitialisation',
  'network.offline': 'Vous êtes hors ligne. Vérifiez votre connexion réseau.',
  'network.unstable':
    'La connexion réseau est instable : les pages ne peuvent pas s’actualiser automatiquement pour le moment. Reconnexion…',
  'network.retry': 'Réessayer maintenant',
  'network.showMore': 'Afficher l’avis complet',
  'network.showLess': 'Afficher moins',
  'navigation.contentFailed': 'Impossible de charger cette navigation.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: 'En attente de démarrage',
    running: 'En cours',
    completed: 'Terminé',
    failed: 'Échec',
    canceled: 'Annulé',
    count: '{{processed}} sur {{total}}',
    processed: '{{processed}} traités',
    background: 'Cela continue si vous quittez cette page.',
  },
  pendingFeedback: {
    working: 'Traitement…',
    longWait:
      'Cela prend plus de temps que d’habitude. Vous pouvez continuer à patienter.',
  },
  listFeedback: {
    loading: 'Chargement',
    empty: 'Aucune donnée pour l’instant',
    noResults: 'Aucun résultat',
    forbidden: 'Accès refusé',
    unauthenticated: 'Session expirée',
    failed: 'Impossible de charger la liste',
    refreshFailed:
      'Échec de l’actualisation ; affichage des données précédentes',
    retry: 'Réessayer',
    retrying: 'Nouvelle tentative…',
    clear: 'Effacer les filtres',
    signIn: 'Se connecter',
  },
  formFeedback: {
    required: 'Renseignez ce champ.',
    invalidValue: 'Vérifiez cette valeur.',
    field: 'Cette valeur a été refusée. Vérifiez-la et réessayez.',
    invalid: 'Vérifiez les champs signalés et réessayez.',
    failed:
      'Enregistrement impossible. Votre saisie a été conservée. Réessayez.',
    network:
      'Connexion impossible. Vérifiez votre connexion et réessayez. Votre saisie a été conservée.',
    denied:
      'Votre accès actuel ne vous permet pas d’envoyer ce formulaire. Votre saisie a été conservée.',
  },
  'deviceApproval.title': 'Autoriser un appareil',
  'deviceApproval.description':
    "Une ligne de commande ou un autre appareil demande à se connecter en votre nom. N'approuvez que si vous avez vous-même lancé la connexion.",
  'deviceApproval.enterCode': 'Saisissez le code affiché par votre appareil.',
  'deviceApproval.codeLabel': 'Code',
  'deviceApproval.continue': 'Continuer',
  'deviceApproval.checking': 'Vérification du code…',
  'deviceApproval.confirm':
    'Vérifiez que ce code correspond à celui affiché par votre appareil.',
  'deviceApproval.client': 'Demandé par {{client}}',
  'deviceApproval.approve': 'Approuver',
  'deviceApproval.approving': 'Approbation…',
  'deviceApproval.deny': 'Refuser',
  'deviceApproval.denying': 'Refus…',
  'deviceApproval.approved':
    'Appareil approuvé. Revenez à votre terminal pour continuer ; vous pouvez fermer cette page.',
  'deviceApproval.denied':
    "Demande refusée. L'appareil n'a pas été connecté ; vous pouvez fermer cette page.",
  'deviceApproval.expired':
    'Ce code a expiré. Relancez la connexion sur votre appareil.',
  'deviceApproval.invalid':
    "Ce code n'est pas valide. Comparez-le à celui de votre appareil et réessayez.",
  'deviceApproval.notYours':
    "Ce code est déjà en cours d'approbation par un autre compte.",
  'deviceApproval.error': 'Une erreur est survenue. Réessayez.',
  'deviceApproval.retry': 'Réessayer',
  'deviceApproval.otherCode': 'Saisir un autre code',
  'auth.welcome': 'Bon retour parmi nous',
  'auth.loginDescription':
    "Connectez-vous avec votre nom d'utilisateur ou votre e-mail et votre mot de passe.",
  'auth.registerTitle': 'Créer un compte',
  'auth.registerDescription': 'Créez un compte pour commencer.',
  'auth.registrationAccepted': 'Demande d’inscription envoyée',
  'auth.registrationGuidance':
    'Essayez de vous connecter avec le nom d’utilisateur et le mot de passe envoyés. Si un compte existe déjà pour cette adresse e-mail, les nouvelles informations ne seront pas prises en compte. Connectez-vous avec votre compte d’origine ou récupérez votre mot de passe. Suivez les instructions de vérification de l’application avant de vous connecter.',
  'auth.forgotTitle': 'Mot de passe oublié',
  'auth.forgotDescription':
    'Saisissez votre e-mail ; si le compte existe, nous vous enverrons un lien de réinitialisation.',
  'auth.passwordResetUnavailable':
    "La réinitialisation du mot de passe en libre-service n'est pas activée. Contactez un administrateur pour réinitialiser votre mot de passe.",
  'auth.capabilityLoadFailed':
    'Impossible de vérifier si la réinitialisation du mot de passe est disponible.',
  'auth.retry': 'Réessayer',
  'auth.loading': 'Chargement',
  'auth.resetDescription':
    'Choisissez un nouveau mot de passe pour votre compte.',
  'auth.resetTitle': 'Réinitialiser le mot de passe',
  'auth.identifier': "Nom d'utilisateur ou e-mail",
  'auth.password': 'Mot de passe',
  'auth.signIn': 'Se connecter',
  'auth.signingIn': 'Connexion…',
  'auth.hidePassword': 'Masquer le mot de passe',
  'auth.showPassword': 'Afficher le mot de passe',
  'auth.forgotLink': 'Mot de passe oublié ?',
  'auth.noAccount': "Vous n'avez pas de compte ?",
  'auth.signUp': "S'inscrire",
  'auth.createAccount': 'Créer un compte',
  'auth.creatingAccount': 'Création du compte…',
  'auth.name': 'Nom',
  'auth.username': "Nom d'utilisateur",
  'auth.email': 'E-mail',
  'auth.confirmPassword': 'Confirmer le mot de passe',
  'auth.existingAccount': 'Vous avez déjà un compte ?',
  'auth.passwordMismatch': 'Les mots de passe ne correspondent pas.',
  'auth.resetting': 'Réinitialisation…',
  'auth.newPassword': 'Nouveau mot de passe',
  'auth.confirmNewPassword': 'Confirmer le nouveau mot de passe',
  'auth.invalidResetLink':
    'Ce lien de réinitialisation du mot de passe est invalide ou a expiré.',
  'auth.backToSignIn': 'Retour à la connexion',
  'auth.sendResetLink': 'Envoyer le lien de réinitialisation',
  'auth.sending': 'Envoi…',
  'auth.resetSent':
    'Si le compte existe, un lien de réinitialisation a été envoyé.',
  'auth.rememberPassword': 'Vous vous souvenez de votre mot de passe ?',
  'auth.methods': 'Méthodes de connexion',
  'auth.or': 'Ou continuer avec',
  'auth.continueWith': 'Continuer avec {provider}',
  'auth.about': 'À propos de cette application',
  'auth.platform': "Plateforme d'applications native IA",
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    "Offrez à l'IA un framework frontend flexible pour façonner chaque expérience, tandis que NocoBase sécurise en profondeur les données, les autorisations et la gouvernance.",
  'auth.frontend': 'Frontend natif IA',
  'auth.frontendDescription':
    'Composez librement des interfaces sur un framework flexible.',
  'auth.foundation': 'Socle NocoBase',
  'auth.foundationDescription':
    'Données, contrôle d’accès et gouvernance fiables.',
  'auth.extensible': 'Extensible',
  'auth.extensibleDescription':
    "Personnalisez par la configuration, les points d'extension, les plugins ou la reprise de parties du code source.",
  'auth.marketingFooter': 'Liberté en surface. Confiance en profondeur.',
  'status.loading': 'Chargement',
  'status.loadingPage': 'Chargement de la page',
  'status.denied': 'Accès refusé',
  'status.pageFailed': 'Impossible de charger la page',
  'status.retry': 'Réessayer',
  'status.refreshing': 'Actualisation',
  'status.reloadPage': 'Recharger la page',
  'status.retryFailedDescription':
    'Le chargement échoue encore. Recharger toute la page peut aider ; les modifications non enregistrées de cette page pourraient être perdues.',
  'navigation.brandHome': 'Accueil NocoCRM',
  'routeOverlay.close': 'Fermer',
  'routeOverlay.discardTitle': 'Abandonner les modifications ?',
  'routeOverlay.discardDescription':
    'Vos modifications n’ont pas été enregistrées et seront perdues.',
  'routeOverlay.keepEditing': 'Continuer la modification',
  'routeOverlay.discard': 'Abandonner',
  'status.deniedDescription': "Vous n'êtes pas autorisé à accéder à {{label}}.",
  'status.deniedPage': "Vous n'êtes pas autorisé à accéder à cette page.",
  'status.routeFailedDescription':
    "La route {{label}} de {{packageName}} n'a pas pu être chargée.",
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: 'Basé sur le modèle {{name}} v{{version}}',
  },
  appearance: {
    saveFailed:
      'Impossible d’enregistrer votre préférence. Veuillez réessayer.',
    title: 'Apparence',
    mode: 'Mode de couleur',
    preset: 'Thème',
    light: 'Clair',
    dark: 'Sombre',
    system: 'Système',
    themes: {
      default: 'Aéré',
      compact: 'Compact',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: 'Fermer',
    done: 'Terminé',
    save: 'Enregistrer',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    language: 'Langue',
  },
  notices: {
    serverLocaleFallback:
      'Le serveur ne prend pas en charge cette langue ; les messages du serveur seront donc en anglais.',
    languageChangeFailed:
      'Impossible de changer de langue. Veuillez réessayer.',
  },
  account: {
    signOutFailed: 'Impossible de se déconnecter. Veuillez réessayer.',
    openMenu: 'Ouvrir le menu du compte',
    fallback: 'Compte',
    signOut: 'Se déconnecter',
    signingOut: 'Déconnexion…',
  },
  listToolbar: {
    filters: 'Filtres',
    filtersApplied: 'Filtres ({{count}} appliqués)',
    removeFilter: 'Retirer le filtre {{name}}',
    clear: 'Effacer les filtres',
    keyword: 'Mot-clé',
    noMatches: 'Aucune correspondance',
    searchPeople: 'Rechercher des personnes',
  },
  navigation: {
    home: 'Accueil',
    resources: 'Ressources',
    open: 'Ouvrir la navigation',
    close: 'Fermer la navigation',
    expand: 'Déplier la navigation',
    collapse: 'Replier la navigation',
    toggle: 'Déplier ou replier la navigation',
    label: "Navigation de l'application",
    description: 'Accédez à une page de cette application.',
    breadcrumb: "Fil d'Ariane",
    breadcrumbMore: 'Afficher les niveaux intermédiaires',
    back: 'Retour',
    backTo: 'Retour à {{label}}',
    moreActions: 'Plus d’actions',
  },
  dataTable: {
    noResults: 'Aucun résultat.',
    sortAscending: 'Croissant',
    sortDescending: 'Décroissant',
    sort: 'Trier',
    sortBy: 'Trier par',
    filters: 'Filtres',
    filtersApplied: 'Filtres ({{count}})',
    selectPage: 'Tout sélectionner sur cette page',
    hideColumn: 'Masquer',
    view: 'Affichage',
    toggleColumns: 'Afficher les colonnes',
    selectedCount: '{{selected}} ligne(s) sélectionnée(s) sur {{total}}.',
    rowsPerPage: 'Lignes par page',
    pageOf: 'Page {{page}} sur {{pageCount}}',
    firstPage: 'Aller à la première page',
    previousPage: 'Aller à la page précédente',
    nextPage: 'Aller à la page suivante',
    lastPage: 'Aller à la dernière page',
  },
  datePicker: {
    placeholder: 'Choisir une date',
    rangePlaceholder: 'Choisir une période',
    clear: 'Effacer',
  },
  flowDiagram: {
    controls: 'Commandes du diagramme',
    fitView: 'Ajuster à la vue',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    escapeHint: 'Appuyez sur Échap pour quitter',
    leavesTo: 'Mène à',
    arrivesFrom: 'Vient de',
    otherRoutes: 'Autres chemins',
    minimap: 'Aperçu du diagramme',
    configure: 'Configurer',
    overview: 'Aperçu du diagramme',
    actualSize: 'Taille réelle',
    states: 'États',
    transitions: 'Transitions',
    configurable: 'Paramètres',
    current: 'Actuel',
    visited: 'Parcouru',
    initial: 'Initial',
    final: 'Final',
    state: 'État',
    zoomOut: 'Zoom arrière',
    zoomIn: 'Zoom avant',
    fit: 'Ajuster à la vue',
    empty: 'Aucun état à afficher.',
    loading: 'Mise en page du diagramme…',
    failed: 'Impossible de mettre en page ce diagramme.',
    nodeHelp: 'Appuyez sur Entrée ou Espace pour sélectionner un état.',
    edgeHelp: 'Appuyez sur Entrée ou Espace pour sélectionner une transition.',
  },
  loginActivity: {
    heading: 'Du premier prospect à la signature.',
    description:
      'Votre équipe commerciale IA suit chaque prospect et chaque opportunité, prépare chaque rendez-vous et chaque approbation, et vous prenez la décision.',
    phases: {
      lead: 'Prospect',
      deal: 'Opportunité',
      won: 'Conclue',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'Suivi des prospects IA',
      prepAgent: 'Préparation des tâches IA',
      dealAgent: 'Suivi des opportunités IA',
      approvalAgent: 'Revue des approbations IA',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'Saisie IA',
      followUp: 'Suivi IA',
      pipeline: 'Pipeline',
      prep: 'Préparation des tâches',
      mail: 'E-mail',
      approval: 'Approbations',
    },
    timeline: 'Chronologie',
    lead: {
      kind: 'Prospect',
      title: 'Emma Walsh / Northwind Logistics',
      need: 'Répartition de flotte, 200 camions · depuis un e-mail',
      grade: 'Niveau A',
    },
    deal: {
      kind: 'Opportunité',
      title: 'Plateforme de répartition de flotte (Entreprise)',
      company: 'Northwind Logistics',
      amount: '48 000 $',
      owner: 'Sophie Bennett',
      won: 'Gagnée',
    },
    leadStatuses: {
      new: 'Nouveau',
      working: 'En cours',
      converted: 'Converti',
    },
    stages: {
      qualification: 'Qualification',
      proposal: 'Proposition',
      negotiation: 'Négociation',
      won: 'Gagnée',
    },
    steps: {
      captured: {
        who: 'IA',
        what: 'a créé le prospect à partir d’un e-mail',
      },
      leadFollowUp: {
        who: 'Suivi IA',
        what: 'niveau A, appeler aujourd’hui à 15 h',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'a converti le prospect en opportunité',
      },
      prepared: {
        who: 'IA',
        what: 'a préparé la démo de demain sur leurs propres itinéraires',
      },
      replied: {
        who: 'Emma Walsh',
        what: 'pourrions-nous payer à 60 jours après facture ?',
      },
      dealFollowUp: {
        who: 'Suivi IA',
        what: 'passage en négociation ; les 60 jours exigent une approbation',
      },
      reviewed: {
        who: 'Analyse IA',
        what: 'approuver sous conditions',
      },
      approved: {
        who: 'Daniel Brooks',
        what: 'a approuvé le délai de 60 jours',
      },
      won: {
        who: 'Sophie Bennett',
        what: 'le contrat signé est revenu',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsFrFR,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: 'Configuration métier' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription: 'Gérer les comptes, les accès et les sessions actives.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: 'Que peut faire l’Expert commercial pour vous ?' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmFrFR),
};

export default frFR;
