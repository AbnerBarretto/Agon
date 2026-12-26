import { getSupabaseClient } from './supabaseClient';
import type { Routine } from '../types';
import type { CoachProfileSettings } from './coachEngine';
import type { PhysicalAssessment } from './assessmentEngine';

const PENDING_INVITE_STORAGE_ID = 'noxarfit_pending_coach_invite_v1';

export interface CoachCloudResult {
  synced: boolean;
  reason?: string;
}

/**
 * Extracts `?convite=<slug>` from a URL search string if present.
 */
export function extractCoachInviteSlug(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('convite') || params.get('invite');
    const clean = raw?.trim().toLowerCase();
    return clean && /^[a-z0-9-]+$/.test(clean) ? clean : null;
  } catch {
    return null;
  }
}

export function savePendingCoachInvite(slug: string | null): void {
  try {
    if (!slug) {
      localStorage.removeItem(PENDING_INVITE_STORAGE_ID);
      return;
    }
    localStorage.setItem(PENDING_INVITE_STORAGE_ID, slug);
  } catch {
    // ignore storage errors
  }
}

export function getPendingCoachInvite(): string | null {
  try {
    return localStorage.getItem(PENDING_INVITE_STORAGE_ID);
  } catch {
    return null;
  }
}

/**
 * Syncs the authenticated trainer's profile & invite slug to Supabase (`coach_profiles`).
 */
export async function syncCoachProfileToCloud(
  userId: string,
  inviteSlug: string,
  settings: CoachProfileSettings
): Promise<CoachCloudResult> {
  const client = getSupabaseClient();
  if (!client) return { synced: false, reason: 'not_configured' };

  const { error } = await client.from('coach_profiles').upsert(
    {
      user_id: userId,
      invite_slug: inviteSlug,
      whatsapp: settings.whatsapp || null,
      cref: settings.cref || null,
      plan_name: settings.planName,
      student_limit: settings.studentLimit,
      updated_at: new Date().toISOString()
    },
    { onConflict: 'user_id' }
  );

  return error ? { synced: false, reason: error.message } : { synced: true };
}

/**
 * Calls the RLS-protected `accept_coach_invite` RPC in Supabase to link the logged-in student.
 */
export async function acceptCoachInviteInCloud(inviteSlug: string): Promise<CoachCloudResult> {
  const client = getSupabaseClient();
  if (!client) return { synced: false, reason: 'not_configured' };

  const { error } = await client.rpc('accept_coach_invite', {
    p_invite_slug: inviteSlug
  });

  return error ? { synced: false, reason: error.message } : { synced: true };
}

/**
 * Pushes a coach-assigned read-only routine to the linked student's `routines` table in Supabase.
 */
export async function pushAssignedRoutineToCloud(
  coachId: string,
  studentId: string,
  routine: Routine
): Promise<CoachCloudResult> {
  const client = getSupabaseClient();
  if (!client) return { synced: false, reason: 'not_configured' };

  const { error } = await client.from('routines').upsert(
    {
      id: routine.id,
      user_id: studentId,
      name: routine.name,
      description: routine.description || null,
      days: routine.days,
      is_active: true,
      assigned_by_coach_id: coachId,
      is_read_only_structure: true,
      updated_at: new Date().toISOString()
    },
    { onConflict: 'id' }
  );

  return error ? { synced: false, reason: error.message } : { synced: true };
}

/**
 * Pushes a student's physical assessment to Supabase (`coach_assessments`).
 */
export async function pushAssessmentToCloud(
  coachId: string,
  studentId: string,
  assessment: PhysicalAssessment
): Promise<CoachCloudResult> {
  const client = getSupabaseClient();
  if (!client) return { synced: false, reason: 'not_configured' };

  const { error } = await client.from('coach_assessments').upsert(
    {
      id: assessment.id,
      coach_id: coachId,
      student_id: studentId,
      date: assessment.date,
      payload: assessment
    },
    { onConflict: 'id' }
  );

  return error ? { synced: false, reason: error.message } : { synced: true };
}
