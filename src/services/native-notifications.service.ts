import { Capacitor, PermissionState } from '@capacitor/core';
import {
  LocalNotifications,
  LocalNotificationSchema,
} from '@capacitor/local-notifications';
import { UniSubject, UniTask } from '@/core/types/database.types';

const STORAGE_PREFS_KEY = 'vertice_apk_notifications_v1';
const STORAGE_PROMPTED_KEY = 'vertice_apk_perm_prompted_v1';
const ANDROID_CHANNEL_ID = 'vertice_academic_alerts';
const TEST_NOTIFICATION_ID = 999;
const MAX_SCHEDULED_ALARMS = 64;

export interface NativeNotificationPrefs {
  enabled: boolean;
  daysBefore: number;
  notifyHour: number;
  notifyMinute: number;
}

export interface NativePermissionSnapshot {
  display: PermissionState;
  exactAlarm: PermissionState;
}

const DEFAULT_PREFS: NativeNotificationPrefs = {
  enabled: true,
  daysBefore: 3,
  notifyHour: 8,
  notifyMinute: 0,
};

const CORTE_LABELS: Record<string, string> = {
  corte_1: '1er Corte',
  corte_2: '2do Corte',
  corte_3: '3er Corte',
};

/**
 * Returns true ONLY when running inside the native Android/iOS app (APK),
 * and false when running on GitHub Pages or any web browser.
 */
