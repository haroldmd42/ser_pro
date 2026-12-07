import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  GraduationCap,
  Save,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import {
  AcademicBackupPayload,
  academicService,
} from '@/services/academic.service';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user, profile, updateProfile } = useAuth();
  const { semesters, allSubjects, allTasks, refreshAll } = useAcademic();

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

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFullName(profile?.full_name || '');
    setUniversity(profile?.university || '');
    setCareer(profile?.career || '');
    setSemester(profile?.semester || '2026-2');
    setGradingScale(String(profile?.grading_scale ?? 5.0));
    setPassingGrade(String(profile?.passing_grade ?? 3.0));
    setSaveError(null);
    setBackupMessage(null);
    setBackupError(null);
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSaveAcademicProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);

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
      });
      onClose();
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la configuración académica.'
      );
    } finally {
      setSaving(false);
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

  return (
    <div className="fixed inset-0 z-50 bg-[#2B2D31]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D8DADD] w-full max-w-2xl overflow-hidden shadow-xl my-6">
        {/* Header */}
        <div className="px-6 py-4 bg-[#2B2D31] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-5 h-5 text-[#FF6B4A]" />
            <h3 className="font-display font-bold text-base">
              Configuración Académica y Respaldo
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

        <form
          onSubmit={handleSaveAcademicProfile}
          className="p-6 space-y-5 max-h-[80vh] overflow-y-auto"
        >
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
