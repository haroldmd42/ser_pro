import { supabase } from '@/core/lib/supabase';
import { UniTaskNotificationLog } from '@/core/types/database.types';
import { isValidUUID } from '@/core/utils/security';

export const NTFY_TOPIC_REGEX = /^[A-Za-z0-9_-]{6,64}$/;

export interface TestNotificationResult {
  ok: boolean;
  topic?: string;
  message?: string;
  error?: string;
}

export interface CheckNowNotificationResult {
  ok: boolean;
  matchingCount: number;
  sentCount: number;
  failedCount: number;
  skippedAlreadyNotified: number;
  notifiedTasks: { id: string; title: string; daysRemaining: number }[];
  error?: string;
}

async function extractFunctionError(error: unknown): Promise<string> {
  if (error && typeof error === 'object' && 'context' in error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const parsed = (await ctx.json()) as { error?: string };
        if (parsed?.error) return parsed.error;
      } catch {
        // fallback below
      }
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'No se pudo comunicar con el servicio de notificaciones.';
}

export function generatePrivateNtfyTopic(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `vertice-acad-${suffix}`;
}

export function isValidNtfyTopic(topic: string): boolean {
  return NTFY_TOPIC_REGEX.test(topic.trim());
}

export function getDetectedTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota';
  } catch {
    return 'America/Bogota';
  }
}

export const notificationService = {
  async sendTestNotification(
    topic: string,
    daysBefore = 3
  ): Promise<TestNotificationResult> {
    const cleanTopic = topic.trim();
    if (!isValidNtfyTopic(cleanTopic)) {
      throw new Error(
        'El tema privado de ntfy debe tener entre 6 y 64 caracteres (solo letras, números, guiones y guion bajo).'
      );
    }

    const appUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : undefined;

    const { data, error } = await supabase.functions.invoke(
      'notify-pending-tasks',
      {
        body: {
          mode: 'test',
          topic: cleanTopic,
          daysBefore,
          appUrl,
        },
      }
    );

    if (error) {
      throw new Error(await extractFunctionError(error));
    }

    const parsed = data as TestNotificationResult;
    if (!parsed?.ok) {
      throw new Error(
        parsed?.error || 'No se pudo enviar la notificación de prueba.'
      );
    }

    return parsed;
  },

  async checkAndSendPendingAlerts(options?: {
    topic?: string;
    daysBefore?: number;
    force?: boolean;
  }): Promise<CheckNowNotificationResult> {
    const appUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : undefined;

    const { data, error } = await supabase.functions.invoke(
      'notify-pending-tasks',
      {
        body: {
          mode: 'check_now',
          topic: options?.topic?.trim() || undefined,
          daysBefore: options?.daysBefore,
          force: options?.force ?? false,
          appUrl,
        },
      }
    );

    if (error) {
      throw new Error(await extractFunctionError(error));
    }

    const parsed = data as CheckNowNotificationResult;
    if (!parsed?.ok) {
      throw new Error(
        parsed?.error || 'No se pudo ejecutar la revisión de tareas pendientes.'
      );
    }

    return parsed;
  },

  async getRecentNotificationLogs(
    userId: string,
    limit = 6
  ): Promise<UniTaskNotificationLog[]> {
    if (!isValidUUID(userId)) return [];

    const { data, error } = await supabase
      .from('uni_task_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('sent_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error cargando historial de alertas:', error);
      return [];
    }

    return (data || []) as UniTaskNotificationLog[];
  },
};
