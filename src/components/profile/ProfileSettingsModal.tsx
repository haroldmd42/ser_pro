import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { PermissionState } from '@capacitor/core';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import {
  AcademicBackupPayload,
  academicService,
} from '@/services/academic.service';
import {
  formatHour12,
  isNativeMobileApp,
  nativeNotificationsService,
} from '@/services/native-notifications.service';
import { CustomSelect, SelectOption } from '@/components/shared/CustomSelect';
import { normalizeDecimalInput } from '@/core/utils/security';

export type ProfileModalSection = 'academic' | 'apk_notifications';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  initialSection?: ProfileModalSection;
  onClose: () => void;
}

const DAYS_BEFORE_OPTIONS: SelectOption[] = [
  {
    value: '1',
    label: '1 día antes',
    sublabel: 'Día anterior y día de entrega',
  },
  {
    value: '2',
    label: '2 días antes',
    sublabel: 'Días 2, 1 y día de entrega',
  },
  {
    value: '3',
    label: '3 días antes',
    sublabel: 'Días 3, 2, 1 y día de entrega',
    badge: 'Recomendado',
    dotColor: '#FF6B4A',
  },
  {
    value: '5',
    label: '5 días antes',
    sublabel: 'Aviso diario desde 5 días antes',
  },
  {
    value: '7',
    label: '7 días antes',
    sublabel: 'Con 1 semana de anticipación',
  },
];

