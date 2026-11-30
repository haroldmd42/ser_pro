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
      return {
        ...existing,
        grading_scale: Number(existing.grading_scale),
        passing_grade: Number(existing.passing_grade),
      } as UniProfile;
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
    };

    const { data: created, error: insertError } = await supabase
      .from('uni_profiles')
      .upsert(newProfile, { onConflict: 'id' })
      .select('*')
      .single();

    if (insertError) throw insertError;

    return {
      ...created,
      grading_scale: Number(created.grading_scale),
      passing_grade: Number(created.passing_grade),
    } as UniProfile;
  },

  async updateProfile(
    userId: string,
    updates: Partial<
      Pick<
        UniProfile,
        | 'full_name'
        | 'university'
        | 'career'
        | 'semester'
        | 'grading_scale'
        | 'passing_grade'
      >
    >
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

    const { data, error } = await supabase
      .from('uni_profiles')
      .update(cleanUpdates)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) throw error;

    return {
      ...data,
      grading_scale: Number(data.grading_scale),
      passing_grade: Number(data.passing_grade),
    } as UniProfile;
  },
};
