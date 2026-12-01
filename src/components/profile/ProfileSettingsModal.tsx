import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import {
  AcademicBackupPayload,
  academicService,
} from '@/services/academic.service';
import {
  generatePrivateNtfyTopic,
  getDetectedTimezone,
  isValidNtfyTopic,
  notificationService,
} from '@/services/notification.service';
import { UniTaskNotificationLog } from '@/core/types/database.types';

export type ProfileSettingsTab = 'academic' | 'notifications';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  initialTab?: ProfileSettingsTab;
  onClose: () => void;
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, hour) => {
  const period = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return {
    value: hour,
    label: `${String(displayHour).padStart(2, '0')}:00 ${period}`,
  };
});

function getLocalDateIso(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function calendarDaysDiff(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000
  );
}

function addDaysToIsoDate(isoDate: string, deltaDays: number): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
}

function formatReadableShortDate(date: Date): string {
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  initialTab = 'academic',
  onClose,
}) => {
  const { user, profile, updateProfile } = useAuth();
  const { semesters, allSubjects, allTasks, refreshAll } = useAcademic();

  const [activeTab, setActiveTab] = useState<ProfileSettingsTab>(initialTab);

  // Academic profile fields
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [university, setUniversity] = useState(profile?.university || '');
  const [career, setCareer] = useState(profile?.career || '');
  const [semester, setSemester] = useState(profile?.semester || '2026-2');
  const [gradingScale, setGradingScale] = useState(
    String(profile?.grading_scale ?? 5.0)
  );
  const [passingGrade, setPassingGrade] = useState(
    String(profile?.passing_grade ?? 3.0)
  );

  // ntfy Phone Notification fields
  const [ntfyEnabled, setNtfyEnabled] = useState<boolean>(
    profile?.ntfy_enabled ?? false
  );
  const [ntfyTopic, setNtfyTopic] = useState<string>(profile?.ntfy_topic || '');
  const [ntfyDaysBefore, setNtfyDaysBefore] = useState<number>(
    profile?.ntfy_days_before ?? 3
  );
  const [ntfyNotifyHour, setNtfyNotifyHour] = useState<number>(
    profile?.ntfy_notify_hour ?? 8
  );
  const [ntfyTimezone, setNtfyTimezone] = useState<string>(
    profile?.ntfy_timezone || getDetectedTimezone()
  );

  // UI states
  const [saving, setSaving] = useState(false);
  const [copiedTopic, setCopiedTopic] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [checkingNow, setCheckingNow] = useState(false);
  const [notifySuccess, setNotifySuccess] = useState<string | null>(null);
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [recentLogs, setRecentLogs] = useState<UniTaskNotificationLog[]>([]);

  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setFullName(profile?.full_name || '');
    setUniversity(profile?.university || '');
    setCareer(profile?.career || '');
    setSemester(profile?.semester || '2026-2');
    setGradingScale(String(profile?.grading_scale ?? 5.0));
    setPassingGrade(String(profile?.passing_grade ?? 3.0));
    setNtfyEnabled(profile?.ntfy_enabled ?? false);
    setNtfyTopic(profile?.ntfy_topic || '');
    setNtfyDaysBefore(profile?.ntfy_days_before ?? 3);
    setNtfyNotifyHour(profile?.ntfy_notify_hour ?? 8);
    setNtfyTimezone(profile?.ntfy_timezone || getDetectedTimezone());
    setNotifySuccess(null);
    setNotifyError(null);
    setBackupMessage(null);
    setBackupError(null);
  }, [isOpen, initialTab, profile]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'notifications' || !user) return;
    let cancelled = false;
    notificationService
      .getRecentNotificationLogs(user.id, 5)
      .then((logs) => {
        if (!cancelled) setRecentLogs(logs);
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, user]);

  // Compute live preview of pending tasks & when alerts start
  const pendingPreview = useMemo(() => {
    const tz = ntfyTimezone || 'America/Bogota';
    const todayIso = getLocalDateIso(new Date(), tz);
    const subjectMap = new Map(allSubjects.map((s) => [s.id, s.name]));

    const pendingWithDates = allTasks
      .filter((t) => t.status === 'pending' && Boolean(t.due_date))
      .map((task) => {
        const dueIso = getLocalDateIso(new Date(task.due_date!), tz);
        const daysRemaining = calendarDaysDiff(todayIso, dueIso);
        const startAlertDate = addDaysToIsoDate(dueIso, -ntfyDaysBefore);
        return {
          task,
          subjectName: subjectMap.get(task.subject_id) || 'Materia',
          dueIso,
          daysRemaining,
          startAlertDate,
        };
      })
      .filter((item) => item.daysRemaining >= 0)
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    const activeWindow = pendingWithDates.filter(
      (item) => item.daysRemaining <= ntfyDaysBefore
    );

    return {
      totalUpcomingPending: pendingWithDates.length,
      inAlertWindowCount: activeWindow.length,
      nextTask: pendingWithDates[0] || null,
    };
  }, [allTasks, allSubjects, ntfyDaysBefore, ntfyTimezone]);

  if (!isOpen) return null;

  const taskTitleMap = new Map(allTasks.map((t) => [t.id, t.title]));

  const handleGenerateTopic = () => {
    const generated = generatePrivateNtfyTopic();
    setNtfyTopic(generated);
    setNotifyError(null);
    setNotifySuccess(
      'Tema privado generado. Cópialo en tu app ntfy y presiona "Guardar Cambios".'
    );
  };

  const handleCopyTopic = async () => {
    const clean = ntfyTopic.trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedTopic(true);
      setTimeout(() => setCopiedTopic(false), 2000);
    } catch {
      setNotifyError('No se pudo copiar automáticamente; selecciónalo manualmente.');
    }
  };

  const handleToggleNtfy = () => {
    const next = !ntfyEnabled;
    setNtfyEnabled(next);
    setNotifyError(null);
    if (next && !ntfyTopic.trim()) {
      setNtfyTopic(generatePrivateNtfyTopic());
    }
  };

  const handleSaveAcademicAndNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotifyError(null);
    setNotifySuccess(null);

    const cleanTopic = ntfyTopic.trim();
    if (ntfyEnabled && !isValidNtfyTopic(cleanTopic)) {
      setActiveTab('notifications');
      setNotifyError(
        'Para activar las alertas, ingresa o genera un tema privado de ntfy válido (6 a 64 caracteres: letras, números, "-" o "_").'
      );
      return;
    }

    if (cleanTopic !== '' && !isValidNtfyTopic(cleanTopic)) {
      setActiveTab('notifications');
      setNotifyError(
        'El tema de ntfy solo puede incluir letras, números, guiones y guion bajo (entre 6 y 64 caracteres).'
      );
      return;
    }

    const scaleNum = Math.max(1, Number(gradingScale) || 5.0);
    const passNum = Math.min(
      scaleNum,
      Math.max(0, Number(passingGrade) || 3.0)
    );

    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName.trim() || 'Estudiante',
        university: university.trim(),
        career: career.trim(),
        semester: semester.trim() || '2026-2',
        grading_scale: scaleNum,
        passing_grade: passNum,
        ntfy_enabled: ntfyEnabled,
        ntfy_topic: cleanTopic,
        ntfy_days_before: ntfyDaysBefore,
        ntfy_notify_hour: ntfyNotifyHour,
        ntfy_timezone: ntfyTimezone.trim() || getDetectedTimezone(),
      });
      if (activeTab === 'notifications') {
        setNotifySuccess(
          ntfyEnabled
            ? `Configuración guardada. Recibirás alertas diarias en ntfy desde ${ntfyDaysBefore} días antes del cierre.`
            : 'Configuración guardada. Las alertas automáticas al teléfono están pausadas.'
        );
      } else {
        onClose();
      }
    } catch (err: unknown) {
      setNotifyError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la configuración.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestPush = async () => {
    setNotifyError(null);
    setNotifySuccess(null);

    const cleanTopic = ntfyTopic.trim();
    if (!isValidNtfyTopic(cleanTopic)) {
      setNotifyError(
        'Primero genera o escribe un tema privado válido (mínimo 6 caracteres).'
      );
      return;
    }

    setTestingPush(true);
    try {
      await notificationService.sendTestNotification(cleanTopic, ntfyDaysBefore);
      setNotifySuccess(
        `¡Notificación de prueba enviada al tema "${cleanTopic}"! Revisa tu teléfono en la app ntfy.`
      );
    } catch (err: unknown) {
      setNotifyError(
        err instanceof Error
          ? err.message
          : 'Error enviando la notificación de prueba.'
      );
    } finally {
      setTestingPush(false);
    }
  };

  const handleCheckAndSendNow = async () => {
    setNotifyError(null);
    setNotifySuccess(null);

    const cleanTopic = ntfyTopic.trim();
    if (!isValidNtfyTopic(cleanTopic)) {
      setNotifyError(
        'Primero genera o escribe un tema privado válido para enviar tus alertas.'
      );
      return;
    }

    setCheckingNow(true);
    try {
      const result = await notificationService.checkAndSendPendingAlerts({
        topic: cleanTopic,
        daysBefore: ntfyDaysBefore,
        force: true,
      });

      if (result.matchingCount === 0) {
        setNotifySuccess(
          `Revisión completada: no tienes tareas en estado Pendiente que venzan dentro de los próximos ${ntfyDaysBefore} días.`
        );
      } else if (result.sentCount > 0) {
        setNotifySuccess(
          `¡Listo! Se enviaron ${result.sentCount} alerta(s) a tu teléfono (${result.notifiedTasks
            .map((t) => t.title)
            .join(', ')}).`
        );
      } else {
        setNotifyError(
          'Se encontraron tareas próximas a vencer, pero no se pudo entregar la alerta a ntfy.'
        );
      }

      if (user) {
        const logs = await notificationService.getRecentNotificationLogs(
          user.id,
          5
        );
        setRecentLogs(logs);
      }
    } catch (err: unknown) {
      setNotifyError(
        err instanceof Error
          ? err.message
          : 'No se pudo ejecutar la revisión de tareas pendientes.'
      );
    } finally {
      setCheckingNow(false);
    }
  };

  const handleExportBackup = () => {
    setBackupError(null);
    const payload: AcademicBackupPayload = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      semesters,
      subjects: allSubjects,
      tasks: allTasks,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `respaldo-vertice-academico-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setBackupMessage(
      `Respaldo descargado (${semesters.length} semestres, ${allSubjects.length} materias, ${allTasks.length} actividades).`
    );
  };

  const handleImportBackup = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;
    setBackupMessage(null);
    setBackupError(null);

    if (file.size > 5 * 1024 * 1024) {
      setBackupError('El archivo supera el límite de seguridad de 5 MB.');
      return;
    }

    setSaving(true);
    try {
      const text = await file.text();
      const result = await academicService.restoreFromBackup(user.id, text);
      await refreshAll();
      setBackupMessage(
        `Restauración completada sin pérdida de datos: +${result.restoredSemesters} semestres, +${result.restoredSubjects} materias, +${result.restoredTasks} actividades.`
      );
    } catch (err: unknown) {
      setBackupError(
        err instanceof Error
          ? err.message
          : 'No se pudo restaurar el archivo de respaldo.'
      );
    } finally {
      setSaving(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const isNotificationsConfigured = Boolean(
    profile?.ntfy_enabled && profile?.ntfy_topic
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#2B2D31]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D8DADD] w-full max-w-xl overflow-hidden shadow-xl my-6">
        {/* Header */}
        <div className="px-6 py-4 bg-[#2B2D31] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {activeTab === 'notifications' ? (
              <BellRing className="w-5 h-5 text-[#FF6B4A]" />
            ) : (
              <GraduationCap className="w-5 h-5 text-[#FF6B4A]" />
            )}
            <h3 className="font-display font-bold text-base">
              {activeTab === 'notifications'
                ? 'Alertas al Teléfono (ntfy)'
                : 'Configuración Académica y Respaldo'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#D8DADD] hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-6 pt-3 pb-0 bg-[#F7F7F5] border-b border-[#D8DADD] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('academic')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'academic'
                ? 'border-[#FF6B4A] text-[#2B2D31] bg-white'
                : 'border-transparent text-[#5A6068] hover:text-[#2B2D31]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Perfil y Respaldo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'notifications'
                ? 'border-[#FF6B4A] text-[#2B2D31] bg-white'
                : 'border-transparent text-[#5A6068] hover:text-[#2B2D31]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Alertas al Teléfono</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                isNotificationsConfigured
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-[#D8DADD]/70 text-[#5A6068]'
              }`}
            >
              {isNotificationsConfigured ? 'Activas' : 'Inactivas'}
            </span>
          </button>
        </div>

        <form
          onSubmit={handleSaveAcademicAndNotifications}
          className="p-6 space-y-4 max-h-[78vh] overflow-y-auto"
        >
          {activeTab === 'academic' ? (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                  Nombre del Estudiante
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Universidad
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Carrera / Programa
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={career}
                    onChange={(e) => setCareer(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Periodo Actual
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Nota Máxima
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="100"
                    value={gradingScale}
                    onChange={(e) => setGradingScale(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Nota Mín. Aprobatoria
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={passingGrade}
                    onChange={(e) => setPassingGrade(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>
              </div>

              {/* Data Loss Protection & Local Backup Section */}
              <div className="p-4 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#FF6B4A]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2B2D31]">
                    Protección contra Pérdida de Información (Respaldo Local)
                  </span>
                </div>

                <p className="text-xs text-[#5A6068] leading-relaxed">
                  Además de la sincronización en tiempo real en Supabase con
                  políticas RLS, puedes descargar una copia completa de tus
                  semestres, materias, cortes y calificaciones o restaurarla en
                  cualquier momento.
                </p>

                {backupMessage && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{backupMessage}</span>
                  </div>
                )}

                {backupError && (
                  <div className="p-2.5 rounded-lg bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 text-xs text-[#2B2D31]">
                    {backupError}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="px-3.5 py-2 rounded-xl bg-[#2B2D31] hover:bg-[#3a3d42] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF6B4A]" />
                    <span>Descargar Respaldo (.JSON)</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#D8DADD]/40 text-[#2B2D31] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#5A6068]" />
                    <span>Restaurar Respaldo (.JSON)</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Toggle Card */}
              <div className="p-4 rounded-xl bg-[#2B2D31] text-white flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FF6B4A] flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold leading-snug">
                      Notificaciones automáticas al celular (ntfy)
                    </p>
                    <p className="text-xs text-[#D8DADD] mt-0.5 leading-relaxed">
                      Recibe avisos push diarios en tu teléfono cuando una tarea
                      en estado <strong>Pendiente</strong> esté a{' '}
                      <strong>{ntfyDaysBefore} días o menos</strong> de su fecha
                      de cierre. Funciona incluso con la web cerrada.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={ntfyEnabled}
                  onClick={handleToggleNtfy}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    ntfyEnabled ? 'bg-[#FF6B4A]' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      ntfyEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* 3-Step Setup Guide */}
              <div className="p-3.5 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2B2D31] flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#FF6B4A]" />
                    Cómo conectarlo en 1 minuto (100% gratis)
                  </span>
                  <a
                    href="https://ntfy.sh"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-semibold text-[#FF6B4A] hover:underline flex items-center gap-1"
                  >
                    <span>ntfy.sh</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <ol className="text-xs text-[#5A6068] space-y-1 list-decimal list-inside leading-relaxed">
                  <li>
                    Instala la app gratis <strong>ntfy</strong> en Android
                    (Google Play) o iPhone (App Store) — no requiere crear
                    cuenta.
                  </li>
                  <li>
                    Abre la app, toca <strong>+</strong> y suscríbete al{' '}
                    <strong>Tema Privado</strong> que aparece abajo.
                  </li>
                  <li>
                    Guarda cambios y pulsa <strong>Enviar prueba</strong> para
                    verificar que llega a tu teléfono.
                  </li>
                </ol>
              </div>

              {/* Topic Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                  Tema Privado de ntfy (tu canal único)
                </label>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    maxLength={64}
                    value={ntfyTopic}
                    onChange={(e) => setNtfyTopic(e.target.value)}
                    placeholder="Ej. vertice-acad-9k3m2p7x"
                    className="flex-1 min-w-[180px] px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateTopic}
                    title="Generar tema privado seguro"
                    className="px-3 py-2.5 rounded-xl bg-[#2B2D31] hover:bg-[#3a3d42] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF6B4A]" />
                    <span>Generar</span>
                  </button>
                  <button
                    type="button"
                    disabled={!ntfyTopic.trim()}
                    onClick={handleCopyTopic}
                    title="Copiar tema para pegarlo en la app ntfy"
                    className="px-3 py-2.5 rounded-xl bg-white hover:bg-[#F7F7F5] text-[#2B2D31] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    {copiedTopic ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#5A6068]" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-[#5A6068] mt-1">
                  Usa un código único y difícil de adivinar (6–64 caracteres:
                  letras, números, guiones). En ntfy el nombre del tema actúa
                  como contraseña del canal.
                </p>
              </div>

              {/* Schedule Options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Avisar desde
                  </label>
                  <select
                    value={ntfyDaysBefore}
                    onChange={(e) => setNtfyDaysBefore(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-medium focus:outline-none focus:border-[#FF6B4A] focus:bg-white cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 7, 10, 14].map((days) => (
                      <option key={days} value={days}>
                        {days === 1 ? '1 día antes' : `${days} días antes`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Hora diaria
                  </label>
                  <select
                    value={ntfyNotifyHour}
                    onChange={(e) => setNtfyNotifyHour(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white cursor-pointer"
                  >
                    {HOUR_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Zona horaria
                  </label>
                  <input
                    type="text"
                    value={ntfyTimezone}
                    onChange={(e) => setNtfyTimezone(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>
              </div>

              {/* Live Upcoming Pending Preview */}
              <div className="p-3.5 rounded-xl bg-white border border-[#D8DADD] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2B2D31] flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-[#FF6B4A]" />
                    Vista previa de alertas pendientes
                  </span>
                  <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded-full bg-[#F7F7F5] border border-[#D8DADD] text-[#2B2D31]">
                    {pendingPreview.inAlertWindowCount} en ventana ahora
                  </span>
                </div>

                {pendingPreview.nextTask ? (
                  <p className="text-xs text-[#5A6068] leading-relaxed">
                    Próxima tarea pendiente:{' '}
                    <strong className="text-[#2B2D31]">
                      {pendingPreview.nextTask.task.title}
                    </strong>{' '}
                    ({pendingPreview.nextTask.subjectName}) ·{' '}
                    {pendingPreview.nextTask.daysRemaining <= ntfyDaysBefore ? (
                      <span className="text-[#FF6B4A] font-semibold">
                        Ya está dentro del rango de aviso (faltan{' '}
                        {pendingPreview.nextTask.daysRemaining} día
                        {pendingPreview.nextTask.daysRemaining === 1 ? '' : 's'}).
                      </span>
                    ) : (
                      <span>
                        Comenzará a notificarte diariamente desde el{' '}
                        <strong className="text-[#2B2D31]">
                          {formatReadableShortDate(
                            pendingPreview.nextTask.startAlertDate
                          )}
                        </strong>{' '}
                        (faltan {pendingPreview.nextTask.daysRemaining} días).
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="text-xs text-[#5A6068]">
                    No tienes tareas en estado Pendiente con fecha de cierre
                    futura registrada.
                  </p>
                )}
              </div>

              {/* Feedback Banners */}
              {notifySuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{notifySuccess}</span>
                </div>
              )}

              {notifyError && (
                <div className="p-3 rounded-xl bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 text-xs text-[#2B2D31] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#FF6B4A] shrink-0 mt-0.5" />
                  <span>{notifyError}</span>
                </div>
              )}

              {/* Action Buttons: Test & Run Now */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={testingPush || !ntfyTopic.trim()}
                  onClick={handleSendTestPush}
                  className="px-3.5 py-2 rounded-xl bg-[#2B2D31] hover:bg-[#3a3d42] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5 text-[#FF6B4A]" />
                  <span>
                    {testingPush ? 'Enviando prueba...' : 'Enviar prueba al teléfono'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={checkingNow || !ntfyTopic.trim()}
                  onClick={handleCheckAndSendNow}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F7F5] text-[#2B2D31] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#5A6068] ${
                      checkingNow ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {checkingNow
                      ? 'Revisando tareas...'
                      : 'Enviar alertas pendientes ahora'}
                  </span>
                </button>
              </div>

              {/* Recent Notification History */}
              {recentLogs.length > 0 && (
                <div className="pt-2 border-t border-[#D8DADD] space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6068]">
                    Últimas alertas enviadas
                  </p>
                  <div className="space-y-1.5">
                    {recentLogs.map((log) => (
                      <div
                        key={log.id}
                        className="px-3 py-2 rounded-lg bg-[#F7F7F5] border border-[#D8DADD]/70 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#2B2D31] truncate block">
                            {taskTitleMap.get(log.task_id) || 'Tarea académica'}
                          </span>
                          <span className="text-[11px] text-[#5A6068]">
                            {log.days_remaining === 0
                              ? 'Aviso del día de entrega'
                              : `Faltaban ${log.days_remaining} día${
                                  log.days_remaining === 1 ? '' : 's'
                                }`}{' '}
                            · {new Date(log.sent_at).toLocaleString('es-CO')}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            log.status === 'sent'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-[#FF6B4A]/15 text-[#FF6B4A]'
                          }`}
                        >
                          {log.status === 'sent' ? 'Enviada' : 'Fallida'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8DADD]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#D8DADD] text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
