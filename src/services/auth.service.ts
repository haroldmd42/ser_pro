import { supabase } from '@/core/lib/supabase';
import { UniProfile } from '@/core/types/database.types';
import {
  ClientRateLimiter,
  isValidUUID,
  sanitizeNumber,
  sanitizeText,
} from '@/core/utils/security';

export interface SignUpPayload {
  email: string;
  password: string;
  fullName: string;
  university: string;
  career: string;
  semester: string;
}

const NTFY_TOPIC_REGEX = /^[A-Za-z0-9_-]{6,64}$/;

function detectBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota';
  } catch {
    return 'America/Bogota';
  }
}

function normalizeProfile(raw: Record<string, unknown>): UniProfile {
  return {
    ...(raw as unknown as UniProfile),
    grading_scale: Number(raw.grading_scale ?? 5.0),
    passing_grade: Number(raw.passing_grade ?? 3.0),
    ntfy_enabled: Boolean(raw.ntfy_enabled ?? false),
    ntfy_topic: typeof raw.ntfy_topic === 'string' ? raw.ntfy_topic : '',
    ntfy_days_before: Number(raw.ntfy_days_before ?? 3),
    ntfy_notify_hour: Number(raw.ntfy_notify_hour ?? 8),
    ntfy_timezone:
      typeof raw.ntfy_timezone === 'string' && raw.ntfy_timezone.trim()
        ? raw.ntfy_timezone
        : 'America/Bogota',
  };
}

export type UpdateProfilePayload = Partial<
  Pick<
    UniProfile,
    | 'full_name'
    | 'university'
    | 'career'
    | 'semester'
    | 'grading_scale'
    | 'passing_grade'
    | 'ntfy_enabled'
    | 'ntfy_topic'
    | 'ntfy_days_before'
    | 'ntfy_notify_hour'
    | 'ntfy_timezone'
  >
>;

const authRateLimiter = new ClientRateLimiter(6, 60_000);

export const authService = {
  async getCurrentSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  async signIn(email: string, password: string) {
    const check = authRateLimiter.canProceed();
    if (!check.allowed) {
      throw new Error(
        `Demasiados intentos seguidos. Por seguridad, espera ${check.retryAfterSeconds} segundos antes de intentar nuevamente.`
      );
    }

    const cleanEmail = sanitizeText(email, 254).toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) throw error;
    return data;
  },

  async signUp(payload: SignUpPayload) {
    const check = authRateLimiter.canProceed();
    if (!check.allowed) {
      throw new Error(
        `Demasiados intentos seguidos. Por seguridad, espera ${check.retryAfterSeconds} segundos.`
      );
    }

    const cleanEmail = sanitizeText(payload.email, 254).toLowerCase();
    const cleanFullName = sanitizeText(payload.fullName, 160);
    const cleanUniversity = sanitizeText(payload.university, 160);
    const cleanCareer = sanitizeText(payload.career, 160);
    const cleanSemester = sanitizeText(payload.semester, 60) || '2026-2';

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: payload.password,
      options: {
        data: {
          full_name: cleanFullName,
          university: cleanUniversity,
          career: cleanCareer,
          semester: cleanSemester,
        },
      },
    });
    if (error) throw error;

    if (data.user && data.session) {
      await this.ensureProfile(data.user.id, {
        full_name: cleanFullName,
        university: cleanUniversity,
        career: cleanCareer,
        semester: cleanSemester,
      });
    }

    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async ensureProfile(
    userId: string,
    defaults?: Partial<
      Pick<UniProfile, 'full_name' | 'university' | 'career' | 'semester'>
    >
  ): Promise<UniProfile> {
    if (!isValidUUID(userId)) {
      throw new Error('Identificador de usuario inválido');
    }

    const { data: existing, error: fetchError } = await supabase
      .from('uni_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (existing) {
      return normalizeProfile(existing as Record<string, unknown>);
    }

    const newProfile = {
      id: userId,
      full_name:
        sanitizeText(defaults?.full_name, 160) || 'Estudiante Universitario',
      university: sanitizeText(defaults?.university, 160) || 'Universidad',
      career: sanitizeText(defaults?.career, 160) || 'Ingeniería',
      semester: sanitizeText(defaults?.semester, 60) || '2026-2',
      grading_scale: 5.0,
      passing_grade: 3.0,
      ntfy_enabled: false,
      ntfy_topic: '',
      ntfy_days_before: 3,
      ntfy_notify_hour: 8,
      ntfy_timezone: detectBrowserTimezone(),
    };

    const { data: created, error: insertError } = await supabase
      .from('uni_profiles')
      .upsert(newProfile, { onConflict: 'id' })
      .select('*')
      .single();

    if (insertError) throw insertError;

    return normalizeProfile(created as Record<string, unknown>);
  },

  async updateProfile(
    userId: string,
    updates: UpdateProfilePayload
  ): Promise<UniProfile> {
    if (!isValidUUID(userId)) {
      throw new Error('Identificador de usuario inválido');
    }

    const cleanUpdates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (updates.full_name !== undefined) {
      cleanUpdates.full_name =
        sanitizeText(updates.full_name, 160) || 'Estudiante';
    }
    if (updates.university !== undefined) {
      cleanUpdates.university = sanitizeText(updates.university, 160);
    }
    if (updates.career !== undefined) {
      cleanUpdates.career = sanitizeText(updates.career, 160);
    }
    if (updates.semester !== undefined) {
      cleanUpdates.semester =
        sanitizeText(updates.semester, 60) || '2026-2';
    }
    if (updates.grading_scale !== undefined) {
      cleanUpdates.grading_scale = sanitizeNumber(
        updates.grading_scale,
        1,
        100,
        5.0
      );
    }
    if (updates.passing_grade !== undefined) {
      const maxScale = Number(
        cleanUpdates.grading_scale ?? updates.grading_scale ?? 100
      );
      cleanUpdates.passing_grade = sanitizeNumber(
        updates.passing_grade,
        0,
        maxScale,
        3.0
      );
    }
    if (updates.ntfy_enabled !== undefined) {
      cleanUpdates.ntfy_enabled = Boolean(updates.ntfy_enabled);
    }
    if (updates.ntfy_topic !== undefined) {
      const trimmedTopic = updates.ntfy_topic.trim();
      if (trimmedTopic !== '' && !NTFY_TOPIC_REGEX.test(trimmedTopic)) {
        throw new Error(
          'El tema de ntfy debe tener entre 6 y 64 caracteres (solo letras, números, guiones y guion bajo).'
        );
      }
      cleanUpdates.ntfy_topic = trimmedTopic;
    }
    if (updates.ntfy_days_before !== undefined) {
      cleanUpdates.ntfy_days_before = Math.round(
        sanitizeNumber(updates.ntfy_days_before, 1, 14, 3)
      );
    }
    if (updates.ntfy_notify_hour !== undefined) {
      cleanUpdates.ntfy_notify_hour = Math.round(
        sanitizeNumber(updates.ntfy_notify_hour, 0, 23, 8)
      );
    }
    if (updates.ntfy_timezone !== undefined) {
      cleanUpdates.ntfy_timezone =
        sanitizeText(updates.ntfy_timezone, 64) || 'America/Bogota';
    }

    const { data, error } = await supabase
      .from('uni_profiles')
      .update(cleanUpdates)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) throw error;

    return normalizeProfile(data as Record<string, unknown>);
  },
};
