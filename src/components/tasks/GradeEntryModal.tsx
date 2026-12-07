import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Save, Trash2, TrendingUp, X } from 'lucide-react';
import {
  GradeSubmissionDTO,
  UniSubject,
  UniTask,
} from '@/core/types/database.types';
import { TASK_CATEGORIES } from '@/domain/constants/academic.constants';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import { calculateSubjectAnalytics } from '@/domain/utils/grade-calculator';
import {
  formatPercentValue,
  normalizeDecimalInput,
} from '@/core/utils/security';

const QUICK_CORTE_WEIGHTS = ['25', '33.33', '50', '66.67', '100'];

interface GradeEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: UniTask | null;
  subject: UniSubject | undefined;
  onSubmitGrade: (taskId: string, dto: GradeSubmissionDTO) => Promise<void>;
}

export const GradeEntryModal: React.FC<GradeEntryModalProps> = ({
  isOpen,
  onClose,
  task,
  subject,
  onSubmitGrade,
}) => {
  const { profile } = useAuth();
  const { tasks } = useAcademic();
  const scale = profile?.grading_scale ?? 5.0;
  const passing = profile?.passing_grade ?? 3.0;

  const [grade, setGrade] = useState('');
  const [maxGrade, setMaxGrade] = useState(String(scale));
  const [weightPercent, setWeightPercent] = useState('');
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [markCompleted, setMarkCompleted] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setGrade(
        task.grade !== null && task.grade !== undefined
          ? String(task.grade)
          : ''
      );
      setMaxGrade(String(task.max_grade || scale));
      setWeightPercent(
        task.weight_percent !== null && task.weight_percent !== undefined
          ? String(task.weight_percent)
          : ''
      );
      setFeedbackNotes(task.feedback_notes || '');
      setMarkCompleted(true);
    }
  }, [task, isOpen, scale]);

  if (!isOpen || !task) return null;

  const categoryMeta =
    TASK_CATEGORIES[task.task_type] ?? TASK_CATEGORIES.otro;

  // Live preview of subject's approximate average with this new grade
  const cleanGradeStr = grade.trim().replace(/,/g, '.');
  const parsedGradePreview =
    cleanGradeStr !== '' && !Number.isNaN(Number(cleanGradeStr))
      ? Math.max(0, Number(cleanGradeStr))
      : null;
  const parsedMaxPreview = Math.max(
    1,
    Number(maxGrade.replace(/,/g, '.')) || scale
  );
  const cleanWeightStr = weightPercent.trim().replace(/,/g, '.');
  const parsedWeightPreview =
    cleanWeightStr !== '' && !Number.isNaN(Number(cleanWeightStr))
      ? Math.max(0, Math.min(100, Number(cleanWeightStr)))
      : null;

  const simulatedTasks = tasks.map((t) =>
    t.id === task.id
      ? {
          ...t,
          grade: parsedGradePreview,
          max_grade: parsedMaxPreview,
          weight_percent: parsedWeightPreview,
          status: markCompleted ? ('completed' as const) : t.status,
        }
      : t
  );

  const simulatedAnalytics = subject
    ? calculateSubjectAnalytics(subject, simulatedTasks, scale, passing)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmitGrade(task.id, {
        grade: parsedGradePreview,
        max_grade: parsedMaxPreview,
        weight_percent: parsedWeightPreview,
        feedback_notes: feedbackNotes.trim(),
        mark_completed: markCompleted,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleClearGrade = async () => {
    setSaving(true);
    try {
      await onSubmitGrade(task.id, {
        grade: null,
        max_grade: parsedMaxPreview,
        weight_percent: parsedWeightPreview,
        feedback_notes: '',
        mark_completed: false,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B2D31]/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D8DADD] w-full max-w-lg max-h-[calc(100dvh-1.25rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-xl my-auto">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#2B2D31] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#FF6B4A]" />
            <div>
              <h3 className="font-display font-bold text-base leading-tight">
                Registrar Nota de Evaluación
              </h3>
              <p className="text-xs text-[#D8DADD]">
                {subject?.name || 'Materia'}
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
          className="p-4 sm:p-6 space-y-4 sm:space-y-5 flex-1 min-h-0 overflow-y-auto"
        >
          {/* Task Summary Banner */}
          <div className="p-3.5 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2B2D31] text-white flex items-center justify-center shrink-0 mt-0.5">
              <CategoryIcon category={task.task_type} className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#FF6B4A]">
                {categoryMeta.label}
              </span>
              <h4 className="font-display font-bold text-sm text-[#2B2D31] truncate">
                {task.title}
              </h4>
            </div>
          </div>

          {/* Grade Inputs */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                  Nota Obtenida *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={grade}
                  onChange={(e) =>
                    setGrade(normalizeDecimalInput(e.target.value))
                  }
                  placeholder={`Ej. ${(scale * 0.88).toFixed(2)}`}
                  className="w-full px-3.5 py-2.5 text-base font-bold bg-[#F7F7F5] border-2 border-[#FF6B4A] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                  Sobre Escala Máx.
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={maxGrade}
                  onChange={(e) =>
                    setMaxGrade(normalizeDecimalInput(e.target.value))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                  Peso / Corte (%)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={weightPercent}
                  onChange={(e) =>
                    setWeightPercent(normalizeDecimalInput(e.target.value))
                  }
                  placeholder="Ej. 33.33 o 66.67"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                />
              </div>
            </div>

            {/* Quick percentage presets for exact platform weights */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#5A6068] mr-1">
                Pesos frecuentes:
              </span>
              {QUICK_CORTE_WEIGHTS.map((preset) => {
                const isSelected = weightPercent === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWeightPercent(preset)}
                    className={`px-2 py-0.5 rounded-md font-mono-num text-[11px] font-semibold border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#2B2D31] text-white border-[#2B2D31]'
                        : 'bg-[#F7F7F5] text-[#5A6068] border-[#D8DADD] hover:text-[#2B2D31] hover:bg-white'
                    }`}
                  >
                    {preset}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Impact on Subject Approximate Average */}
          {simulatedAnalytics && (
            <div className="p-3.5 rounded-xl bg-[#2B2D31] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 text-[#FF6B4A]" />
                <div>
                  <span className="text-xs text-[#D8DADD] block">
                    Promedio aproximado resultante en {subject?.name}
                  </span>
                  <span className="text-[11px] text-[#D8DADD]/70">
                    {simulatedAnalytics.evaluatedWeightPercent > 0
                      ? `Ponderado (${formatPercentValue(simulatedAnalytics.evaluatedWeightPercent)}% evaluado)`
                      : `Promedio aritmético (${simulatedAnalytics.gradedTasksCount} notas)`}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`font-mono-num text-xl font-bold px-2.5 py-1 rounded-lg ${
                    simulatedAnalytics.approximateAverage === null
                      ? 'bg-white/10 text-[#D8DADD]'
                      : simulatedAnalytics.approximateAverage >= passing
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-[#FF6B4A]/25 text-[#FF6B4A]'
                  }`}
                >
                  {simulatedAnalytics.approximateAverage !== null
                    ? simulatedAnalytics.approximateAverage.toFixed(2)
                    : '—'}
                </span>
              </div>
            </div>
          )}

          {/* Feedback Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
              Retroalimentación o Comentarios de la Entrega
            </label>
            <textarea
              rows={2}
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              placeholder="Ej. Observaciones del profesor, puntos a reforzar para el siguiente corte..."
              className="w-full px-3.5 py-2 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
            />
          </div>

          {/* Auto-mark completed checkbox */}
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={markCompleted}
              onChange={(e) => setMarkCompleted(e.target.checked)}
              className="w-4 h-4 accent-[#FF6B4A] rounded"
            />
            <span className="text-xs font-medium text-[#2B2D31] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Marcar esta tarea como <strong>Cumplida</strong> al guardar la nota
            </span>
          </label>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-[#D8DADD]">
            {task.grade !== null ? (
              <button
                type="button"
                onClick={handleClearGrade}
                disabled={saving}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-[#5A6068] hover:text-[#FF6B4A] flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Quitar Nota</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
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
                <span>{saving ? 'Guardando...' : 'Guardar Calificación'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
