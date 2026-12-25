export type AppRoute = 'landing' | 'app' | 'download' | 'privacy' | 'terms' | 'delete-account';
export type AppTab = 'treino' | 'rotinas' | 'mapa' | 'progresso';

export function resolveAppRoute(
  pathname: string,
  search: string,
  options?: { isNative?: boolean; isStandalone?: boolean }
): AppRoute {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  if (path === '/privacidade' || path === '/privacy') return 'privacy';
  if (path === '/termos' || path === '/terms') return 'terms';
  if (path === '/excluir-conta' || path === '/delete-account') return 'delete-account';

  if (options?.isNative || options?.isStandalone) {
    return 'app';
  }

  if (params.get('install') === '1' || path === '/install' || path === '/download') {
    return 'download';
  }

  if (path === '/app' || path.startsWith('/app/')) {
    return 'app';
  }

  return 'landing';
}

export function resolveAppTab(pathname: string): AppTab {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';

  if (path === '/app/rotinas' || path.startsWith('/app/rotinas/')) {
    return 'rotinas';
  }
  if (
    path === '/app/corpo' ||
    path.startsWith('/app/corpo/') ||
    path === '/app/mapa' ||
    path.startsWith('/app/mapa/')
  ) {
    return 'mapa';
  }
  if (
    path === '/app/evolucao' ||
    path.startsWith('/app/evolucao/') ||
    path === '/app/progresso' ||
    path.startsWith('/app/progresso/')
  ) {
    return 'progresso';
  }

  return 'treino';
}

export function getTabPath(tab: AppTab): string {
  switch (tab) {
    case 'rotinas':
      return '/app/rotinas';
    case 'mapa':
      return '/app/corpo';
    case 'progresso':
      return '/app/evolucao';
    case 'treino':
    default:
      return '/app';
  }
}

export function getRoutePath(route: AppRoute, tab: AppTab = 'treino'): string {
  switch (route) {
    case 'landing':
      return '/';
    case 'download':
      return '/download';
    case 'privacy':
      return '/privacidade';
    case 'terms':
      return '/termos';
    case 'delete-account':
      return '/excluir-conta';
    case 'app':
    default:
      return getTabPath(tab);
  }
}
