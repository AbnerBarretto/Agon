import type { ptPublic } from '../pt-BR/public';

export const enPublic: typeof ptPublic = {
  auth: {
    subtitle: 'Your minimalist workout log',
    loginTab: 'Sign in',
    registerTab: 'Create account',
    nameLabel: 'What should we call you?',
    namePlaceholder: 'e.g. Alex, Jordan...',
    emailLabel: 'Email',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'At least 4 characters',
    loginSubmit: 'Sign in to NoxarFit',
    registerSubmit: 'Start training',
    offlineNote: 'Your workouts are saved offline on this device and sync to the cloud when connected.',
    fillEmailPassword: 'Enter your email and password.',
    fillName: 'Enter your name to create an account.',
    passwordMin: 'Password must be at least 8 characters.',
    consentAria: 'Accept Terms of Use and Privacy Policy',
    consentPrefix: 'I agree to the',
    consentTermsLink: 'Terms of Use',
    consentAnd: 'and',
    consentPrivacyLink: 'Privacy Policy',
    consentRequired: 'Please accept the Terms of Use and Privacy Policy to create your account.'
  },
  landing: {
    privacyNav: 'Privacy',
    continueWorkout: 'Continue training',
    signIn: 'Sign in',
    eyebrow: 'Web App & Android',
    titleLine1: 'Train with Focus.',
    titleLine2: 'Log, Progress, Track & Outlift.',
    subtitle:
      'Your minimalist gym tracker. Log sets, weights, and muscle volume in seconds — works 100% offline in the gym and syncs automatically to the cloud when you are back online.',
    openMyAgon: 'Open my NoxarFit',
    openWebApp: 'Open Web App',
    downloadAndroid: 'Get on Android',
    installApp: 'Install App',
    featuresAria: 'NoxarFit features',
    feat1Title: 'Previous Load Memory',
    feat1Desc: 'Your previous weights and reps are pre-filled so you can beat your last session.',
    feat2Title: '2D Muscle Map',
    feat2Desc: 'Visualize trained muscle groups and track weekly sets and total volume.',
    feat3Title: 'Rest Timer',
    feat3Desc: 'Automatic countdown after every set, accurate even with your screen locked.',
    feat4Title: 'Offline-First + Cloud',
    feat4Desc: 'Train with zero signal in any gym basement; your logs sync automatically later.',
    footerCopy: '© {year} NoxarFit • Minimalist Workout Tracker',
    footerWebApp: 'Web App',
    footerPrivacy: 'Privacy Policy',
    footerTerms: 'Terms of Use',
    footerDeleteAccount: 'Delete Account',
    installDialogTitle: 'Install NoxarFit',
    installDialogAndroid: 'Android / Chrome',
    installDialogAndroidStep: 'tap the ⋮ menu and choose Install app.',
    installDialogIos: 'iPhone (Safari)',
    installDialogIosStep: 'tap Share and then Add to Home Screen.',
    installDialogOpenNow: 'Open NoxarFit now'
  },
  download: {
    title: 'NoxarFit on your phone',
    subtitle: 'Install as a native-feel app to train offline with zero distractions in the gym.',
    installDirectBtn: 'Install NoxarFit now',
    installedNote: 'Or open the app already installed on your home screen.',
    iosTitle: 'How to install on iPhone (Safari)',
    iosStep1: 'Tap the Share icon in the Safari bottom bar.',
    iosStep2: 'Scroll down and tap Add to Home Screen.',
    iosStep3: 'Confirm by tapping Add in the top right corner.',
    androidTitle: 'How to install on Android (Chrome)',
    androidStep1: 'Tap the ⋮ menu in the top right corner of Chrome.',
    androidStep2: 'Select Install app or Add to Home screen.',
    androidStep3: 'Confirm to create the NoxarFit app icon.',
    openInBrowserBtn: 'Continue in browser'
  },
  pwaBanner: {
    title: 'Install NoxarFit on Phone',
    descDefault: 'Fast offline access right from your home screen',
    descIos: 'In Safari, tap Share ↑ and then "Add to Home Screen"',
    installBtn: 'Install',
    howBtn: 'How?',
    iosStepsTitle: 'Install on iPhone / iPad',
    iosStepsBody: 'In Safari, tap the Share button (square with upward arrow) and select "Add to Home Screen".',
    iosStepsConfirm: 'Got it'
  },
  legal: {
    backHomeAria: 'Back to NoxarFit home',
    homeBtn: 'Home',
    openAppBtn: 'Open App',
    privacyUpdated: 'Last updated: December 2026',
    privacyTitle: 'Privacy Policy — NoxarFit',
    privacyS1Title: '1. Data we collect & legal bases (LGPD)',
    privacyS1Intro:
      'NoxarFit collects only the data strictly needed to provide workout logging and secure cloud sync, in compliance with Brazilian LGPD (Law 13.709/2018) and Google Play policies:',
    privacyS1Item1:
      'Account data (Contract performance): name, email address, and acceptance timestamp of our Terms and Privacy Policy.',
    privacyS1Item2:
      'Workout data (Contract performance): routines, custom exercises, finished sessions, weights, reps, and session notes.',
    privacyS1Item3:
      'Optional health & reminder data (Explicit consent): optional bodyweight logs and reminder preferences, both optional and revocable anytime.',
    privacyS2Title: '2. Storage, processors & international transfer',
    privacyS2Item1:
      'Data is stored locally on your device (localStorage and IndexedDB) for 100% offline operation at the gym.',
    privacyS2Item2:
      'When online with an active account, data syncs over HTTPS to a database protected by authentication and user isolation (Row Level Security — RLS) on Supabase.',
    privacyS2Item3:
      'Subprocessors & international transfer: we use Supabase (auth and cloud database) and Vercel (Web App hosting), which may process data on servers outside Brazil under TLS encryption and contractual safeguards.',
    privacyS2Item4: 'We do not sell, rent, or share your personal data with third parties or ad networks.',
    privacyS3Title: '3. Android app permissions',
    privacyS3Item1:
      'Notifications (optional): used to alert you when your rest timer finishes and to deliver local workout and streak reminders, fully configurable or removable in Settings.',
    privacyS3Item2: 'Vibration (Haptics): used for tactile feedback when completing sets and finishing rest.',
    privacyS4Title: '4. Your rights, retention & account deletion',
    privacyS4Body:
      'You have the right to access, correct, export (CSV/JSON portability), revoke consent, contact data authorities, or permanently delete your account anytime inside the app (Profile → Settings → Delete my account) or at',
    privacyS4Retention:
      'Retention: your data is kept only while your account is active and is immediately and irreversibly erased upon deletion, unless retention is required by law.',
    privacyS5Title: '5. Data Controller, DPO contact & minors',
    privacyS5Controller:
      'Data Controller & Privacy Officer (DPO): NoxarFit Team — official privacy and support email: contato@NoxarFit.app (response within 15 days).',
    privacyS5Minors:
      'Minors: NoxarFit is intended for users aged 16 and older. If data from a minor without parental authorization is reported to contato@NoxarFit.app, it will be deleted immediately.',
    readTermsBtn: 'Read Terms of Use',
    termsTitle: 'Terms of Use — NoxarFit',
    termsS1Title: '1. Service & license',
    termsS1Body:
      'NoxarFit provides a minimalist workout tracker (Web App and Android) with offline-first storage and optional cloud sync. We grant you a personal, revocable, non-exclusive license for individual use.',
    termsS2Title: '2. Health & fitness disclaimer',
    termsS2Body:
      'NoxarFit is a workout logging and tracking tool. It does not provide medical advice, clinical diagnosis, or replace certified medical or fitness professionals. Train safely within your physical limits.',
    termsS3Title: '3. Account, data & availability',
    termsS3Body:
      'You are responsible for keeping your credentials secure and for the data you log. While NoxarFit prioritizes offline reliability and cloud sync, we recommend periodic JSON/CSV backups from Settings.',
    termsS4Title: '4. Termination, updates & contact',
    termsS4Body:
      'You may delete your account and all data anytime via the app or by contacting contato@NoxarFit.app. Material updates to these Terms will be communicated in-app.',
    deleteEyebrow: 'Your data control',
    deleteTitle: 'Account & Data Deletion — NoxarFit',
    deleteS1Title: 'How to delete your account immediately in the app or Web App',
    deleteS1Step1: 'Open NoxarFit (on Android or Web App) and sign in to your account.',
    deleteS1Step2: 'Tap the Profile icon in the top right to open your Progress tab.',
    deleteS1Step3: 'Tap the Settings gear icon in the top right.',
    deleteS1Step4: 'Scroll down and tap Delete my account (or Account Hub → Security and privacy) and confirm.',
    deleteS2Title: 'What is permanently removed',
    deleteS2Item1: 'Your profile (name, email, consent metadata, and authentication credentials).',
    deleteS2Item2:
      'All your workout routines, session history, bodyweight logs, and custom exercises synced to the cloud.',
    deleteS2Item3: 'Cached local data (localStorage and IndexedDB) on your current device.',
    deleteS2Note:
      'Cloud deletion is immediate and irreversible. If you need assistance or cannot access the app, email contato@NoxarFit.app from your registered address.',
    deleteGoAppBtn: 'Open App to delete account',
    deleteReadPrivacyBtn: 'Read Privacy Policy'
  }
};
