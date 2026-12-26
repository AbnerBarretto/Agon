import type { ptCommon } from '../pt-BR/common';

export const enCommon: typeof ptCommon = {
  nav: {
    ariaLabel: 'Main navigation',
    today: 'Today',
    routines: 'Routines',
    body: 'Body',
    progress: 'Progress'
  },
  topbar: {
    offlineBadge: 'Offline',
    offlineTitle: 'Offline — your workouts are saved locally and sync once you reconnect',
    enableDark: 'Switch to dark mode',
    enableLight: 'Switch to light mode',
    toggleTheme: 'Toggle theme',
    myProfile: 'My profile',
    openProfileMenu: 'Open profile menu',
    settings: 'Settings',
    signOut: 'Sign out',
    languageLabel: 'Language'
  },
  actions: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    close: 'Close',
    continue: 'Continue',
    gotIt: 'Got it',
    back: 'Back',
    save: 'Save',
    edit: 'Edit',
    delete: 'Delete',
    add: 'Add'
  },
  muscles: {
    chest: 'Chest',
    front_delts: 'Front Delts',
    side_delts: 'Side Delts',
    rear_delts: 'Rear Delts',
    biceps: 'Biceps',
    triceps: 'Triceps',
    forearms: 'Forearms',
    abs: 'Abs',
    obliques: 'Obliques',
    traps: 'Traps',
    lats: 'Lats / Back',
    latsFull: 'Lats (Back)',
    lower_back: 'Lower Back',
    glutes: 'Glutes',
    quads: 'Quads',
    hamstrings: 'Hamstrings',
    hamstringsFull: 'Hamstrings',
    calves: 'Calves',
    general: 'General musculature'
  },
  categories: {
    all: 'All',
    peito: 'Chest',
    costas: 'Back',
    pernas: 'Legs',
    ombros: 'Shoulders',
    bracos: 'Arms',
    core: 'Core',
    coreFull: 'Core / Abs'
  },
  cardioIntensity: {
    leve: 'Light',
    moderado: 'Moderate',
    intenso: 'Intense'
  },
  sharedImport: {
    importedTitle: 'Data imported',
    emptyTitle: 'Empty spreadsheet',
    emptyMsg: 'The spreadsheet ({format}) was recognized, but has no logged workouts yet.',
    importedMsg: '{count} {label} imported from spreadsheet ({format}).',
    sessionSingular: 'workout',
    sessionPlural: 'workouts',
    alreadyImportedMsg: 'All workouts in this spreadsheet were already in your history.',
    invalidCsvTitle: 'Invalid spreadsheet',
    invalidCsvMsg: 'Could not import this file. Please use a Hevy or NoxarFit CSV export.',
    restoredTitle: 'Data restored',
    restoredMsg: 'Your routines, workout history, and logs have been imported.',
    invalidJsonTitle: 'Invalid file',
    invalidJsonMsg: 'Could not read the shared file.'
  }
};
