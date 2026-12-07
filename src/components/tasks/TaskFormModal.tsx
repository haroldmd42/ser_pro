import React, { useEffect, useState } from 'react';
import { Award, CheckSquare, Layers, Save, X } from 'lucide-react';
import {
  AcademicCorteId,
  CreateTaskDTO,
  TaskCategoryType,
  TaskPriority,
  TaskStatus,
  UniSubject,
  UniTask,
} from '@/core/types/database.types';
import {
  ACADEMIC_CORTES,
  ACADEMIC_CORTE_LIST,
  getSubjectCorteWeight,
  TASK_CATEGORY_LIST,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from '@/domain/constants/academic.constants';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { CustomSelect, SelectOption } from '@/components/shared/CustomSelect';
import { CustomDatePicker } from '@/components/shared/CustomDatePicker';
import { useAuth } from '@/context/AuthContext';
import {
  formatPercentValue,
  normalizeDecimalInput,
} from '@/core/utils/security';

const QUICK_CORTE_WEIGHTS = ['25', '33.33', '50', '66.67', '100'];

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: UniSubject[];
  defaultSubjectId?: string | null;
  defaultCorte?: AcademicCorteId | null;
  defaultCategory?: TaskCategoryType | null;
  editingTask?: UniTask | null;
  onSave: (dto: CreateTaskDTO, existingId?: string) => Promise<void>;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  onClose,
  subjects,
  defaultSubjectId,
  defaultCorte,
  defaultCategory,
  editingTask,
  onSave,
}) => {
  const { profile } = useAuth();
  const scale = profile?.grading_scale ?? 5.0;

  const [subjectId, setSubjectId] = useState('');
  const [corte, setCorte] = useState<AcademicCorteId>('corte_1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskType, setTaskType] = useState<TaskCategoryType>('parcial');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [weightPercent, setWeightPercent] = useState('');
  const [grade, setGrade] = useState('');
  const [maxGrade, setMaxGrade] = useState(String(scale));
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingTask) {
      setSubjectId(editingTask.subject_id);
      setCorte(editingTask.corte || 'corte_1');
      setTitle(editingTask.title);
      setDescription(editingTask.description || '');
      setTaskType(editingTask.task_type);
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setDueDate(
        editingTask.due_date
          ? new Date(editingTask.due_date).toISOString().slice(0, 10)
          : ''
      );
      setWeightPercent(
        editingTask.weight_percent !== null &&
          editingTask.weight_percent !== undefined
          ? String(editingTask.weight_percent)
          : ''
      );
      setGrade(
        editingTask.grade !== null && editingTask.grade !== undefined
          ? String(editingTask.grade)
          : ''
      );
      setMaxGrade(String(editingTask.max_grade || scale));
      setFeedbackNotes(editingTask.feedback_notes || '');
    } else {
      setSubjectId(defaultSubjectId || subjects[0]?.id || '');
      setCorte(defaultCorte || 'corte_1');
      setTitle('');
      setDescription('');
      setTaskType(defaultCategory || 'parcial');
      setStatus('pending');
      setPriority('medium');
      setDueDate('');
      setWeightPercent('');
      setGrade('');
      setMaxGrade(String(scale));
      setFeedbackNotes('');
    }
  }, [
    editingTask,
    defaultSubjectId,
    defaultCorte,
    defaultCategory,
    subjects,
    isOpen,
    scale,
  ]);

  if (!isOpen) return null;

  const selectedSubject = subjects.find((s) => s.id === subjectId) || subjects[0];

  const subjectOptions: SelectOption[] = subjects.map((sub) => ({
    value: sub.id,
    label: sub.name,
    badge: sub.code || undefined,
    dotColor: sub.color_tag || '#FF6B4A',
  }));

  const statusOptions: SelectOption[] = (
    Object.keys(TASK_STATUS_META) as TaskStatus[]
  ).map((st) => ({
    value: st,
    label: TASK_STATUS_META[st].label,
    dotColor: TASK_STATUS_META[st].dotColor,
  }));

  const priorityOptions: SelectOption[] = (
    Object.keys(TASK_PRIORITY_META) as TaskPriority[]
  ).map((pr) => ({
    value: pr,
    label: TASK_PRIORITY_META[pr].label,
    dotColor: TASK_PRIORITY_META[pr].dotColor,
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !title.trim()) return;

    const cleanGrade = grade.trim().replace(/,/g, '.');
    const parsedGrade =
      cleanGrade !== '' && !Number.isNaN(Number(cleanGrade))
        ? Math.max(0, parseFloat(cleanGrade))
        : null;
    const parsedMaxGrade = Math.max(
      1,
      parseFloat(maxGrade.replace(/,/g, '.')) || scale
    );
    const cleanWeight = weightPercent.trim().replace(/,/g, '.');
    const parsedWeight =
      cleanWeight !== '' && !Number.isNaN(Number(cleanWeight))
        ? Math.max(0, Math.min(100, parseFloat(cleanWeight)))
        : null;

    const corteWeight = getSubjectCorteWeight(selectedSubject, corte);

    setSaving(true);
    try {
      await onSave(
        {
          subject_id: subjectId,
          corte,
          corte_weight_percent: corteWeight,
          title: title.trim(),
          description: description.trim(),
          task_type: taskType,
          status,
          priority,
          due_date: dueDate
            ? new Date(`${dueDate}T23:59:00`).toISOString()
            : null,
          grade: parsedGrade,
          max_grade: parsedMaxGrade,
          weight_percent: parsedWeight,
          feedback_notes: feedbackNotes.trim(),
        },
        editingTask?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const activeCorteWeight = getSubjectCorteWeight(selectedSubject, corte);

  return (
    <div className="fixed inset-0 z-50 bg-[#2B2D31]/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D8DADD] w-full max-w-2xl max-h-[calc(100dvh-1.25rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#2B2D31] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <CheckSquare className="w-5 h-5 text-[#FF6B4A]" />
            <div>
              <h3 className="font-display font-bold text-base leading-tight">
                {editingTask
                  ? 'Editar Actividad o Evaluación'
                  : 'Registrar Actividad por Corte Académico'}
              </h3>
              <p className="text-[11px] text-[#D8DADD]">
                {selectedSubject
                  ? `${selectedSubject.name} · Cortes configurados (${selectedSubject.corte_1_weight}% / ${selectedSubject.corte_2_weight}% / ${selectedSubject.corte_3_weight}%)`
                  : 'Selecciona la materia y el corte correspondiente'}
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
          {/* 1. Subject & Title */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Materia *
              </label>
              <CustomSelect
                value={subjectId}
                onChange={setSubjectId}
                options={subjectOptions}
                placeholder="Seleccionar materia"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Nombre de la Actividad / Evaluación *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Primer Parcial, Quiz 1, Entrega de Proyecto..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
              />
            </div>
          </div>

          {/* 2. Academic Corte Selector (Dynamic weights from the selected Subject!) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-2">
              Corte Académico en {selectedSubject?.name || 'la Materia'} *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {ACADEMIC_CORTE_LIST.map((c) => {
                const isSelected = corte === c.id;
                const subjectCorteWeight = getSubjectCorteWeight(
                  selectedSubject,
                  c.id
                );

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCorte(c.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#2B2D31] text-white border-[#2B2D31] shadow-xs'
                        : 'bg-[#F7F7F5] text-[#2B2D31] border-[#D8DADD] hover:bg-white hover:border-[#5A6068]'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold block">
                        {c.label}
                      </span>
                      <span
                        className={`text-[11px] ${
                          isSelected ? 'text-[#D8DADD]' : 'text-[#5A6068]'
                        }`}
                      >
                        Valor del corte: {subjectCorteWeight}%
                      </span>
                    </div>
                    <span
                      className={`font-mono-num text-xs font-bold px-2 py-1 rounded-lg ${
                        isSelected
                          ? 'bg-[#FF6B4A] text-white'
                          : 'bg-white text-[#2B2D31] border border-[#D8DADD]'
                      }`}
                    >
                      {subjectCorteWeight}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Task Type / Category Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-2">
              Tipo de Actividad dentro del Corte *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TASK_CATEGORY_LIST.map((cat) => {
                const isSelected = taskType === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTaskType(cat.id)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#2B2D31] text-white border-[#2B2D31] shadow-2xs'
                        : 'bg-[#F7F7F5] text-[#2B2D31] border-[#D8DADD] hover:bg-white'
                    }`}
                  >
                    <span
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? 'bg-[#FF6B4A] text-white'
                          : 'bg-white text-[#5A6068] border border-[#D8DADD]'
                      }`}
                    >
                      <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <span className="truncate block">{cat.shortLabel}</span>
                      <span
                        className={`text-[9px] uppercase tracking-wider block ${
                          isSelected ? 'text-[#D8DADD]' : 'text-[#5A6068]'
                        }`}
                      >
                        {cat.kindLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Custom Select Dropdowns for Status, Priority, CustomDatePicker & Weight in Corte */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Estado
              </label>
              <CustomSelect
                value={status}
                onChange={(val) => setStatus(val as TaskStatus)}
                options={statusOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Prioridad
              </label>
              <CustomSelect
                value={priority}
                onChange={(val) => setPriority(val as TaskPriority)}
                options={priorityOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Fecha Límite
              </label>
              <CustomDatePicker
                value={dueDate}
                onChange={setDueDate}
                placeholder="Elegir fecha"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                Peso en el Corte (%)
              </label>
              <div className="relative">
                <Layers className="w-3.5 h-3.5 text-[#5A6068] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="decimal"
                  value={weightPercent}
                  onChange={(e) =>
                    setWeightPercent(normalizeDecimalInput(e.target.value))
                  }
                  placeholder="Ej. 33.33 o 66.67"
                  className="w-full pl-8 pr-3 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1 mt-1.5">
                {QUICK_CORTE_WEIGHTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWeightPercent(preset)}
                    className={`px-1.5 py-0.5 rounded font-mono-num text-[10px] font-semibold border transition-colors cursor-pointer ${
                      weightPercent === preset
                        ? 'bg-[#2B2D31] text-white border-[#2B2D31]'
                        : 'bg-[#F7F7F5] text-[#5A6068] border-[#D8DADD] hover:text-[#2B2D31]'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
              Descripción / Detalles de la Actividad
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Criterios de entrega, temas a evaluar o instrucciones..."
              className="w-full px-3.5 py-2 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
            />
          </div>

          {/* Optional Grade Entry Section */}
          <div className="p-4 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#FF6B4A]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#2B2D31]">
                  Calificación (Opcional — regístrala ahora o cuando recibas tu nota)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#5A6068] mb-1">
                  Nota Obtenida
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={grade}
                  onChange={(e) => {
                    const nextVal = normalizeDecimalInput(e.target.value);
                    setGrade(nextVal);
                    if (nextVal.trim() !== '') {
                      setStatus('completed');
                    }
                  }}
                  placeholder="Sin calificar aún"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5A6068] mb-1">
                  Rango Máximo
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={maxGrade}
                  onChange={(e) =>
                    setMaxGrade(normalizeDecimalInput(e.target.value))
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] font-mono-num focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5A6068] mb-1">
                  Retroalimentación Docente
                </label>
                <input
                  type="text"
                  value={feedbackNotes}
                  onChange={(e) => setFeedbackNotes(e.target.value)}
                  placeholder="Observación opcional..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#D8DADD]">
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
                  : editingTask
                  ? 'Guardar Cambios'
                  : `Registrar en ${ACADEMIC_CORTES[corte].shortLabel} (${formatPercentValue(activeCorteWeight)}%)`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
