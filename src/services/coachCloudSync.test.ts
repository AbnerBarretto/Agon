import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  acceptCoachInviteInCloud,
  extractCoachInviteSlug,
  getPendingCoachInvite,
  pushAssessmentToCloud,
  pushAssignedRoutineToCloud,
  savePendingCoachInvite,
  syncCoachProfileToCloud
} from './coachCloudSync';
import * as supabaseModule from './supabaseClient';
import { buildPhysicalAssessment } from './assessmentEngine';

describe('coachCloudSync', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('extracts and persists valid coach invite slugs from query params', () => {
    expect(extractCoachInviteSlug('?convite=joao-personal')).toBe('joao-personal');
    expect(extractCoachInviteSlug('?invite=Abner-Fit')).toBe('abner-fit');
    expect(extractCoachInviteSlug('?convite=bad slug!')).toBeNull();
    expect(extractCoachInviteSlug('')).toBeNull();

    savePendingCoachInvite('joao-personal');
    expect(getPendingCoachInvite()).toBe('joao-personal');
    savePendingCoachInvite(null);
    expect(getPendingCoachInvite()).toBeNull();
  });

  it('gracefully falls back when Supabase client is not configured', async () => {
    vi.spyOn(supabaseModule, 'getSupabaseClient').mockReturnValue(null);

    expect(
      await syncCoachProfileToCloud('c1', 'abner', {
        whatsapp: '',
        cref: '',
        planName: 'Plano Grátis',
        studentLimit: 3
      })
    ).toEqual({ synced: false, reason: 'not_configured' });

    expect(await acceptCoachInviteInCloud('abner')).toEqual({
      synced: false,
      reason: 'not_configured'
    });

    expect(
      await pushAssignedRoutineToCloud('c1', 's1', {
        id: 'r1',
        name: 'PPL',
        days: [],
        createdAt: '2026-12-26'
      })
    ).toEqual({ synced: false, reason: 'not_configured' });

    const assess = buildPhysicalAssessment(
      {
        date: '2026-12-26',
        sex: 'male',
        age: 26,
        weightKg: 78,
        heightCm: 178,
        activityLevel: 'moderate',
        protocol: 'none'
      },
      'as1'
    );
    expect(await pushAssessmentToCloud('c1', 's1', assess)).toEqual({
      synced: false,
      reason: 'not_configured'
    });
  });
});
