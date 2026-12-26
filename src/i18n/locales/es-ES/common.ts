import type { ptCommon } from '../pt-BR/common';

export const esCommon: typeof ptCommon = {
  nav: {
    ariaLabel: 'Navegación principal',
    today: 'Hoy',
    routines: 'Rutinas',
    body: 'Cuerpo',
    progress: 'Progreso'
  },
  topbar: {
    offlineBadge: 'Sin conexión',
    offlineTitle: 'Sin internet — tus entrenamientos se guardan localmente y se sincronizan al reconectar',
    enableDark: 'Activar modo oscuro',
    enableLight: 'Activar modo claro',
    toggleTheme: 'Cambiar tema',
    myProfile: 'Mi perfil',
    openProfileMenu: 'Abrir menú de perfil',
    settings: 'Configuración',
    signOut: 'Cerrar sesión',
    languageLabel: 'Idioma'
  },
  actions: {
    confirm: 'Confirmar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    continue: 'Continuar',
    gotIt: 'Entendido',
    back: 'Volver',
    save: 'Guardar',
    edit: 'Editar',
    delete: 'Eliminar',
    add: 'Añadir'
  },
  muscles: {
    chest: 'Pecho',
    front_delts: 'Deltoides anterior',
    side_delts: 'Deltoides lateral',
    rear_delts: 'Deltoides posterior',
    biceps: 'Bíceps',
    triceps: 'Tríceps',
    forearms: 'Antebrazos',
    abs: 'Abdomen',
    obliques: 'Oblicuos',
    traps: 'Trapecios',
    lats: 'Espalda',
    latsFull: 'Dorsales (Espalda)',
    lower_back: 'Lumbar',
    glutes: 'Glúteos',
    quads: 'Cuádriceps',
    hamstrings: 'Isquios',
    hamstringsFull: 'Isquiotibiales',
    calves: 'Gemelos',
    general: 'Musculatura general'
  },
  categories: {
    all: 'Todos',
    peito: 'Pecho',
    costas: 'Espalda',
    pernas: 'Piernas',
    ombros: 'Hombros',
    bracos: 'Brazos',
    core: 'Core',
    coreFull: 'Core / Abdomen'
  },
  cardioIntensity: {
    leve: 'Suave',
    moderado: 'Moderado',
    intenso: 'Intenso'
  },
  sharedImport: {
    importedTitle: 'Datos importados',
    emptyTitle: 'Hoja sin entrenamientos',
    emptyMsg: 'La hoja ({format}) fue reconocida, pero aún no tiene ningún entrenamiento registrado.',
    importedMsg: '{count} {label} de la hoja ({format}).',
    sessionSingular: 'sesión importada',
    sessionPlural: 'sesiones importadas',
    alreadyImportedMsg: 'Todas las sesiones de la hoja ya estaban registradas en tu historial.',
    invalidCsvTitle: 'Hoja inválida',
    invalidCsvMsg: 'No se pudo importar este archivo. Usa un archivo CSV de Hevy o NoxarFit.',
    restoredTitle: 'Datos restaurados',
    restoredMsg: 'Tus rutinas, historial y registros fueron importados correctamente.',
    invalidJsonTitle: 'Archivo inválido',
    invalidJsonMsg: 'No se pudo leer el archivo compartido.'
  }
};
