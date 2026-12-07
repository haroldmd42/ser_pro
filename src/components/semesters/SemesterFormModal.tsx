import React, { useEffect, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  Edit3,
  Layers,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { CreateSemesterDTO, UniSemester } from '@/core/types/database.types';
import { useAcademic } from '@/context/AcademicContext';

interface SemesterFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEditingSemester?: UniSemester | null;
}

export const SemesterFormModal: React.FC<SemesterFormModalProps> = ({
  isOpen,
  onClose,
  initialEditingSemester = null,
}) => {
  const {
    semesters,
    allSubjects,
    activeSemesterId,
    setActiveSemesterId,
    createSemester,
    updateSemester,
    deleteSemester,
  } = useAcademic();

  const [editingSemester, setEditingSemester] = useState<UniSemester | null>(
    null
  );
  const [number, setNumber] = useState('2');
  const [name, setName] = useState('Semestre 2');
  const [period, setPeriod] = useState('2027-1');
  const [isCurrent, setIsCurrent] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initForNewSemester = () => {
    const maxNum = semesters.reduce((max, s) => Math.max(max, s.number), 0);
    const nextNum = maxNum + 1;
    setEditingSemester(null);
    setNumber(String(nextNum));
    setName(`Semestre ${nextNum}`);
    setPeriod(nextNum === 1 ? '2026-2' : `${2026 + Math.floor(nextNum / 2)}-${(nextNum % 2) + 1}`);
    setIsCurrent(true);
    setErrorMsg(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    if (initialEditingSemester) {
      setEditingSemester(initialEditingSemester);
      setNumber(String(initialEditingSemester.number));
      setName(initialEditingSemester.name);
      setPeriod(initialEditingSemester.period || '');
      setIsCurrent(initialEditingSemester.is_current);
      setErrorMsg(null);
    } else {
      initForNewSemester();
    }
  }, [isOpen, initialEditingSemester, semesters.length]);

  if (!isOpen) return null;

  const handleNumberChange = (val: string) => {
    setNumber(val);
    const parsed = parseInt(val, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      if (!editingSemester || name.startsWith('Semestre ')) {
        setName(`Semestre ${parsed}`);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setErrorMsg(null);

    const parsedNum = Math.max(1, Math.min(30, parseInt(number, 10) || 1));
    const dto: CreateSemesterDTO = {
      name: name.trim(),
      number: parsedNum,
      period: period.trim(),
      is_current: isCurrent,
    };

    setSaving(true);
    try {
      if (editingSemester) {
        await updateSemester(editingSemester.id, dto);
      } else {
        await createSemester(dto);
      }
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al guardar el semestre'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sem: UniSemester) => {
    if (semesters.length <= 1) {
      setErrorMsg('Debes mantener al menos un semestre registrado.');
      return;
    }
    const count = allSubjects.filter((s) => s.semester_id === sem.id).length;
    const confirmed = window.confirm(
      count > 0
        ? `¿Eliminar "${sem.name}" y sus ${count} materia(s) asociadas?`
        : `¿Eliminar "${sem.name}"?`
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      await deleteSemester(sem.id);
      if (editingSemester?.id === sem.id) {
        initForNewSemester();
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo eliminar el semestre'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B2D31]/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D8DADD] w-full max-w-xl max-h-[calc(100dvh-1.25rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#2B2D31] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-[#FF6B4A]" />
            <div>
              <h3 className="font-display font-bold text-base leading-tight">
                {editingSemester
                  ? `Editar ${editingSemester.name}`
                  : 'Crear Nuevo Semestre Académico'}
              </h3>
              <p className="text-[11px] text-[#D8DADD]">
                Organiza tus materias, cortes y promedios de forma independiente por semestre
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#D8DADD] hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 flex-1 min-h-0 overflow-y-auto">
          {/* Existing Semesters List */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6068]">
                Mis Semestres Registrados ({semesters.length})
              </span>
              {editingSemester && (
                <button
                  type="button"
                  onClick={initForNewSemester}
                  className="text-xs font-semibold text-[#FF6B4A] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear otro semestre</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {semesters.map((sem) => {
                const subCount = allSubjects.filter(
                  (s) => s.semester_id === sem.id
                ).length;
                const isActive = sem.id === activeSemesterId;
                const isBeingEdited = editingSemester?.id === sem.id;

                return (
                  <div
                    key={sem.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                      isBeingEdited
                        ? 'border-[#FF6B4A] bg-[#FF6B4A]/6'
                        : isActive
                        ? 'border-[#2B2D31] bg-[#F7F7F5]'
                        : 'border-[#D8DADD] bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSemesterId(sem.id);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold text-xs text-[#2B2D31] truncate">
                          {sem.name}
                        </span>
                        {sem.period && (
                          <span className="font-mono-num text-[10px] px-1.5 py-0.2 rounded bg-white border border-[#D8DADD] text-[#5A6068]">
                            {sem.period}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#5A6068] block mt-0.5">
                        {subCount} {subCount === 1 ? 'materia' : 'materias'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSemester(sem);
                          setNumber(String(sem.number));
                          setName(sem.name);
                          setPeriod(sem.period || '');
                          setIsCurrent(sem.is_current);
                        }}
                        title="Editar semestre"
                        className="p-1.5 rounded-lg hover:bg-[#D8DADD]/50 text-[#5A6068] hover:text-[#2B2D31] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {semesters.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDelete(sem)}
                          title="Eliminar semestre"
                          className="p-1.5 rounded-lg hover:bg-[#FF6B4A]/15 text-[#5A6068] hover:text-[#FF6B4A] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form to Create or Edit Semester */}
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-2xl bg-[#F7F7F5] border border-[#D8DADD] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-sm text-[#2B2D31] flex items-center gap-2">
                <CalendarRange className="w-4 h-4 text-[#FF6B4A]" />
                <span>
                  {editingSemester
                    ? `Modificar datos de ${editingSemester.name}`
                    : 'Datos del Nuevo Semestre'}
                </span>
              </h4>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 text-xs text-[#2B2D31]">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] mb-1">
                  N.º Semestre *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="20"
                  value={number}
                  onChange={(e) => handleNumberChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num font-bold focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] mb-1">
                  Nombre del Semestre *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Semestre 2"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-semibold focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] mb-1">
                  Periodo (Opc.)
                </label>
                <input
                  type="text"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="Ej. 2027-1"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isCurrent}
                onChange={(e) => setIsCurrent(e.target.checked)}
                className="w-4 h-4 accent-[#FF6B4A] rounded"
              />
              <span className="text-xs font-medium text-[#2B2D31] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Establecer como mi semestre activo predeterminado al iniciar sesión
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#D8DADD] bg-white text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {saving
                    ? 'Guardando...'
                    : editingSemester
                    ? 'Actualizar Semestre'
                    : `Crear ${name}`}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
