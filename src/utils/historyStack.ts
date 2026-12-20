import { useEffect, useId, useRef } from 'react';
import {
  getTabPath,
  resolveAppRoute,
  resolveAppTab,
  type AppRoute,
  type AppTab
} from './routing';

export interface AgonHistoryState {
  __agon: true;
  route: AppRoute;
  tab: AppTab;
  layers: string[];
}

export interface NavigationSnapshot {
  route: AppRoute;
  tab: AppTab;
}

export interface HistoryEnvOptions {
  isNative?: boolean;
  isStandalone?: boolean;
}

export interface NavigateOptions extends HistoryEnvOptions {
  replace?: boolean;
}

interface ActiveLayerEntry {
  id: string;
  onBack: () => void;
}

function isAgonHistoryState(value: unknown): value is AgonHistoryState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return candidate.__agon === true && Array.isArray(candidate.layers);
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function getCurrentUrl(): string {
  if (typeof window === 'undefined') return '/app';
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

class AgonHistoryStackManager {
  private initialized = false;
  private envOptions: HistoryEnvOptions = {};
  private snapshot: NavigationSnapshot = { route: 'app', tab: 'treino' };
  private activeLayers: ActiveLayerEntry[] = [];
  private pushedLayerIds: string[] = [];
  private listeners = new Set<(snapshot: NavigationSnapshot) => void>();
  private shrinkScheduled = false;
  private pendingReplaceAfterShrink: { path: string; state: AgonHistoryState } | null = null;
  private boundPopState: ((event: PopStateEvent) => void) | null = null;
  private guardSyncTimer: ReturnType<typeof setTimeout> | null = null;

  private makeState(layers: string[]): AgonHistoryState {
    return {
      __agon: true,
      route: this.snapshot.route,
      tab: this.snapshot.tab,
      layers: [...layers]
    };
  }

  private notifyListeners(): void {
    const current = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(current);
    }
  }

  private ensureListener(): void {
    if (typeof window === 'undefined' || this.boundPopState !== null) return;
    this.boundPopState = (event: PopStateEvent) => this.handlePopState(event);
    window.addEventListener('popstate', this.boundPopState);
  }

  public initialize(options?: HistoryEnvOptions): NavigationSnapshot {
    if (options) {
      this.envOptions = { ...options };
    }

    if (typeof window === 'undefined') {
      this.initialized = true;
      return this.getSnapshot();
    }

    this.ensureListener();

    const route = resolveAppRoute(
      window.location.pathname,
      window.location.search,
      this.envOptions
    );
    const tab = resolveAppTab(window.location.pathname);
    this.snapshot = { route, tab };

    const existing = window.history.state;
    if (
      !this.initialized ||
      !isAgonHistoryState(existing) ||
      existing.route !== route ||
      existing.tab !== tab ||
      !arraysEqual(existing.layers, this.pushedLayerIds)
    ) {
      window.history.replaceState(this.makeState(this.pushedLayerIds), '', getCurrentUrl());
    }

    this.initialized = true;
    return this.getSnapshot();
  }

  public getSnapshot(): NavigationSnapshot {
    return { ...this.snapshot };
  }

  public getActiveLayerIds(): string[] {
    return this.activeLayers.map((l) => l.id);
  }

  public getPushedLayerIds(): string[] {
    return [...this.pushedLayerIds];
  }

  public subscribe(listener: (snapshot: NavigationSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public navigate(path: string, options?: NavigateOptions): NavigationSnapshot {
    if (!this.initialized) {
      this.initialize(options);
    } else if (options && (options.isNative !== undefined || options.isStandalone !== undefined)) {
      this.envOptions = {
        isNative: options.isNative ?? this.envOptions.isNative,
        isStandalone: options.isStandalone ?? this.envOptions.isStandalone
      };
    }

    const qIdx = path.indexOf('?');
    const pathname = qIdx >= 0 ? path.slice(0, qIdx) : path;
    const search = qIdx >= 0 ? path.slice(qIdx) : '';

    const nextRoute = resolveAppRoute(pathname, search, this.envOptions);
    const nextTab = nextRoute === 'app' ? resolveAppTab(pathname) : this.snapshot.tab;

    if (typeof window !== 'undefined') {
      const currentPathAndSearch = `${window.location.pathname}${window.location.search}`;
      if (
        !options?.replace &&
        this.pushedLayerIds.length === 0 &&
        currentPathAndSearch === path &&
        nextRoute === this.snapshot.route &&
        nextTab === this.snapshot.tab
      ) {
        return this.getSnapshot();
      }
    }

    this.snapshot = { route: nextRoute, tab: nextTab };
    const nextState: AgonHistoryState = {
      __agon: true,
      route: nextRoute,
      tab: nextTab,
      layers: []
    };

    if (typeof window !== 'undefined') {
      const prevLayerDepth = this.pushedLayerIds.length;
      this.pushedLayerIds = [];

      if (options?.replace) {
        if (prevLayerDepth === 0) {
          window.history.replaceState(nextState, '', path);
        } else {
          this.pendingReplaceAfterShrink = { path, state: nextState };
          if (prevLayerDepth === 1) {
            window.history.back();
          } else {
            window.history.go(-prevLayerDepth);
          }
        }
      } else if (prevLayerDepth === 0) {
        window.history.pushState(nextState, '', path);
      } else if (prevLayerDepth === 1) {
        window.history.replaceState(nextState, '', path);
      } else {
        const excess = prevLayerDepth - 1;
        this.pendingReplaceAfterShrink = { path, state: nextState };
        if (excess === 1) {
          window.history.back();
        } else {
          window.history.go(-excess);
        }
      }
    }

    this.notifyListeners();
    return this.getSnapshot();
  }

  public navigateTab(tab: AppTab, options?: NavigateOptions): NavigationSnapshot {
    return this.navigate(getTabPath(tab), options);
  }

  public activateLayer(layerId: string, onBack: () => void): void {
    if (!this.initialized) {
      this.initialize(this.envOptions);
    }

    const existingIdx = this.activeLayers.findIndex((l) => l.id === layerId);
    if (existingIdx >= 0) {
      this.activeLayers[existingIdx].onBack = onBack;
    } else {
      this.activeLayers.push({ id: layerId, onBack });
    }

    this.syncLayersForwardOrInPlace();
  }

  public deactivateLayer(layerId: string): void {
    const next = this.activeLayers.filter((l) => l.id !== layerId);
    if (next.length === this.activeLayers.length) return;
    this.activeLayers = next;
    this.scheduleShrinkReconcile();
  }

  private syncLayersForwardOrInPlace(): void {
    if (typeof window === 'undefined') return;

    const desiredIds = this.activeLayers.map((l) => l.id);
    const pushedCount = this.pushedLayerIds.length;
    const desiredCount = desiredIds.length;

    if (desiredCount > pushedCount) {
      if (pushedCount > 0 && !arraysEqual(this.pushedLayerIds, desiredIds.slice(0, pushedCount))) {
        this.pushedLayerIds = desiredIds.slice(0, pushedCount);
        window.history.replaceState(this.makeState(this.pushedLayerIds), '', getCurrentUrl());
      }

      for (let i = pushedCount; i < desiredCount; i += 1) {
        this.pushedLayerIds = desiredIds.slice(0, i + 1);
        window.history.pushState(this.makeState(this.pushedLayerIds), '', getCurrentUrl());
      }
      return;
    }

    if (desiredCount === pushedCount && desiredCount > 0) {
      if (!arraysEqual(this.pushedLayerIds, desiredIds)) {
        this.pushedLayerIds = [...desiredIds];
        window.history.replaceState(this.makeState(this.pushedLayerIds), '', getCurrentUrl());
      }
    }
  }

  private scheduleShrinkReconcile(): void {
    if (this.shrinkScheduled) return;
    this.shrinkScheduled = true;

    queueMicrotask(() => {
      this.shrinkScheduled = false;
      this.reconcileShrink();
    });
  }

  private reconcileShrink(): void {
    if (typeof window === 'undefined') return;

    const desiredIds = this.activeLayers.map((l) => l.id);
    const pushedCount = this.pushedLayerIds.length;
    const desiredCount = desiredIds.length;

    if (desiredCount < pushedCount) {
      const delta = pushedCount - desiredCount;
      this.pushedLayerIds = [...desiredIds];
      if (delta === 1) {
        window.history.back();
      } else {
        window.history.go(-delta);
      }
      return;
    }

    this.syncLayersForwardOrInPlace();
  }

  private handlePopState(event: PopStateEvent): void {
    if (typeof window === 'undefined') return;

    if (this.pendingReplaceAfterShrink) {
      const pending = this.pendingReplaceAfterShrink;
      this.pendingReplaceAfterShrink = null;
      window.history.replaceState(pending.state, '', pending.path);
      return;
    }

    const state = isAgonHistoryState(event.state) ? event.state : null;

    if (this.pushedLayerIds.length > 0) {
      const targetLayers = state ? state.layers : this.pushedLayerIds.slice(0, -1);

      if (arraysEqual(targetLayers, this.pushedLayerIds)) {
        this.syncLayersForwardOrInPlace();
        return;
      }

      if (targetLayers.length < this.pushedLayerIds.length) {
        const poppedIds: string[] = [];
        while (this.pushedLayerIds.length > targetLayers.length) {
          const topId = this.pushedLayerIds.pop();
          if (topId) poppedIds.push(topId);
        }

        for (const id of poppedIds) {
          const layer = this.activeLayers.find((l) => l.id === id);
          if (layer) {
            layer.onBack();
          }
        }

        if (this.guardSyncTimer !== null) {
          clearTimeout(this.guardSyncTimer);
        }
        this.guardSyncTimer = setTimeout(() => {
          this.guardSyncTimer = null;
          this.syncLayersForwardOrInPlace();
        }, 0);
        return;
      }

      // Forward navigation into an unmounted overlay entry: normalize state
      window.history.replaceState(this.makeState(this.pushedLayerIds), '', getCurrentUrl());
      return;
    }

    // No pushed overlays currently tracked
    const nextRoute = resolveAppRoute(
      window.location.pathname,
      window.location.search,
      this.envOptions
    );
    const nextTab =
      nextRoute === 'app'
        ? state?.tab ?? resolveAppTab(window.location.pathname)
        : this.snapshot.tab;

    if (state && state.layers.length > this.activeLayers.length) {
      this.snapshot = { route: nextRoute, tab: nextTab };
      window.history.replaceState(this.makeState([]), '', getCurrentUrl());
      this.notifyListeners();
      return;
    }

    if (nextRoute !== this.snapshot.route || nextTab !== this.snapshot.tab) {
      this.snapshot = { route: nextRoute, tab: nextTab };
      this.notifyListeners();
    }
  }

  public handleHardwareBack(canGoBack: boolean): boolean {
    if (typeof window === 'undefined') return false;

    if (this.activeLayers.length > 0 || this.pushedLayerIds.length > 0 || canGoBack) {
      window.history.back();
      return true;
    }

    if (this.snapshot.route === 'app' && this.snapshot.tab !== 'treino') {
      this.navigateTab('treino', { replace: true });
      return true;
    }

    if (
      (this.envOptions.isNative || this.envOptions.isStandalone) &&
      this.snapshot.route !== 'app'
    ) {
      this.navigate('/app', { replace: true });
      return true;
    }

    return false;
  }

  public resetForTests(): void {
    if (this.guardSyncTimer !== null) {
      clearTimeout(this.guardSyncTimer);
      this.guardSyncTimer = null;
    }
    if (typeof window !== 'undefined' && this.boundPopState !== null) {
      window.removeEventListener('popstate', this.boundPopState);
      this.boundPopState = null;
    }
    this.initialized = false;
    this.envOptions = {};
    this.snapshot = { route: 'app', tab: 'treino' };
    this.activeLayers = [];
    this.pushedLayerIds = [];
    this.listeners.clear();
    this.shrinkScheduled = false;
    this.pendingReplaceAfterShrink = null;
  }
}

export const agonHistory = new AgonHistoryStackManager();

export function useHistoryLayer(
  isActive: boolean,
  onBack: () => void,
  label = 'layer'
): void {
  const reactId = useId();
  const layerId = `${label}-${reactId}`;
  const onBackRef = useRef(onBack);

  useEffect(() => {
    onBackRef.current = onBack;
  });

  useEffect(() => {
    if (!isActive) return;
    agonHistory.activateLayer(layerId, () => onBackRef.current());
    return () => {
      agonHistory.deactivateLayer(layerId);
    };
  }, [isActive, layerId]);
}
