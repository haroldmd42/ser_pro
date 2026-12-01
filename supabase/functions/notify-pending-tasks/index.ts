import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const TOPIC_REGEX = /^[A-Za-z0-9_-]{6,64}$/;
const DEFAULT_TIMEZONE = "America/Bogota";

const CORTE_LABELS: Record<string, string> = {
  corte_1: "1er Corte",
  corte_2: "2do Corte",
  corte_3: "3er Corte",
};

const TASK_TYPE_LABELS: Record<string, string> = {
  parcial: "Parcial",
  quiz: "Quiz",
  trabajo_final: "Trabajo Final",
  proyecto: "Proyecto",
  taller: "Taller",
  laboratorio: "Laboratorio",
  exposicion: "Exposición",
  otro: "Actividad",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  urgent: "Urgente",
};

interface ProfileRow {
  id: string;
  full_name: string;
  ntfy_enabled: boolean;
  ntfy_topic: string;
  ntfy_days_before: number;
  ntfy_notify_hour: number;
  ntfy_timezone: string;
}

interface PendingTaskRow {
  id: string;
  user_id: string;
  title: string;
  description: string;
  task_type: string;
  corte: string;
  priority: string;
  due_date: string;
  uni_subjects: { name: string; code: string } | { name: string; code: string }[] | null;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function resolveSafeTimezone(tz?: string | null): string {
  const candidate = (tz || DEFAULT_TIMEZONE).trim();
  try {
    Intl.DateTimeFormat("en-CA", { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

function getLocalDateIso(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getLocalHour(date: Date, timeZone: string): number {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const parsed = parseInt(formatted, 10);
  if (Number.isNaN(parsed)) return 0;
  return parsed === 24 ? 0 : parsed;
}

function calendarDaysDiff(fromIsoDate: string, toIsoDate: string): number {
  const [fy, fm, fd] = fromIsoDate.split("-").map(Number);
  const [ty, tm, td] = toIsoDate.split("-").map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

function formatReadableDateEs(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getSubjectName(
  rel: PendingTaskRow["uni_subjects"]
): string {
  if (!rel) return "Materia";
  if (Array.isArray(rel)) return rel[0]?.name || "Materia";
  return rel.name || "Materia";
}

async function sendNtfyNotification(params: {
  topic: string;
  title: string;
  message: string;
  priority: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  clickUrl?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const payload: Record<string, unknown> = {
    topic: params.topic,
    title: params.title,
    message: params.message,
    priority: params.priority,
    tags: params.tags,
  };

  if (params.clickUrl) {
    payload.click = params.clickUrl;
  }

  try {
    const res = await fetch("https://ntfy.sh", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      return {
        ok: false,
        error: `ntfy respondió HTTP ${res.status}${bodyText ? `: ${bodyText.slice(0, 180)}` : ""}`,
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Error de red al conectar con ntfy.sh",
    };
  }
}

function buildTaskPushContent(
  task: PendingTaskRow,
  daysRemaining: number,
  timeZone: string
): {
  title: string;
  message: string;
  priority: 1 | 2 | 3 | 4 | 5;
  tags: string[];
} {
  const subjectName = getSubjectName(task.uni_subjects);
  const corteLabel = CORTE_LABELS[task.corte] || task.corte;
  const typeLabel = TASK_TYPE_LABELS[task.task_type] || "Actividad";
  const priorityLabel = PRIORITY_LABELS[task.priority] || "Media";
  const dueReadable = formatReadableDateEs(new Date(task.due_date), timeZone);

  let title: string;
  let priority: 1 | 2 | 3 | 4 | 5;
  let tags: string[];

  if (daysRemaining <= 0) {
    title = `¡Vence HOY! ${task.title}`;
    priority = 5;
    tags = ["rotating_light", "calendar"];
  } else if (daysRemaining === 1) {
    title = `Vence MAÑANA: ${task.title}`;
    priority = 4;
    tags = ["warning", "calendar"];
  } else {
    title = `Faltan ${daysRemaining} días: ${task.title}`;
    priority = task.priority === "urgent" || task.priority === "high" ? 4 : 3;
    tags = ["bell", "books"];
  }

  const lines = [
    `Materia: ${subjectName} (${corteLabel})`,
    `Tipo: ${typeLabel} · Prioridad: ${priorityLabel}`,
    `Entrega: ${dueReadable} · Estado: Pendiente`,
  ];

  if (task.description?.trim()) {
    lines.push(`Detalle: ${task.description.trim().slice(0, 140)}`);
  }

  return {
    title,
    message: lines.join("\n"),
    priority,
    tags,
  };
}

async function processProfileNotifications(
  supabaseAdmin: ReturnType<typeof createClient>,
  profile: ProfileRow,
  options: {
    ignoreHourGate: boolean;
    forceResendToday: boolean;
    topicOverride?: string;
    daysBeforeOverride?: number;
    clickUrl?: string;
  }
) {
  const topic = (options.topicOverride || profile.ntfy_topic || "").trim();
  if (!TOPIC_REGEX.test(topic)) {
    return {
      skippedReason: "invalid_topic",
      matchingCount: 0,
      sentCount: 0,
      failedCount: 0,
      skippedAlreadyNotified: 0,
      notifiedTasks: [] as { id: string; title: string; daysRemaining: number }[],
    };
  }

  const timeZone = resolveSafeTimezone(profile.ntfy_timezone);
  const now = new Date();
  const todayLocal = getLocalDateIso(now, timeZone);
  const currentLocalHour = getLocalHour(now, timeZone);
  const notifyHour = Math.max(0, Math.min(23, Number(profile.ntfy_notify_hour ?? 8)));
  const daysBefore = Math.max(
    1,
    Math.min(14, Number(options.daysBeforeOverride ?? profile.ntfy_days_before ?? 3))
  );

  if (!options.ignoreHourGate && currentLocalHour < notifyHour) {
    return {
      skippedReason: "before_notify_hour",
      matchingCount: 0,
      sentCount: 0,
      failedCount: 0,
      skippedAlreadyNotified: 0,
      notifiedTasks: [] as { id: string; title: string; daysRemaining: number }[],
    };
  }

  const { data: tasksData, error: tasksError } = await supabaseAdmin
    .from("uni_tasks")
    .select(
      "id, user_id, title, description, task_type, corte, priority, due_date, uni_subjects(name, code)"
    )
    .eq("user_id", profile.id)
    .eq("status", "pending")
    .not("due_date", "is", null)
    .order("due_date", { ascending: true });

  if (tasksError) {
    throw new Error(`Error consultando tareas pendientes: ${tasksError.message}`);
  }

  const matchingTasks = ((tasksData || []) as unknown as PendingTaskRow[])
    .map((task) => {
      const dueLocal = getLocalDateIso(new Date(task.due_date), timeZone);
      const daysRemaining = calendarDaysDiff(todayLocal, dueLocal);
      return { task, daysRemaining };
    })
    .filter(({ daysRemaining }) => daysRemaining >= 0 && daysRemaining <= daysBefore);

  if (matchingTasks.length === 0) {
    return {
      skippedReason: null,
      matchingCount: 0,
      sentCount: 0,
      failedCount: 0,
      skippedAlreadyNotified: 0,
      notifiedTasks: [] as { id: string; title: string; daysRemaining: number }[],
    };
  }

  let alreadyNotifiedIds = new Set<string>();
  if (!options.forceResendToday) {
    const taskIds = matchingTasks.map((item) => item.task.id);
    const { data: existingLogs } = await supabaseAdmin
      .from("uni_task_notifications")
      .select("task_id")
      .in("task_id", taskIds)
      .eq("notified_on", todayLocal)
      .eq("channel", "ntfy")
      .eq("status", "sent");

    alreadyNotifiedIds = new Set(
      (existingLogs || []).map((row: { task_id: string }) => row.task_id)
    );
  }

  let sentCount = 0;
  let failedCount = 0;
  let skippedAlreadyNotified = 0;
  const notifiedTasks: { id: string; title: string; daysRemaining: number }[] = [];

  for (const { task, daysRemaining } of matchingTasks) {
    if (!options.forceResendToday && alreadyNotifiedIds.has(task.id)) {
      skippedAlreadyNotified++;
      continue;
    }

    const content = buildTaskPushContent(task, daysRemaining, timeZone);
    const delivery = await sendNtfyNotification({
      topic,
      title: content.title,
      message: content.message,
      priority: content.priority,
      tags: content.tags,
      clickUrl: options.clickUrl,
    });

    await supabaseAdmin.from("uni_task_notifications").upsert(
      {
        user_id: profile.id,
        task_id: task.id,
        notified_on: todayLocal,
        days_remaining: daysRemaining,
        channel: "ntfy",
        status: delivery.ok ? "sent" : "failed",
        error_message: delivery.ok ? null : delivery.error || "Error desconocido",
        sent_at: new Date().toISOString(),
      },
      { onConflict: "task_id,notified_on,channel" }
    );

    if (delivery.ok) {
      sentCount++;
      notifiedTasks.push({ id: task.id, title: task.title, daysRemaining });
    } else {
      failedCount++;
    }
  }

  return {
    skippedReason: null,
    matchingCount: matchingTasks.length,
    sentCount,
    failedCount,
    skippedAlreadyNotified,
    notifiedTasks,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Método no permitido. Usa POST." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { ok: false, error: "Faltan variables de entorno de Supabase en la función." },
      500
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const mode = typeof body.mode === "string" ? body.mode : "cron";

  // 1. Scheduled CRON mode (authenticated strictly via Vault secret)
  if (mode === "cron") {
    const cronSecret = req.headers.get("x-cron-secret") || "";
    const { data: isValidCron, error: secretError } = await supabaseAdmin.rpc(
      "verify_ntfy_cron_secret",
      { candidate: cronSecret }
    );

    if (secretError || !isValidCron) {
      return jsonResponse({ ok: false, error: "No autorizado para ejecución cron." }, 401);
    }

    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from("uni_profiles")
      .select(
        "id, full_name, ntfy_enabled, ntfy_topic, ntfy_days_before, ntfy_notify_hour, ntfy_timezone"
      )
      .eq("ntfy_enabled", true)
      .neq("ntfy_topic", "");

    if (profilesError) {
      return jsonResponse(
        { ok: false, error: `Error consultando perfiles: ${profilesError.message}` },
        500
      );
    }

    let totalSent = 0;
    let totalFailed = 0;
    let totalSkipped = 0;

    for (const profile of (profiles || []) as ProfileRow[]) {
      try {
        const res = await processProfileNotifications(supabaseAdmin, profile, {
          ignoreHourGate: false,
          forceResendToday: false,
        });
        totalSent += res.sentCount;
        totalFailed += res.failedCount;
        totalSkipped += res.skippedAlreadyNotified;
      } catch (err) {
        console.error(`Error procesando perfil ${profile.id}:`, err);
        totalFailed++;
      }
    }

    return jsonResponse({
      ok: true,
      mode: "cron",
      profilesChecked: (profiles || []).length,
      sentCount: totalSent,
      failedCount: totalFailed,
      skippedAlreadyNotified: totalSkipped,
    });
  }

  // 2. Authenticated user modes: "test" or "check_now"
  const authHeader = req.headers.get("Authorization") || "";
  const accessToken = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!accessToken) {
    return jsonResponse({ ok: false, error: "Sesión no autenticada." }, 401);
  }

  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (authError || !user) {
    return jsonResponse({ ok: false, error: "Token de sesión inválido o expirado." }, 401);
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("uni_profiles")
    .select(
      "id, full_name, ntfy_enabled, ntfy_topic, ntfy_days_before, ntfy_notify_hour, ntfy_timezone"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return jsonResponse(
      { ok: false, error: "No se encontró tu perfil académico en Supabase." },
      404
    );
  }

  const requestedTopic =
    typeof body.topic === "string" && body.topic.trim()
      ? body.topic.trim()
      : (profile as ProfileRow).ntfy_topic;

  const clickUrl =
    typeof body.appUrl === "string" && /^https?:\/\//i.test(body.appUrl)
      ? body.appUrl
      : undefined;

  if (mode === "test") {
    if (!TOPIC_REGEX.test(requestedTopic)) {
      return jsonResponse(
        {
          ok: false,
          error:
            "El tema ntfy debe tener entre 6 y 64 caracteres (solo letras, números, guiones y guion bajo).",
        },
        400
      );
    }

    const daysBefore =
      typeof body.daysBefore === "number"
        ? Math.max(1, Math.min(14, Math.round(body.daysBefore)))
        : (profile as ProfileRow).ntfy_days_before || 3;

    const delivery = await sendNtfyNotification({
      topic: requestedTopic,
      title: "Vértice Académico · Alerta de prueba",
      message: `¡Conexión exitosa, ${profile.full_name || "Estudiante"}!\nRecibirás avisos diarios aquí desde ${daysBefore} días antes del cierre de tus tareas en estado Pendiente.`,
      priority: 4,
      tags: ["white_check_mark", "bell", "mortar_board"],
      clickUrl,
    });

    if (!delivery.ok) {
      return jsonResponse({ ok: false, error: delivery.error }, 502);
    }

    return jsonResponse({
      ok: true,
      mode: "test",
      topic: requestedTopic,
      message: "Notificación de prueba enviada correctamente a ntfy.",
    });
  }

  if (mode === "check_now") {
    const force = body.force === true;
    const daysBeforeOverride =
      typeof body.daysBefore === "number" ? Math.round(body.daysBefore) : undefined;

    if (!TOPIC_REGEX.test(requestedTopic)) {
      return jsonResponse(
        {
          ok: false,
          error:
            "Primero configura un tema privado válido de ntfy (6 a 64 caracteres).",
        },
        400
      );
    }

    try {
      const result = await processProfileNotifications(
        supabaseAdmin,
        profile as ProfileRow,
        {
          ignoreHourGate: true,
          forceResendToday: force,
          topicOverride: requestedTopic,
          daysBeforeOverride,
          clickUrl,
        }
      );

      return jsonResponse({
        ok: true,
        mode: "check_now",
        ...result,
      });
    } catch (err) {
      return jsonResponse(
        {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "No se pudo completar la revisión de tareas pendientes.",
        },
        500
      );
    }
  }

  return jsonResponse({ ok: false, error: `Modo no soportado: ${mode}` }, 400);
});
