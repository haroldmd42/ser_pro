import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  LayoutList,
  Percent,
  Plus,
  Table2,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AcademicCorteId,
  TaskCategoryType,
  UniSubject,
  UniTask,
} from '@/core/types/database.types';
import {
  ACADEMIC_CORTES,
  ACADEMIC_CORTE_LIST,
  getSubjectCorteWeight,
  TASK_CATEGORIES,
  TASK_CATEGORY_LIST,
  TASK_PRIORITY_META,
} from '@/domain/constants/academic.constants';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import { CategoryIcon } from '@/components/shared/CategoryIcon';

interface SubjectsViewProps {
  selectedSubjectId: string | null;
  onSelectSubject: (id: string | null) => void;
  onOpenNewSubject: () => void;
  onOpenEditSubject: (subject: UniSubject) => void;
  onOpenNewTask: (
    subjectId?: string,
    category?: TaskCategoryType,
    corte?: AcademicCorteId
  ) => void;
  onOpenEditTask: (task: UniTask) => void;
  onOpenGradeModal: (task: UniTask) => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  selectedSubjectId,
  onSelectSubject,
  onOpenNewSubject,
  onOpenEditSubject,
  onOpenNewTask,
  onOpenEditTask,
  onOpenGradeModal,
}) => {
  const { profile } = useAuth();
  const {
    activeSemester,
    subjects,
    subjectAnalytics,
    updateSubject,
    deleteSubject,
    toggleTaskCompletion,
    deleteTask,
  } = useAcademic();

  const [viewMode, setViewMode] = useState<'cortes' | 'categories'>('cortes');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending' | 'completed'
  >('all');
  const [collapsedCortes, setCollapsedCortes] = useState<
    Record<string, boolean>
  >({});

  // Inline Corte Percentage Editor state
  const [editingCorteId, setEditingCorteId] =
    useState<AcademicCorteId | null>(null);
  const [corteWeightInput, setCorteWeightInput] = useState<string>('');
  const [savingCorteWeight, setSavingCorteWeight] = useState<boolean>(false);

  const scale = profile?.grading_scale ?? 5.0;
  const passing = profile?.passing_grade ?? 3.0;

  if (subjects.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#D8DADD] p-10 text-center max-w-xl mx-auto">
        <BookOpen className="w-10 h-10 text-[#FF6B4A] mx-auto mb-3" />
        <h3 className="font-display font-bold text-lg text-[#2B2D31]">
          Aún no tienes materias en {activeSemester?.name || 'este semestre'}
        </h3>
        <p className="text-xs text-[#5A6068] mt-1 mb-5">
          Crea las asignaturas de <strong>{activeSemester?.name || 'este semestre'}</strong> para organizar tus actividades por Cortes Académicos y personalizar el porcentaje de cada corte.
        </p>
        <button
          type="button"
          onClick={onOpenNewSubject}
          className="px-5 py-2.5 rounded-xl bg-[#FF6B4A] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Materia en {activeSemester?.name || 'Semestre'}</span>
        </button>
      </div>
    );
  }

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) || subjects[0];
  const stats = subjectAnalytics[activeSubject.id];

  const handleDeleteSubject = async (subject: UniSubject) => {
    const confirmed = window.confirm(
      `¿Eliminar la materia "${subject.name}" y todas sus tareas asociadas?`
    );
    if (!confirmed) return;
    await deleteSubject(subject.id);
    if (selectedSubjectId === subject.id) {
      onSelectSubject(null);
    }
  };

  const handleDeleteTask = async (task: UniTask) => {
    const confirmed = window.confirm(`¿Eliminar la actividad "${task.title}"?`);
    if (!confirmed) return;
    await deleteTask(task.id);
  };

  const toggleCorteCollapse = (corteId: AcademicCorteId) => {
    setCollapsedCortes((prev) => ({
      ...prev,
      [corteId]: !prev[corteId],
    }));
  };

  const startEditingCorteWeight = (corteId: AcademicCorteId) => {
    const currentW = getSubjectCorteWeight(activeSubject, corteId);
    setEditingCorteId(corteId);
    setCorteWeightInput(String(currentW));
  };

  const saveCorteWeight = async (corteId: AcademicCorteId) => {
    const parsed = parseFloat(corteWeightInput);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) return;

    const rounded = Math.round(parsed * 100) / 100;
    setSavingCorteWeight(true);
    try {
      const payload =
        corteId === 'corte_1'
          ? { corte_1_weight: rounded }
          : corteId === 'corte_2'
          ? { corte_2_weight: rounded }
          : { corte_3_weight: rounded };

      await updateSubject(activeSubject.id, payload);
      setEditingCorteId(null);
    } finally {
      setSavingCorteWeight(false);
    }
  };

  const w1 = getSubjectCorteWeight(activeSubject, 'corte_1');
  const w2 = getSubjectCorteWeight(activeSubject, 'corte_2');
  const w3 = getSubjectCorteWeight(activeSubject, 'corte_3');

  return (
    <div className="space-y-6">
      {/* Top Subject Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2.5">
        {subjects.map((sub) => {
          const subStats = subjectAnalytics[sub.id];
          const avg = subStats?.approximateAverage ?? null;
          const isSelected = sub.id === activeSubject.id;

          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => {
                onSelectSubject(sub.id);
                setEditingCorteId(null);
              }}
              className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#2B2D31] text-white border-[#2B2D31] shadow-xs'
                  : 'bg-white text-[#2B2D31] border-[#D8DADD] hover:border-[#5A6068]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: sub.color_tag || '#FF6B4A' }}
              />
              <span>{sub.name}</span>
              <span
                className={`font-mono-num px-2 py-0.5 rounded-md text-[11px] ${
                  isSelected
                    ? 'bg-white/15 text-white'
                    : avg === null
                    ? 'bg-[#F7F7F5] text-[#5A6068]'
                    : avg >= passing
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-[#FF6B4A]/12 text-[#FF6B4A]'
                }`}
              >
                {avg !== null ? avg.toFixed(2) : 'S/N'}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenNewSubject}
          className="px-3.5 py-2.5 rounded-xl border border-dashed border-[#5A6068] text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] hover:border-[#2B2D31] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nueva Materia</span>
        </button>
      </div>

      {/* Active Subject Hero Banner & Grade Summary */}
      <div className="bg-white rounded-2xl border border-[#D8DADD] overflow-hidden shadow-2xs">
        <div
          className="h-2 w-full"
          style={{ backgroundColor: activeSubject.color_tag || '#FF6B4A' }}
        />
        <div className="p-6 lg:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                {activeSubject.code && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#2B2D31] text-white font-mono-num text-xs font-bold">
                    {activeSubject.code}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-[#F7F7F5] border border-[#D8DADD] text-xs font-medium text-[#5A6068]">
                  {activeSubject.credits} Créditos Académicos
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F7F7F5] border border-[#D8DADD] text-xs font-mono-num font-semibold text-[#2B2D31]">
                  Cortes: {w1}% · {w2}% · {w3}%
                </span>
              </div>

              <h2 className="font-display text-2xl font-bold text-[#2B2D31]">
                {activeSubject.name}
              </h2>
              {activeSubject.professor && (
                <p className="text-sm text-[#5A6068] mt-0.5">
                  Docente:{' '}
                  <strong className="text-[#2B2D31]">
                    {activeSubject.professor}
                  </strong>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() => onOpenNewTask(activeSubject.id)}
                  className="px-4 py-2 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Registrar Tarea / Evaluación</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenEditSubject(activeSubject)}
                  className="px-3.5 py-2 rounded-xl bg-[#F7F7F5] hover:bg-[#D8DADD]/50 text-[#2B2D31] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#5A6068]" />
                  <span>Editar Materia y Cortes</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteSubject(activeSubject)}
                  className="px-3 py-2 rounded-xl bg-[#F7F7F5] hover:bg-[#FF6B4A]/15 text-[#5A6068] hover:text-[#FF6B4A] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
            </div>

            {/* Grade Analytics Box */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F7F7F5] p-4 rounded-2xl border border-[#D8DADD] shrink-0">
              <div className="p-2.5 bg-white rounded-xl border border-[#D8DADD]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] block">
                  Promedio Evaluado
                </span>
                <span
                  className={`font-mono-num text-2xl font-bold block mt-1 ${
                    stats?.approximateAverage === null
                      ? 'text-[#5A6068]'
                      : stats.approximateAverage >= passing
                      ? 'text-emerald-700'
                      : 'text-[#FF6B4A]'
                  }`}
                >
                  {stats?.approximateAverage !== null &&
                  stats?.approximateAverage !== undefined
                    ? stats.approximateAverage.toFixed(2)
                    : 'S/N'}
                </span>
                <span className="text-[10px] text-[#5A6068]">
                  De lo calificado ({stats?.evaluatedWeightPercent ?? 0}%)
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-[#D8DADD]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] block">
                  Total Nota Única
                </span>
                <span className="font-mono-num text-2xl font-bold text-[#2B2D31] block mt-1">
                  {stats ? stats.totalCourseGrade.toFixed(2) : '0.00'}
                </span>
                <span className="text-[10px] text-[#5A6068] font-mono-num">
                  Acumulado ({stats ? stats.totalCoursePercent.toFixed(2) : '0.00'}%)
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-[#D8DADD]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] block">
                  Notas por Corte
                </span>
                <div className="font-mono-num text-xs font-bold text-[#2B2D31] mt-1.5 space-y-0.5">
                  <div className="flex justify-between">
                    <span className="text-[#5A6068]">C1 ({w1}%):</span>
                    <span>
                      {stats?.byCorte.corte_1.corteTotalGrade.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A6068]">C2 ({w2}%):</span>
                    <span>
                      {stats?.byCorte.corte_2.corteTotalGrade.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A6068]">C3 ({w3}%):</span>
                    <span>
                      {stats?.byCorte.corte_3.corteTotalGrade.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-[#D8DADD]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] block">
                  Avance Tareas
                </span>
                <span className="font-mono-num text-xl font-bold text-[#2B2D31] block mt-1">
                  {stats?.completedTasks ?? 0} / {stats?.totalTasks ?? 0}
                </span>
                <span className="text-[10px] text-[#FF6B4A] font-semibold">
                  {stats?.pendingTasks ?? 0} pendientes
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* View Mode Switcher & Status Filter */}
      <div className="bg-white rounded-2xl border border-[#D8DADD] p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('cortes')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              viewMode === 'cortes'
                ? 'bg-[#2B2D31] text-white shadow-2xs'
                : 'bg-[#F7F7F5] text-[#5A6068] hover:text-[#2B2D31]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5 text-[#FF6B4A]" />
            <span>Planilla por Cortes Académicos</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('categories')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              viewMode === 'categories'
                ? 'bg-[#2B2D31] text-white shadow-2xs'
                : 'bg-[#F7F7F5] text-[#5A6068] hover:text-[#2B2D31]'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5 text-[#FF6B4A]" />
            <span>Agrupado por Tipo de Evaluación</span>
          </button>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-[#5A6068] mr-1">
            Mostrar:
          </span>
          {(
            [
              { id: 'all', label: `Todas (${stats?.totalTasks ?? 0})` },
              {
                id: 'pending',
                label: `Pendientes (${stats?.pendingTasks ?? 0})`,
              },
              {
                id: 'completed',
                label: `Cumplidas (${stats?.completedTasks ?? 0})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#FF6B4A] text-white'
                  : 'bg-[#F7F7F5] text-[#5A6068] hover:text-[#2B2D31]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* MODE 1: PLANILLA POR CORTES ACADÉMICOS */}
      {viewMode === 'cortes' && (
        <div className="space-y-5">
          {ACADEMIC_CORTE_LIST.map((corteMeta) => {
            const corteStats = stats?.byCorte[corteMeta.id];
            const configuredCorteWeight = getSubjectCorteWeight(
              activeSubject,
              corteMeta.id
            );
            const isCollapsed = !!collapsedCortes[corteMeta.id];
            const isEditingThisCorte = editingCorteId === corteMeta.id;

            const filteredItems = (corteStats?.items ?? []).filter(
              ({ task }) => {
                if (statusFilter === 'pending')
                  return task.status !== 'completed';
                if (statusFilter === 'completed')
                  return task.status === 'completed';
                return true;
              }
            );

            return (
              <div
                key={corteMeta.id}
                className="bg-white rounded-2xl border border-[#D8DADD] overflow-hidden shadow-2xs"
              >
                {/* Corte Accordion Header with Inline Percentage Editor */}
                <div className="px-5 py-3.5 bg-[#F7F7F5] border-b border-[#D8DADD] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCorteCollapse(corteMeta.id)}
                      className="w-8 h-8 rounded-lg bg-white border border-[#D8DADD] hover:border-[#2B2D31] text-[#2B2D31] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-sm sm:text-base text-[#2B2D31] tracking-tight">
                          {corteMeta.label}
                        </h3>
                        <button
                          type="button"
                          onClick={() => startEditingCorteWeight(corteMeta.id)}
                          title="Haz clic para editar el porcentaje de este corte"
                          className="px-2.5 py-0.5 rounded-md bg-[#2B2D31] hover:bg-[#FF6B4A] text-white font-mono-num text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span>{configuredCorteWeight.toFixed(2)} %</span>
                          <Edit3 className="w-3 h-3 opacity-80" />
                        </button>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#D8DADD] font-mono-num text-[11px] font-semibold text-[#5A6068]">
                          {corteStats?.completedTasks ?? 0} /{' '}
                          {corteStats?.totalTasks ?? 0} cumplidas
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5A6068]">
                        {corteMeta.shortLabel} académico (
                        {configuredCorteWeight.toFixed(2)} % de la nota
                        definitiva de {activeSubject.name})
                      </p>
                    </div>
                  </div>

                  {/* Right Side Actions: Edit Corte % + Add Activity to Corte */}
                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                    {isEditingThisCorte ? (
                      <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border-2 border-[#FF6B4A] shadow-2xs">
                        <Percent className="w-3.5 h-3.5 text-[#FF6B4A]" />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          autoFocus
                          value={corteWeightInput}
                          onChange={(e) => setCorteWeightInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              saveCorteWeight(corteMeta.id);
                            } else if (e.key === 'Escape') {
                              setEditingCorteId(null);
                            }
                          }}
                          className="w-16 text-xs font-mono-num font-bold text-[#2B2D31] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingCorteWeight}
                          onClick={() => saveCorteWeight(corteMeta.id)}
                          title="Guardar porcentaje del corte"
                          className="p-1 rounded-lg bg-[#2B2D31] hover:bg-[#FF6B4A] text-white transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCorteId(null)}
                          title="Cancelar"
                          className="p-1 rounded-lg bg-[#F7F7F5] hover:bg-[#D8DADD] text-[#5A6068] transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditingCorteWeight(corteMeta.id)}
                        className="px-3 py-2 rounded-xl bg-white hover:bg-[#F7F7F5] text-[#5A6068] hover:text-[#2B2D31] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Percent className="w-3.5 h-3.5 text-[#FF6B4A]" />
                        <span>Editar % Corte</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onOpenNewTask(activeSubject.id, undefined, corteMeta.id)
                      }
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#2B2D31] text-[#2B2D31] hover:text-white border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#FF6B4A]" />
                      <span>Agregar a {corteMeta.shortLabel}</span>
                    </button>
                  </div>
                </div>

                {/* Corte Table Content */}
                {!isCollapsed && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#D8DADD] bg-white text-[11px] font-semibold uppercase tracking-wider text-[#5A6068]">
                          <th className="py-3 px-5 min-w-[260px]">
                            Ítem de calificación / Actividad
                          </th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">
                            Peso ponderado
                          </th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">
                            Calificación
                          </th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">
                            Rango
                          </th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">
                            Porcentaje
                          </th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">
                            Aporta al total del curso
                          </th>
                          <th className="py-3 px-5 text-right whitespace-nowrap">
                            Acciones
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#D8DADD]/70 text-sm">
                        {filteredItems.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-7 px-5 text-center text-xs text-[#5A6068]"
                            >
                              <span>
                                No hay actividades registradas en{' '}
                                <strong>{corteMeta.label}</strong>.
                              </span>{' '}
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenNewTask(
                                    activeSubject.id,
                                    undefined,
                                    corteMeta.id
                                  )
                                }
                                className="text-[#FF6B4A] font-semibold hover:underline cursor-pointer ml-1"
                              >
                                + Registrar actividad en este corte
                              </button>
                            </td>
                          </tr>
                        ) : (
                          filteredItems.map((item) => {
                            const { task } = item;
                            const cat =
                              TASK_CATEGORIES[task.task_type] ??
                              TASK_CATEGORIES.otro;
                            const prio = TASK_PRIORITY_META[task.priority];
                            const isCompleted = task.status === 'completed';

                            return (
                              <tr
                                key={task.id}
                                className="hover:bg-[#F7F7F5]/65 transition-colors"
                              >
                                {/* Col 1: Activity Title & Type */}
                                <td className="py-3.5 px-5">
                                  <div className="flex items-start gap-3">
                                    <button
                                      type="button"
                                      onClick={() => toggleTaskCompletion(task)}
                                      title={
                                        isCompleted
                                          ? 'Marcar como pendiente'
                                          : 'Marcar como cumplida'
                                      }
                                      className={`mt-1 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                        isCompleted
                                          ? 'bg-emerald-600 text-white'
                                          : 'border-2 border-[#5A6068] hover:border-[#FF6B4A]'
                                      }`}
                                    >
                                      {isCompleted && (
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                      )}
                                    </button>

                                    <div className="w-8 h-8 rounded-lg bg-[#F7F7F5] border border-[#D8DADD] text-[#5A6068] flex items-center justify-center shrink-0 mt-0.5">
                                      <CategoryIcon
                                        category={task.task_type}
                                        className="w-4 h-4"
                                      />
                                    </div>

                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A6068]">
                                          {cat.kindLabel} · {cat.shortLabel}
                                        </span>
                                        <span
                                          className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${
                                            isCompleted
                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                              : 'bg-[#FF6B4A]/10 text-[#FF6B4A] border-[#FF6B4A]/25'
                                          }`}
                                        >
                                          {isCompleted
                                            ? 'Cumplida'
                                            : 'Pendiente'}
                                        </span>
                                        <span
                                          className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${prio.badgeStyle}`}
                                        >
                                          {prio.label}
                                        </span>
                                      </div>

                                      <p className="font-semibold text-sm text-[#2B2D31] mt-0.5">
                                        {task.title}
                                      </p>

                                      {task.due_date && (
                                        <span className="text-[11px] text-[#5A6068] inline-flex items-center gap-1 font-mono-num mt-0.5">
                                          <Calendar className="w-3 h-3" />
                                          {new Date(
                                            task.due_date
                                          ).toLocaleDateString('es-CO', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                          })}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </td>

                                {/* Col 2: Weight in Corte */}
                                <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[#2B2D31] whitespace-nowrap">
                                  {item.effectiveWeightInCorte.toFixed(2)} %
                                </td>

                                {/* Col 3: Grade */}
                                <td className="py-3.5 px-4 text-right font-mono-num whitespace-nowrap">
                                  {item.normalizedGrade !== null ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenGradeModal(task)}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2B2D31] hover:bg-[#FF6B4A] text-white text-xs font-bold transition-colors cursor-pointer"
                                    >
                                      <span>
                                        {item.normalizedGrade.toFixed(2)}
                                      </span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onOpenGradeModal(task)}
                                      className="text-xs font-semibold text-[#FF6B4A] hover:underline cursor-pointer"
                                    >
                                      - · Calificar
                                    </button>
                                  )}
                                </td>

                                {/* Col 4: Range */}
                                <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[#5A6068] whitespace-nowrap">
                                  0.00–{scale.toFixed(2)}
                                </td>

                                {/* Col 5: Percentage */}
                                <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[#5A6068] whitespace-nowrap">
                                  {item.achievedPercent !== null
                                    ? `${item.achievedPercent.toFixed(2)} %`
                                    : '-'}
                                </td>

                                {/* Col 6: Contribution to Course */}
                                <td className="py-3.5 px-4 text-right font-mono-num text-xs font-semibold text-[#2B2D31] whitespace-nowrap">
                                  {item.courseContributionPercent.toFixed(2)} %
                                </td>

                                {/* Col 7: Actions */}
                                <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onOpenGradeModal(task)}
                                      title="Registrar o editar nota"
                                      className="p-1.5 rounded-lg bg-[#F7F7F5] hover:bg-[#FF6B4A] text-[#2B2D31] hover:text-white border border-[#D8DADD] hover:border-[#FF6B4A] transition-colors cursor-pointer"
                                    >
                                      <Award className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onOpenEditTask(task)}
                                      title="Editar actividad"
                                      className="p-1.5 rounded-lg bg-[#F7F7F5] hover:bg-[#D8DADD]/60 text-[#5A6068] hover:text-[#2B2D31] border border-[#D8DADD] transition-colors cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTask(task)}
                                      title="Eliminar actividad"
                                      className="p-1.5 rounded-lg bg-[#F7F7F5] hover:bg-[#FF6B4A]/15 text-[#5A6068] hover:text-[#FF6B4A] border border-[#D8DADD] transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}

                        {/* Corte Total Footer Row */}
                        <tr className="bg-[#F7F7F5] border-t-2 border-[#D8DADD] font-bold text-[#2B2D31]">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <span className="w-7 h-7 rounded-lg bg-[#2B2D31] text-white font-serif italic text-sm flex items-center justify-center">
                                x̄
                              </span>
                              <div>
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6068] block">
                                  CÁLCULO TOTAL
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-[#2B2D31]">
                                  {corteMeta.totalLabel}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num text-xs">
                            {configuredCorteWeight.toFixed(2)} %
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num text-sm">
                            <span
                              className={
                                (corteStats?.corteTotalGrade ?? 0) >= passing
                                  ? 'text-emerald-700'
                                  : 'text-[#2B2D31]'
                              }
                            >
                              {corteStats
                                ? corteStats.corteTotalGrade.toFixed(2)
                                : '0.00'}
                            </span>
                            {corteStats?.corteEvaluatedAverage !== null &&
                              corteStats?.corteEvaluatedAverage !==
                                undefined && (
                                <span className="block text-[10px] font-normal text-[#5A6068]">
                                  Prom. eval:{' '}
                                  {corteStats.corteEvaluatedAverage.toFixed(2)}
                                </span>
                              )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[#5A6068]">
                            0.00–{scale.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num text-xs">
                            {corteStats
                              ? `${corteStats.corteAchievedPercent.toFixed(2)} %`
                              : '0.00 %'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[#5A6068]">
                            {corteStats
                              ? `${corteStats.coursePointsContributed.toFixed(2)} pts`
                              : '-'}
                          </td>
                          <td className="py-3.5 px-5" />
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}

          {/* Grand Total Summary Bar: Total NOTA ÚNICA / Total del curso */}
          <div className="bg-[#2B2D31] text-white rounded-2xl border border-[#2B2D31] p-5 sm:px-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#FF6B4A] text-white font-serif italic text-lg font-bold flex items-center justify-center shrink-0">
                  x̄
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D8DADD] block">
                    CÁLCULO TOTAL ·{' '}
                    {stats
                      ? stats.totalConfiguredCortesWeight.toFixed(2)
                      : '100.00'}{' '}
                    %
                  </span>
                  <h4 className="font-display font-bold text-base sm:text-lg text-white">
                    Total NOTA ÚNICA / Total del curso ({activeSubject.name})
                  </h4>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 sm:gap-8 border-t md:border-t-0 border-white/10 pt-3 md:pt-0">
                <div>
                  <span className="text-[11px] text-[#D8DADD] block">
                    Nota Acumulada
                  </span>
                  <span className="font-mono-num text-xl font-bold text-white">
                    {stats ? stats.totalCourseGrade.toFixed(2) : '0.00'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] text-[#D8DADD] block">
                    Promedio Aproximado
                  </span>
                  <span className="font-mono-num text-xl font-bold text-[#FF6B4A]">
                    {stats?.approximateAverage !== null &&
                    stats?.approximateAverage !== undefined
                      ? stats.approximateAverage.toFixed(2)
                      : 'S/N'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] text-[#D8DADD] block">
                    Porcentaje Curso
                  </span>
                  <span className="font-mono-num text-xl font-bold text-emerald-400">
                    {stats ? stats.totalCoursePercent.toFixed(2) : '0.00'} %
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: AGRUPADO POR TIPO DE EVALUACIÓN */}
      {viewMode === 'categories' && (
        <div className="space-y-5">
          {TASK_CATEGORY_LIST.map((cat) => {
            const bucket = stats?.byCategory[cat.id];
            const allTasksInCat = bucket?.tasks ?? [];
            const filteredTasks = allTasksInCat.filter((t) => {
              if (statusFilter === 'pending') return t.status !== 'completed';
              if (statusFilter === 'completed') return t.status === 'completed';
              return true;
            });

            if (
              filteredTasks.length === 0 &&
              !['parcial', 'trabajo_final', 'quiz'].includes(cat.id)
            ) {
              return null;
            }

            return (
              <div
                key={cat.id}
                className="bg-white rounded-2xl border border-[#D8DADD] overflow-hidden shadow-2xs"
              >
                <div className="px-6 py-4 bg-[#F7F7F5] border-b border-[#D8DADD] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#2B2D31] text-white flex items-center justify-center">
                      <CategoryIcon category={cat.id} className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-base text-[#2B2D31]">
                          {cat.label}
                        </h3>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#D8DADD] font-mono-num text-xs font-semibold text-[#5A6068]">
                          {bucket?.completed ?? 0} / {bucket?.total ?? 0}{' '}
                          cumplidas
                        </span>
                      </div>
                      <p className="text-xs text-[#5A6068]">
                        {cat.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {bucket?.average !== null &&
                      bucket?.average !== undefined && (
                        <div className="px-3 py-1.5 rounded-xl bg-white border border-[#D8DADD] flex items-center gap-2">
                          <TrendingUp className="w-3.5 h-3.5 text-[#FF6B4A]" />
                          <span className="text-xs text-[#5A6068]">
                            Promedio {cat.shortLabel}:
                          </span>
                          <span className="font-mono-num text-sm font-bold text-[#2B2D31]">
                            {bucket.average.toFixed(2)}
                          </span>
                        </div>
                      )}

                    <button
                      type="button"
                      onClick={() => onOpenNewTask(activeSubject.id, cat.id)}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#2B2D31] text-[#2B2D31] hover:text-white border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar {cat.shortLabel}</span>
                    </button>
                  </div>
                </div>

                {filteredTasks.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#5A6068]">
                    Sin actividades registradas en {cat.label}.
                  </div>
                ) : (
                  <div className="divide-y divide-[#D8DADD]/70">
                    {filteredTasks.map((task) => {
                      const isCompleted = task.status === 'completed';
                      const corteMeta =
                        ACADEMIC_CORTES[task.corte || 'corte_1'];
                      const corteW = getSubjectCorteWeight(
                        activeSubject,
                        task.corte || 'corte_1'
                      );

                      return (
                        <div
                          key={task.id}
                          className="p-4 sm:px-6 hover:bg-[#F7F7F5]/60 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => toggleTaskCompletion(task)}
                              className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                isCompleted
                                  ? 'bg-emerald-600 text-white'
                                  : 'border-2 border-[#5A6068] hover:border-[#FF6B4A]'
                              }`}
                            >
                              {isCompleted && (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#2B2D31] text-white">
                                  {corteMeta.shortLabel} ({corteW}%)
                                </span>
                                {task.weight_percent !== null && (
                                  <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded-md bg-[#F7F7F5] text-[#2B2D31] border border-[#D8DADD]">
                                    Peso en corte: {task.weight_percent}%
                                  </span>
                                )}
                              </div>
                              <h4 className="text-sm font-bold text-[#2B2D31]">
                                {task.title}
                              </h4>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onOpenGradeModal(task)}
                              className="px-3.5 py-2 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>
                                {task.grade !== null
                                  ? `Nota: ${Number(task.grade).toFixed(2)}`
                                  : 'Agregar Nota'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenEditTask(task)}
                              className="p-2 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] text-[#5A6068] hover:text-[#2B2D31] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task)}
                              className="p-2 rounded-xl bg-[#F7F7F5] border border-[#D8DADD] text-[#5A6068] hover:text-[#FF6B4A] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
