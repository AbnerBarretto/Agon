import type { ptPublic } from '../pt-BR/public';

export const esPublic: typeof ptPublic = {
  auth: {
    subtitle: 'Tu diario de entrenamiento minimalista',
    loginTab: 'Iniciar sesión',
    registerTab: 'Crear cuenta',
    nameLabel: '¿Cómo te llamamos?',
    namePlaceholder: 'Ej: Lucas',
    emailLabel: 'Correo',
    emailPlaceholder: 'tu@correo.com',
    passwordLabel: 'Contraseña',
    passwordPlaceholder: '••••••••',
    loginSubmit: 'Entrar en NoxarFit',
    registerSubmit: 'Crear cuenta y empezar',
    offlineNote: 'Tus entrenamientos se guardan offline en el dispositivo y se sincronizan en la nube al conectarte.',
    fillEmailPassword: 'Introduce tu correo y contraseña para continuar.',
    fillName: 'Escribe tu nombre para identificar tus entrenamientos.',
    passwordMin: 'La contraseña debe tener al menos 8 caracteres.',
    consentAria: 'Aceptar Términos de Uso y Política de Privacidad',
    consentPrefix: 'He leído y acepto los',
    consentTermsLink: 'Términos de Uso',
    consentAnd: 'y la',
    consentPrivacyLink: 'Política de Privacidad',
    consentRequired: 'Acepta los Términos de Uso y la Política de Privacidad para crear tu cuenta.'
  },
  landing: {
    privacyNav: 'Privacidad',
    continueWorkout: 'Continuar entrenamiento',
    signIn: 'Entrar',
    eyebrow: 'Web App & Android',
    titleLine1: 'Entrena con Enfoque.',
    titleLine2: 'Registra, Evoluciona, Controla y Supérate.',
    subtitle:
      'Tu app minimalista de gimnasio. Registra series, cargas y progreso muscular en segundos — funciona 100% offline y se sincroniza automáticamente en la nube.',
    openMyAgon: 'Abrir mi NoxarFit',
    openWebApp: 'Abrir Web App',
    downloadAndroid: 'Descargar en Android',
    installApp: 'Instalar App',
    featuresAria: 'Funciones de NoxarFit',
    feat1Title: 'Memoria de Cargas',
    feat1Desc: 'Tus últimos pesos y repeticiones se cargan automáticamente para superar tu sesión anterior.',
    feat2Title: 'Mapa Muscular 2D',
    feat2Desc: 'Visualiza los grupos musculares trabajados y sigue tu volumen semanal.',
    feat3Title: 'Temporizador de Descanso',
    feat3Desc: 'Cuenta regresiva automática tras cada serie, precisa incluso con la pantalla bloqueada.',
    feat4Title: 'Offline-First + Nube',
    feat4Desc: 'Entrena sin señal en el gimnasio; tus datos se sincronizan automáticamente después.',
    footerCopy: '© {year} NoxarFit • Aplicación de Entrenamiento Minimalista',
    footerWebApp: 'Web App',
    footerPrivacy: 'Política de Privacidad',
    footerTerms: 'Términos de Uso',
    footerDeleteAccount: 'Eliminar Cuenta',
    installDialogTitle: 'Instalar NoxarFit',
    installDialogAndroid: 'Android / Chrome',
    installDialogAndroidStep: 'toca el menú ⋮ y elige Instalar aplicación.',
    installDialogIos: 'iPhone (Safari)',
    installDialogIosStep: 'toca Compartir y luego Añadir a pantalla de inicio.',
    installDialogOpenNow: 'Abrir NoxarFit ahora'
  },
  download: {
    title: 'Tu entrenamiento, directo al grano.',
    subtitle: 'Instala NoxarFit directo en tu móvil sin tienda de aplicaciones. Funciona offline y se sincroniza en la nube.',
    installDirectBtn: 'Instalar aplicación',
    installedNote: 'NoxarFit instalado • Entrar',
    iosTitle: 'Cómo instalar en iPhone (Safari)',
    iosStep1: 'En Safari, toca el botón Compartir en la barra inferior.',
    iosStep2: 'Desliza y toca Añadir a pantalla de inicio.',
    iosStep3: 'Confirma tocando Añadir en la esquina superior derecha.',
    androidTitle: 'Cómo instalar en Android (Chrome)',
    androidStep1: 'En Chrome, toca el menú ⋮ (arriba a la derecha).',
    androidStep2: 'Toca Instalar aplicación o Añadir a pantalla de inicio.',
    androidStep3: 'Confirma para crear el acceso directo de NoxarFit.',
    openInBrowserBtn: 'Ya la instalé / Entrar'
  },
  pwaBanner: {
    title: 'Instalar NoxarFit en el Móvil',
    descDefault: 'Acceso rápido offline desde tu pantalla de inicio',
    descIos: 'En Safari, toca Compartir ↑ y luego "Añadir a pantalla de inicio"',
    installBtn: 'Instalar',
    howBtn: '¿Cómo?',
    iosStepsTitle: 'Instalar en iPhone / iPad',
    iosStepsBody: 'En Safari, toca el botón Compartir y elige "Añadir a pantalla de inicio".',
    iosStepsConfirm: 'Entendido'
  },
  legal: {
    backHomeAria: 'Volver al inicio de NoxarFit',
    homeBtn: 'Inicio',
    openAppBtn: 'Abrir App',
    privacyUpdated: 'Última actualización: Diciembre de 2026',
    privacyTitle: 'Política de Privacidad — NoxarFit',
    privacyS1Title: '1. Datos que recopilamos y bases legales (LGPD)',
    privacyS1Intro:
      'NoxarFit recopila únicamente los datos necesarios para ofrecer el registro de entrenamientos y sincronización segura, conforme a la LGPD (Ley 13.709/2018):',
    privacyS1Item1:
      'Datos de cuenta (Ejecución de contrato): nombre, correo electrónico y registro de aceptación de Términos y Privacidad.',
    privacyS1Item2:
      'Datos de entrenamiento (Ejecución de contrato): rutinas, ejercicios personalizados, sesiones, cargas, repeticiones y notas.',
    privacyS1Item3:
      'Datos opcionales de salud y recordatorios (Consentimiento específico): peso corporal opcional y preferencias de notificaciones, revocables en cualquier momento.',
    privacyS2Title: '2. Almacenamiento, proveedores y transferencia internacional',
    privacyS2Item1:
      'Los datos se guardan localmente en tu dispositivo (localStorage e IndexedDB) para funcionar 100% offline.',
    privacyS2Item2:
      'Con internet, se sincronizan vía HTTPS en una base de datos protegida con Row Level Security (RLS) en Supabase.',
    privacyS2Item3:
      'Subprocesadores y transferencia internacional: utilizamos Supabase (autenticación y base en la nube) y Vercel (alojamiento Web App), bajo cifrado TLS y salvaguardas contractuales.',
    privacyS2Item4: 'No vendemos, alquilamos ni compartimos tus datos personales con terceros ni redes publicitarias.',
    privacyS3Title: '3. Permisos de la app Android',
    privacyS3Item1:
      'Notificaciones (opcional): para avisar el fin del descanso y enviar recordatorios locales de entrenamiento y racha, configurables en Configuración.',
    privacyS3Item2: 'Vibración (Haptics): para respuesta táctil al completar series y terminar descansos.',
    privacyS4Title: '4. Tus derechos, retención y eliminación de cuenta',
    privacyS4Body:
      'Tienes derecho a acceso, corrección, portabilidad (CSV/JSON), revocación de consentimiento y eliminación permanente desde la app (Perfil → Configuración → Eliminar mi cuenta) o en',
    privacyS4Retention:
      'Retención: tus datos se conservan solo mientras tu cuenta esté activa y se eliminan de forma inmediata e irreversible tras la baja, salvo obligación legal.',
    privacyS5Title: '5. Responsable, DPO y menores de edad',
    privacyS5Controller:
      'Responsable y Delegado de Protección de Datos (DPO): Equipo NoxarFit — canal oficial: contato@NoxarFit.app (respuesta en hasta 15 días).',
    privacyS5Minors:
      'Menores de edad: NoxarFit está dirigido a mayores de 16 años. Si se detecta registro sin autorización legal, eliminaremos los datos de inmediato escribiendo a contato@NoxarFit.app.',
    readTermsBtn: 'Leer Términos de Uso',
    termsTitle: 'Términos de Uso — NoxarFit',
    termsS1Title: '1. Objeto y licencia de uso',
    termsS1Body:
      'NoxarFit ofrece un diario minimalista de entrenamiento (Web App y Android) con funcionamiento offline-first y sincronización opcional en la nube para uso personal.',
    termsS2Title: '2. Aviso de salud y responsabilidad física',
    termsS2Body:
      'NoxarFit es una herramienta de registro de entrenamientos y no sustituye asesoramiento médico, nutricional ni de profesionales de la educación física. Entrena respetando tus límites.',
    termsS3Title: '3. Cuenta, datos y disponibilidad',
    termsS3Body:
      'Eres responsable de la confidencialidad de tus credenciales y de los datos registrados. Recomendamos exportar copias periódicas en JSON/CSV desde Configuración.',
    termsS4Title: '4. Cancelación, cambios y contacto',
    termsS4Body:
      'Puedes eliminar tu cuenta y todos tus datos en cualquier momento desde la app o escribiendo a contato@NoxarFit.app.',
    deleteEyebrow: 'Control de tus datos',
    deleteTitle: 'Eliminación de Cuenta y Datos — NoxarFit',
    deleteS1Title: 'Cómo eliminar tu cuenta desde la app o Web App',
    deleteS1Step1: 'Abre NoxarFit e inicia sesión.',
    deleteS1Step2: 'Toca el icono de Perfil y luego el engranaje de Configuración.',
    deleteS1Step3: 'Desliza hasta el final o entra en Centro de Cuenta → Seguridad y privacidad.',
    deleteS1Step4: 'Toca Eliminar mi cuenta y confirma.',
    deleteS2Title: 'Qué se elimina permanentemente',
    deleteS2Item1: 'Tu perfil (nombre, correo, consentimiento y credenciales).',
    deleteS2Item2: 'Todas tus rutinas, historial, registros de peso y ejercicios personalizados en la nube.',
    deleteS2Item3: 'Los datos locales en caché (localStorage e IndexedDB) de este dispositivo.',
    deleteS2Note:
      'La eliminación en la nube es inmediata e irreversible. Si necesitas ayuda, escribe a contato@NoxarFit.app desde tu correo registrado.',
    deleteGoAppBtn: 'Ir a la App para eliminar cuenta',
    deleteReadPrivacyBtn: 'Leer Política de Privacidad'
  }
};