const TIME_SLOTS: SelectOption[] = Array.from({ length: 34 }, (_, idx) => {
  const totalMinutes = (6 * 60) + idx * 30; // 06:00 AM to 10:30 PM
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const val = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  return {
    value: val,
    label: formatHour12(h, m),
    badge: h === 8 && m === 0 ? 'Ideal' : undefined,
  };
});

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  initialSection = 'academic',
  onClose,
}) => {
  const isNativeApk = isNativeMobileApp();
  const { user, profile, updateProfile } = useAuth();
  const {
    semesters,
    allSubjects,
    allTasks,
    refreshAll,
    resyncNativeNotifications,
  } = useAcademic();

  const [section, setSection] = useState<ProfileModalSection>(
    isNativeApk ? initialSection : 'academic'
  );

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

  // Native APK notification preferences (only used inside Android APK)
  const [apkAlertsEnabled, setApkAlertsEnabled] = useState(true);
  const [apkDaysBefore, setApkDaysBefore] = useState(3);
  const [apkNotifyHour, setApkNotifyHour] = useState(8);
  const [apkNotifyMinute, setApkNotifyMinute] = useState(0);
  const [displayPerm, setDisplayPerm] = useState<PermissionState>('prompt');
  const [exactPerm, setExactPerm] = useState<PermissionState>('granted');
  const [scheduledCount, setScheduledCount] = useState(0);
  const [testingNative, setTestingNative] = useState(false);
  const [apkFeedback, setApkFeedback] = useState<string | null>(null);
  const [apkError, setApkError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSection(isNativeApk ? initialSection : 'academic');
    setFullName(profile?.full_name || '');
    setUniversity(profile?.university || '');
    setCareer(profile?.career || '');
    setSemester(profile?.semester || '2026-2');
    setGradingScale(String(profile?.grading_scale ?? 5.0));
    setPassingGrade(String(profile?.passing_grade ?? 3.0));
    setSaveError(null);
    setBackupMessage(null);
    setBackupError(null);
    setApkFeedback(null);
    setApkError(null);

    if (isNativeApk) {
      const prefs = nativeNotificationsService.getPrefs();
      setApkAlertsEnabled(prefs.enabled);
      setApkDaysBefore(prefs.daysBefore);
      setApkNotifyHour(prefs.notifyHour);
      setApkNotifyMinute(prefs.notifyMinute);

      nativeNotificationsService.getPermissionStatus().then((st) => {
        setDisplayPerm(st.display);
        setExactPerm(st.exactAlarm);
      });
      nativeNotificationsService.getPendingCount().then(setScheduledCount);
    }
  }, [isOpen, initialSection, profile, isNativeApk]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setApkError(null);
    setApkFeedback(null);

    setSaving(true);
    try {
      if (isNativeApk && section === 'apk_notifications') {
        if (apkAlertsEnabled && displayPerm !== 'granted') {
          const granted =
            await nativeNotificationsService.requestDisplayPermission();
          setDisplayPerm(granted);
          if (granted !== 'granted') {
            setApkError(
              'Debes permitir las notificaciones en Android para activar los recordatorios.'
            );
            setSaving(false);
            return;
          }
        }

        nativeNotificationsService.savePrefs({
          enabled: apkAlertsEnabled,
          daysBefore: apkDaysBefore,
          notifyHour: apkNotifyHour,
          notifyMinute: apkNotifyMinute,
        });

        const count = await resyncNativeNotifications();
        setScheduledCount(count);
        setApkFeedback(
          apkAlertsEnabled
            ? `Configuración guardada en el teléfono (${count} recordatorio${
                count === 1 ? '' : 's'
              } programado${count === 1 ? '' : 's'}).`
            : 'Recordatorios nativos desactivados en este dispositivo.'
        );
        return;
      }

      const scaleNum = Math.max(
        1,
        Number(gradingScale.replace(/,/g, '.')) || 5.0
      );
      const passNum = Math.min(
        scaleNum,
        Math.max(0, Number(passingGrade.replace(/,/g, '.')) || 3.0)
      );

      await updateProfile({
        full_name: fullName.trim() || 'Estudiante',
        university: university.trim(),
        career: career.trim(),
        semester: semester.trim() || '2026-2',
        grading_scale: scaleNum,
        passing_grade: passNum,
      });
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la configuración.';
      if (section === 'apk_notifications') {
        setApkError(message);
      } else {
        setSaveError(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRequestAndroidPermission = async () => {
    setApkError(null);
    try {
      const state = await nativeNotificationsService.requestDisplayPermission();
      setDisplayPerm(state);
      if (state === 'granted') {
        const count = await resyncNativeNotifications();
        setScheduledCount(count);
        setApkFeedback('Permiso concedido y recordatorios sincronizados.');
      } else {
        setApkError(
          'Permiso denegado. Puedes habilitarlo desde Ajustes → Aplicaciones → Vértice Académico → Notificaciones.'
        );
      }
    } catch (err: unknown) {
      setApkError(
        err instanceof Error
          ? err.message
          : 'No se pudo solicitar el permiso de notificaciones.'
      );
    }
  };

  const handleEnableExactAlarms = async () => {
    try {
      const state = await nativeNotificationsService.openExactAlarmSettings();
      setExactPerm(state);
      if (state === 'granted') {
        const count = await resyncNativeNotifications();
        setScheduledCount(count);
      }
    } catch {
      // Ignore if device OS does not require exact alarm screen
    }
  };

  const handleTestNativeNotification = async () => {
    setApkError(null);
    setApkFeedback(null);
    setTestingNative(true);
    try {
      await nativeNotificationsService.sendTestNotification();
      const st = await nativeNotificationsService.getPermissionStatus();
      setDisplayPerm(st.display);
      setApkFeedback(
        '¡Alerta enviada! Verás la notificación nativa de Android en un instante.'
      );
    } catch (err: unknown) {
      setApkError(
        err instanceof Error
          ? err.message
          : 'No se pudo mostrar la notificación de prueba.'
      );
    } finally {
      setTestingNative(false);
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

  const selectedTimeSlot = `${String(apkNotifyHour).padStart(2, '0')}:${String(
    apkNotifyMinute
  ).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 bg-[#2B2D31]/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D8DADD] w-full max-w-2xl max-h-[calc(100dvh-1.25rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-xl my-auto">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#2B2D31] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {isNativeApk && section === 'apk_notifications' ? (
              <BellRing className="w-5 h-5 text-[#FF6B4A]" />
            ) : (
              <GraduationCap className="w-5 h-5 text-[#FF6B4A]" />
            )}
            <h3 className="font-display font-bold text-base">
              {isNativeApk && section === 'apk_notifications'
                ? 'Notificaciones Nativas (APK)'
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

        {/* Tab Bar rendered ONLY inside the Android APK */}
        {isNativeApk && (
          <div className="px-4 sm:px-6 pt-3 pb-0 bg-[#F7F7F5] border-b border-[#D8DADD] flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSection('academic')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                section === 'academic'
                  ? 'border-[#FF6B4A] text-[#2B2D31] bg-white'
                  : 'border-transparent text-[#5A6068] hover:text-[#2B2D31]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Perfil y Respaldo</span>
            </button>

            <button
              type="button"
              onClick={() => setSection('apk_notifications')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                section === 'apk_notifications'
                  ? 'border-[#FF6B4A] text-[#2B2D31] bg-white'
                  : 'border-transparent text-[#5A6068] hover:text-[#2B2D31]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Notificaciones App</span>
            </button>
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="p-4 sm:p-6 space-y-4 sm:space-y-5 flex-1 min-h-0 overflow-y-auto"
        >
          {!isNativeApk || section === 'academic' ? (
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
                    type="text"
                    inputMode="decimal"
                    value={gradingScale}
                    onChange={(e) =>
                      setGradingScale(normalizeDecimalInput(e.target.value))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Nota Mín. Aprobatoria
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={passingGrade}
                    onChange={(e) =>
                      setPassingGrade(normalizeDecimalInput(e.target.value))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                  />
                </div>
              </div>

              {saveError && (
                <div className="p-3 rounded-xl bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 text-xs text-[#2B2D31] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#FF6B4A] shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {/* Local Backup Section */}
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
              {/* Native Toggle Card */}
              <div className="p-4 rounded-xl bg-[#2B2D31] text-white flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FF6B4A] flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold leading-snug">
                      Recordatorios nativos en este teléfono
                    </p>
                    <p className="text-xs text-[#D8DADD] mt-0.5 leading-relaxed">
                      La APK agenda alarmas locales en tu Android a las{' '}
                      <strong className="text-white font-mono-num">
                        {formatHour12(apkNotifyHour, apkNotifyMinute)}
                      </strong>{' '}
                      desde{' '}
                      <strong className="text-white">
                        {apkDaysBefore} día{apkDaysBefore === 1 ? '' : 's'}{' '}
                        antes
                      </strong>{' '}
                      del cierre de cada entrega pendiente, incluso sin
                      internet.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={apkAlertsEnabled}
                  onClick={() => setApkAlertsEnabled((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    apkAlertsEnabled ? 'bg-[#FF6B4A]' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      apkAlertsEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Permission status banner if not granted */}
              {displayPerm !== 'granted' && (
                <div className="p-3.5 rounded-xl bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#2B2D31]">
                    <strong>Permiso de Android pendiente:</strong> Autoriza las
                    notificaciones para que el teléfono pueda mostrarte las
                    alertas.
                  </p>
                  <button
                    type="button"
                    onClick={handleRequestAndroidPermission}
                    className="px-3 py-1.5 rounded-lg bg-[#FF6B4A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Conceder permiso
                  </button>
                </div>
              )}

              {/* Schedule Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Avisar desde
                  </label>
                  <CustomSelect
                    value={String(apkDaysBefore)}
                    onChange={(val) => setApkDaysBefore(Number(val) || 3)}
                    options={DAYS_BEFORE_OPTIONS}
                    placeholder="Anticipación"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Hora del recordatorio
                  </label>
                  <CustomSelect
                    value={selectedTimeSlot}
                    onChange={(val) => {
                      const [hStr, mStr] = val.split(':');
                      setApkNotifyHour(Number(hStr) || 8);
                      setApkNotifyMinute(Number(mStr) || 0);
                    }}
                    options={TIME_SLOTS}
                    placeholder="Seleccionar hora"
                  />
                </div>
              </div>

              {/* Status & Exact Alarm Optional Setting */}
              <div className="p-3.5 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#2B2D31]">
                  <Clock className="w-4 h-4 text-[#FF6B4A] shrink-0" />
                  <span>
                    Recordatorios activos en este dispositivo:{' '}
                    <strong className="font-mono-num">{scheduledCount}</strong>
                  </span>
                </div>

                {exactPerm !== 'granted' && (
                  <button
                    type="button"
                    onClick={handleEnableExactAlarms}
                    className="text-xs font-semibold text-[#FF6B4A] hover:underline cursor-pointer"
                  >
                    Activar precisión exacta al minuto
                  </button>
                )}
              </div>

              {apkFeedback && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{apkFeedback}</span>
                </div>
              )}

              {apkError && (
                <div className="p-3 rounded-xl bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 text-xs text-[#2B2D31] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#FF6B4A] shrink-0 mt-0.5" />
                  <span>{apkError}</span>
                </div>
              )}

              <div>
                <button
                  type="button"
                  disabled={testingNative}
                  onClick={handleTestNativeNotification}
                  className="px-3.5 py-2.5 rounded-xl bg-[#2B2D31] hover:bg-[#3a3d42] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5 text-[#FF6B4A]" />
                  <span>
                    {testingNative
                      ? 'Enviando...'
                      : 'Probar notificación en mi teléfono'}
                  </span>
                </button>
              </div>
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
