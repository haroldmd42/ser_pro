import React, { useEffect, useState } from 'react';
import { BookOpen, Layers, Percent, Save, X } from 'lucide-react';
import { CreateSubjectDTO, UniSubject } from '@/core/types/database.types';
import { SUBJECT_COLOR_TAGS } from '@/domain/constants/academic.constants';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import { CustomSelect, SelectOption } from '@/components/shared/CustomSelect';
import {
  formatPercentValue,
  normalizeDecimalInput,
} from '@/core/utils/security';

interface SubjectFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (dto: CreateSubjectDTO, existingId?: string) => Promise<void>;
  editingSubject?: UniSubject | null;
}

export const SubjectFormModal: React.FC<SubjectFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingSubject,
}) => {
  const { profile } = useAuth();
  const { semesters, activeSemester } = useAcademic();
  const scale = profile?.grading_scale ?? 5.0;

  const [semesterId, setSemesterId] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [professor, setProfessor] = useState('');
  const [credits, setCredits] = useState('3');
  const [targetGrade, setTargetGrade] = useState(
    String(Math.round(scale * 0.85 * 10) / 10)
  );
  const [corte1Weight, setCorte1Weight] = useState('30');
  const [corte2Weight, setCorte2Weight] = useState('30');
  const [corte3Weight, setCorte3Weight] = useState('40');
  const [colorTag, setColorTag] = useState(SUBJECT_COLOR_TAGS[0].hex);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingSubject) {
      setSemesterId(
        editingSubject.semester_id ||
          activeSemester?.id ||
          semesters[0]?.id ||
          ''
      );
      setName(editingSubject.name);
      setCode(editingSubject.code);
      setProfessor(editingSubject.professor);
      setCredits(String(editingSubject.credits));
      setTargetGrade(String(editingSubject.target_grade));
      setCorte1Weight(String(editingSubject.corte_1_weight ?? 30));
      setCorte2Weight(String(editingSubject.corte_2_weight ?? 30));
      setCorte3Weight(String(editingSubject.corte_3_weight ?? 40));
      setColorTag(editingSubject.color_tag || SUBJECT_COLOR_TAGS[0].hex);
    } else {
      setSemesterId(activeSemester?.id || semesters[0]?.id || '');
      setName('');
      setCode('');
      setProfessor('');
      setCredits('3');
      setTargetGrade(String(Math.round(scale * 0.85 * 10) / 10));
      setCorte1Weight('30');
      setCorte2Weight('30');
      setCorte3Weight('40');
      setColorTag(SUBJECT_COLOR_TAGS[0].hex);
    }
  }, [editingSubject, activeSemester, semesters, isOpen, scale]);

  if (!isOpen) return null;

  const semesterOptions: SelectOption[] = semesters.map((sem) => ({
    value: sem.id,
    label: sem.name,
    badge: sem.period || undefined,
    icon: <Layers className="w-3.5 h-3.5" />,
  }));

  const selectedSemesterObj =
    semesters.find((s) => s.id === semesterId) || activeSemester;

  const w1 = Math.max(
    0,
    Math.min(100, parseFloat(corte1Weight.replace(/,/g, '.')) || 0)
  );
  const w2 = Math.max(
    0,
    Math.min(100, parseFloat(corte2Weight.replace(/,/g, '.')) || 0)
  );
  const w3 = Math.max(
    0,
    Math.min(100, parseFloat(corte3Weight.replace(/,/g, '.')) || 0)
  );
  const totalWeight = Math.round((w1 + w2 + w3) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      await onSave(
        {
          semester_id: semesterId || activeSemester?.id || null,
          name: name.trim(),
          code: code.trim().toUpperCase(),
          professor: professor.trim(),
          credits: Math.max(0, Math.min(30, parseInt(credits, 10) || 3)),
          semester: selectedSemesterObj?.name || 'Semestre 1',
          color_tag: colorTag,
          target_grade: Math.max(
            0,
            Math.min(
              scale,
              parseFloat(targetGrade.replace(/,/g, '.')) || scale * 0.8
            )
          ),
          corte_1_weight: w1,
          corte_2_weight: w2,
          corte_3_weight: w3,
        },
        editingSubject?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B2D31]/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D8DADD] w-full max-w-lg max-h-[calc(100dvh-1.25rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-xl my-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#2B2D31] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#FF6B4A]" />
            <div>
              <h3 className="font-display font-bold text-base leading-tight">
                {editingSubject ? 'Editar Materia' : 'Registrar Nueva Materia'}
              </h3>
              <p className="text-[11px] text-[#D8DADD]">
                Asignada a {selectedSemesterObj?.name || 'Semestre 1'}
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

        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 space-y-4 flex-1 min-h-0 overflow-y-auto"
        >
          {/* Semester Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
              Semestre Académico *
            </label>
            <CustomSelect
              value={semesterId}
              onChange={setSemesterId}
              options={semesterOptions}
              placeholder="Seleccionar semestre"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Nombre de la Materia *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Arquitectura de Software"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Código / Sigla
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ej. ISW-402"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num uppercase focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
              Docente / Profesor
            </label>
            <input
              type="text"
              value={professor}
              onChange={(e) => setProfessor(e.target.value)}
              placeholder="Ej. Ing. Roberto Salazar"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Créditos Académicos
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Nota Meta (sobre {scale.toFixed(1)})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetGrade}
                onChange={(e) =>
                  setTargetGrade(normalizeDecimalInput(e.target.value))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
              />
            </div>
          </div>

          {/* Corte Weights Configuration */}
          <div className="p-4 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2B2D31] flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-[#FF6B4A]" />
                Porcentaje de cada Corte en la Materia
              </span>
              <span
                className={`font-mono-num text-xs font-bold px-2 py-0.5 rounded-md ${
                  Math.abs(totalWeight - 100) <= 0.06
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-[#FF6B4A]/15 text-[#FF6B4A]'
                }`}
              >
                Suma: {formatPercentValue(totalWeight)}%
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#5A6068] mb-1">
                  1er Corte (%)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={corte1Weight}
                  onChange={(e) =>
                    setCorte1Weight(normalizeDecimalInput(e.target.value))
                  }
                  placeholder="Ej. 30 o 33.33"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5A6068] mb-1">
                  2do Corte (%)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={corte2Weight}
                  onChange={(e) =>
                    setCorte2Weight(normalizeDecimalInput(e.target.value))
                  }
                  placeholder="Ej. 30 o 33.33"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5A6068] mb-1">
                  3er Corte (%)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={corte3Weight}
                  onChange={(e) =>
                    setCorte3Weight(normalizeDecimalInput(e.target.value))
                  }
                  placeholder="Ej. 40 o 33.34"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-2">
              Identificador Visual
            </label>
            <div className="flex flex-wrap gap-2.5">
              {SUBJECT_COLOR_TAGS.map((tag) => {
                const selected = colorTag === tag.hex;
                return (
                  <button
                    key={tag.hex}
                    type="button"
                    onClick={() => setColorTag(tag.hex)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? 'border-[#2B2D31] bg-[#2B2D31] text-white shadow-2xs'
                        : 'border-[#D8DADD] bg-[#F7F7F5] text-[#2B2D31] hover:bg-white'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/30"
                      style={{ backgroundColor: tag.hex }}
                    />
                    <span>{tag.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8DADD]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#D8DADD] text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? 'Guardando...'
                  : editingSubject
                  ? 'Actualizar Materia'
                  : 'Crear Materia'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