export function isNativeMobileApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function formatHour12(hour: number, minute: number): string {
  const period = hour < 12 ? 'AM' : 'PM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(h12).padStart(2, '0')}:${String(minute).padStart(
    2,
    '0'
  )} ${period}`;
}

function hashNotificationId(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Positive 31-bit integer in [10000, 2147470000], avoiding TEST_NOTIFICATION_ID (999)
  return 10000 + (Math.abs(hash) % 2147460000);
}

let channelInitialized = false;

async function ensureAndroidChannel(): Promise<void> {
  if (!isNativeMobileApp() || channelInitialized) return;
  try {
    await LocalNotifications.createChannel({
      id: ANDROID_CHANNEL_ID,
      name: 'Recordatorios Académicos',
      description:
        'Alertas de entregas, parciales, quices y proyectos pendientes',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#FF6B4A',
    });
    channelInitialized = true;
  } catch {
    // Non-blocking on platforms that do not use channels
  }
}

export const nativeNotificationsService = {
  getPrefs(): NativeNotificationPrefs {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (!raw) return { ...DEFAULT_PREFS };
      const parsed = JSON.parse(raw) as Partial<NativeNotificationPrefs>;
      return {
        enabled:
          typeof parsed.enabled === 'boolean'
            ? parsed.enabled
            : DEFAULT_PREFS.enabled,
        daysBefore: Math.min(
          14,
          Math.max(1, Math.round(Number(parsed.daysBefore ?? 3)))
        ),
        notifyHour: Math.min(
          23,
          Math.max(0, Math.round(Number(parsed.notifyHour ?? 8)))
        ),
        notifyMinute: Math.min(
          59,
          Math.max(0, Math.round(Number(parsed.notifyMinute ?? 0)))
        ),
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  },

  savePrefs(prefs: NativeNotificationPrefs): NativeNotificationPrefs {
    const clean: NativeNotificationPrefs = {
      enabled: Boolean(prefs.enabled),
      daysBefore: Math.min(14, Math.max(1, Math.round(prefs.daysBefore))),
      notifyHour: Math.min(23, Math.max(0, Math.round(prefs.notifyHour))),
      notifyMinute: Math.min(59, Math.max(0, Math.round(prefs.notifyMinute))),
    };
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors
    }
    return clean;
  },

  async getPermissionStatus(): Promise<NativePermissionSnapshot> {
    if (!isNativeMobileApp()) {
      return { display: 'denied', exactAlarm: 'denied' };
    }
    try {
      const [perm, exact] = await Promise.all([
        LocalNotifications.checkPermissions(),
        LocalNotifications.checkExactNotificationSetting().catch(() => ({
          exact_alarm: 'granted' as PermissionState,
        })),
      ]);
      return {
        display: perm.display,
        exactAlarm: exact.exact_alarm,
      };
    } catch {
      return { display: 'prompt', exactAlarm: 'prompt' };
    }
  },

  async requestDisplayPermission(): Promise<PermissionState> {
    if (!isNativeMobileApp()) return 'denied';
    const res = await LocalNotifications.requestPermissions();
    try {
      localStorage.setItem(STORAGE_PROMPTED_KEY, '1');
    } catch {
      // Ignore
    }
    return res.display;
  },

  async openExactAlarmSettings(): Promise<PermissionState> {
    if (!isNativeMobileApp()) return 'denied';
    const res = await LocalNotifications.changeExactNotificationSetting();
    return res.exact_alarm;
  },

  async getPendingCount(): Promise<number> {
    if (!isNativeMobileApp()) return 0;
    try {
      const pending = await LocalNotifications.getPending();
      return pending.notifications.filter((n) => n.id !== TEST_NOTIFICATION_ID)
        .length;
    } catch {
      return 0;
    }
  },

  async syncTaskNotifications(
    tasks: UniTask[],
    subjects: UniSubject[],
    options?: { allowAutoPromptOnce?: boolean }
  ): Promise<{ scheduledCount: number }> {
    if (!isNativeMobileApp()) {
      return { scheduledCount: 0 };
    }

    const prefs = this.getPrefs();
    if (!prefs.enabled) {
      await LocalNotifications.cancelAll().catch(() => {});
      return { scheduledCount: 0 };
    }

    let { display, exactAlarm } = await this.getPermissionStatus();

    if (
      options?.allowAutoPromptOnce &&
      (display === 'prompt' || display === 'prompt-with-rationale')
    ) {
      let alreadyPrompted = false;
      try {
        alreadyPrompted = localStorage.getItem(STORAGE_PROMPTED_KEY) === '1';
      } catch {
        alreadyPrompted = false;
      }
      if (!alreadyPrompted) {
        display = await this.requestDisplayPermission();
      }
    }

    if (display !== 'granted') {
      return { scheduledCount: 0 };
    }

    await ensureAndroidChannel();

    // Cancel previous task alarms before rescheduling fresh ones
    await LocalNotifications.cancelAll().catch(() => {});

    const useExact = exactAlarm === 'granted';
    const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
    const nowMs = Date.now();

    const candidates: { triggerAt: Date; schema: LocalNotificationSchema }[] =
      [];

    for (const task of tasks) {
      if (task.status === 'completed' || !task.due_date) continue;

      const parsedDue = new Date(task.due_date);
      if (Number.isNaN(parsedDue.getTime())) continue;

      const dueYear = parsedDue.getFullYear();
      const dueMonth = parsedDue.getMonth();
      const dueDay = parsedDue.getDate();

      const subjectName = subjectMap.get(task.subject_id) || 'Materia';
      const corteLabel = CORTE_LABELS[task.corte] || 'Corte';
      const formattedDue = parsedDue.toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'short',
      });

      for (let offset = prefs.daysBefore; offset >= 0; offset--) {
        const triggerAt = new Date(
          dueYear,
          dueMonth,
          dueDay - offset,
          prefs.notifyHour,
          prefs.notifyMinute,
          0,
          0
        );

        if (triggerAt.getTime() <= nowMs + 5_000) {
          continue;
        }

        const title =
          offset === 0
            ? `¡Hoy vence! ${task.title}`
            : offset === 1
            ? `Vence mañana: ${task.title}`
            : `Vence en ${offset} días: ${task.title}`;

        const body = `${subjectName} (${corteLabel}) · Entrega: ${formattedDue}`;

        candidates.push({
          triggerAt,
          schema: {
            id: hashNotificationId(`${task.id}:${offset}`),
            title,
            body,
            largeBody: task.description
              ? `${body}\n${task.description}`
              : body,
            summaryText: 'Vértice Académico',
            channelId: ANDROID_CHANNEL_ID,
            smallIcon: 'ic_stat_notify',
            iconColor: '#FF6B4A',
            autoCancel: true,
            foreground: true,
            isExactNotification: useExact,
            schedule: {
              at: triggerAt,
              allowWhileIdle: true,
            },
            extra: {
              taskId: task.id,
              subjectId: task.subject_id,
            },
          },
        });
      }
    }

    candidates.sort(
      (a, b) => a.triggerAt.getTime() - b.triggerAt.getTime()
    );

    const toSchedule = candidates
      .slice(0, MAX_SCHEDULED_ALARMS)
      .map((c) => c.schema);

    if (toSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: toSchedule });
    }

    return { scheduledCount: toSchedule.length };
  },

  async sendTestNotification(): Promise<void> {
    if (!isNativeMobileApp()) return;

    let { display, exactAlarm } = await this.getPermissionStatus();
    if (display !== 'granted') {
      display = await this.requestDisplayPermission();
    }
    if (display !== 'granted') {
      throw new Error(
        'Debes conceder el permiso de notificaciones en tu Android para recibir alertas.'
      );
    }

    await ensureAndroidChannel();

    const triggerAt = new Date(Date.now() + 1500);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: TEST_NOTIFICATION_ID,
          title: 'Vértice Académico · Notificación activa',
          body: 'Las alertas nativas de tus entregas pendientes funcionan correctamente en este teléfono.',
          summaryText: 'Vértice Académico',
          channelId: ANDROID_CHANNEL_ID,
          smallIcon: 'ic_stat_notify',
          iconColor: '#FF6B4A',
          autoCancel: true,
          foreground: true,
          isExactNotification: exactAlarm === 'granted',
          schedule: {
            at: triggerAt,
            allowWhileIdle: true,
          },
        },
      ],
    });
  },
};
