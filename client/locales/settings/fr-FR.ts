import type { LocaleResource } from '@nocobase/i18n';
import type settingsEnUS from '../system/settings-en-US.js';

// The template's Settings copy (client/locales/system/settings-en-US.ts): the
// prepared Users and Roles pages and the permission editor, in fr-FR.
const settings: LocaleResource<typeof settingsEnUS> = {
  listChanged: 'La liste a changé. Réessayez.',
  setup: {
    title: 'Prérequis de la fonctionnalité',
    checking: 'Vérification de la configuration actuelle…',
    checkAgain: 'Vérifier à nouveau',
    ready: 'Les prérequis vérifiés sont prêts.',
    missing: 'Vérifiez les éléments de configuration ci-dessous.',
    manageMembers: 'Gérer les membres',
    manageMembersFor: 'Gérer les membres de {{role}}',
    unavailable: 'Vérification impossible pour le moment. Réessayez.',
    signIn:
      'Votre session a expiré. Reconnectez-vous pour vérifier la configuration.',
    forbidden:
      "Vous n'avez pas accès à la vérification de cette configuration. Contactez un administrateur.",
    invalid:
      "Ce prérequis n'a pas pu être vérifié. Demandez au mainteneur de l'application de vérifier sa configuration.",
  },
  permissionManagement: 'Gestion des autorisations',
  defaultAccess: { title: 'Périmètres de données par défaut' },
  identityConflict: "Cet e-mail ou ce nom d'utilisateur est déjà utilisé.",
  signInAgain: 'Se reconnecter',
  title: 'Paramètres système',
  back: 'Retour',
  navigation: 'Navigation des paramètres',
  open: 'Ouvrir les paramètres système',
  leave: 'Quitter les paramètres système',
  search: 'Rechercher dans les paramètres',
  clearSearch: 'Effacer la recherche',
  noMatches: 'Aucun paramètre correspondant',
  personal: {
    title: 'Paramètres personnels',
    navigation: 'Navigation des paramètres personnels',
    empty: 'Il n’y a pas encore de paramètres personnels.',
    appearance: {
      title: 'Préférences',
      description:
        'Les mêmes choix que Langue et Thème dans le menu du compte. Ils s’appliquent à vous dans ce navigateur.',
      pageDescription:
        'Choisissez votre langue d’interface, votre jeu de couleurs et votre thème. Les modifications ne s’appliquent qu’à votre compte.',
      languageSection: 'Langue',
      language: 'Langue de l’interface',
      appearanceSection: 'Jeu de couleurs et thème',
      preset: 'Thème',
    },
  },
  home: { empty: 'Aucun paramètre ne vous est encore accessible.' },
  permissionManagementDescription:
    'Définissez ce que chaque rôle peut ouvrir et faire, et les données qu’il peut voir.',
  roles: 'Rôles et autorisations',
  newRole: 'Nouveau rôle',
  editRole: 'Modifier le rôle',
  users: 'Utilisateurs',
  newUser: 'Nouvel utilisateur',
  name: 'Nom',
  enabled: 'Activé',
  disabled: 'Désactivé',
  cancel: 'Annuler',
  saving: 'Enregistrement…',
  confirm: 'Confirmer',
  discardTitle: 'Abandonner les modifications ?',
  discardHint: 'Vos modifications non enregistrées seront perdues.',
  failed: "La requête n'a pas pu aboutir. Réessayez.",
  invalidRequest:
    'Certaines valeurs ne sont pas valides. Vérifiez votre saisie ou vos filtres, puis réessayez.',
  retry: 'Réessayer',
  loading: 'Chargement',
  denied: "Vous n'avez pas accès. Contactez un administrateur.",
  missing: "Cette fiche n'existe pas ou a été supprimée.",
  conflict:
    'La requête est en conflit avec les données actuelles. Consultez la dernière version avant de réessayer.',
  sessionEnded: 'Votre session a expiré. Reconnectez-vous.',
  access: 'Accès',
};

export default settings;
