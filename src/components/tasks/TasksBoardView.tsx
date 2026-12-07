import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Filter,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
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
import { useAcademic } from '@/context/AcademicContext';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { CustomSelect, SelectOption } from '@/components/shared/CustomSelect';
import { formatPercentValue } from '@/core/utils/security';

interface TasksBoardViewProps {
  onOpenNewTask: (
    subjectId?: string,
    category?: TaskCategoryType,
    corte?: AcademicCorteId
  ) => void;
  onOpenEditTask: (task: UniTask) => void;
  onOpenGradeModal: (task: UniTask) => void;
}

type FilterStatusMode =
  | 'all'
  | 'pending'
  | 'completed'
  | 'ungraded_completed'
  | 'graded';

export const TasksBoardView: React.FC<TasksBoardViewProps> = ({
  onOpenNewTask,
  onOpenEditTask,
  onOpenGradeModal,
}) => {
  const { subjects, tasks, toggleTaskCompletion, deleteTask } = useAcademic();

  const [statusMode, setStatusMode] = useState<FilterStatusMode>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [corteFilter, setCorteFilter] = useState<AcademicCorteId | 'all'>(
    'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<
    TaskCategoryType | 'all'
  >('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  const subjectMap = useMemo(
    () => new Map<string, UniSubject>(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const activeFilteredSubject =
    subjectFilter !== 'all' ? subjectMap.get(subjectFilter) : undefined;

  const statusTabs: { id: FilterStatusMode; label: string; count: number }[] =
    useMemo(
      () => [
        { id: 'all', label: 'Todas las Actividades', count: tasks.length },
        {
          id: 'pending',
          label: 'Pendientes',
          count: tasks.filter((t) => t.status !== 'completed').length,
        },
        {
          id: 'completed',
          label: 'Cumplidas',
          count: tasks.filter((t) => t.status === 'completed').length,
        },
        {
          id: 'ungraded_completed',
          label: 'Cumplidas sin Nota',
          count: tasks.filter(
            (t) => t.status === 'completed' && t.grade === null
          ).length,
        },
        {
          id: 'graded',
          label: 'Con Calificación',
          count: tasks.filter((t) => t.grade !== null).length,
        },
      ],
      [tasks]
    );

  const statusSelectOptions: SelectOption[] = useMemo(
    () =>
      statusTabs.map((t) => ({
        value: t.id,
        label: t.label,
        badge: String(t.count),
      })),
    [statusTabs]
  );

  const subjectOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'Todas las Materias' },
      ...subjects.map((s) => ({
        value: s.id,
        label: s.name,
        badge: s.code || undefined,
        dotColor: s.color_tag || '#FF6B4A',
      })),
    ],
    [subjects]
  );

  const corteOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'Todos los Cortes' },
      ...ACADEMIC_CORTE_LIST.map((c) => ({
        value: c.id,
        label: c.label,
        badge: activeFilteredSubject
          ? `${getSubjectCorteWeight(activeFilteredSubject, c.id)}%`
          : undefined,
      })),
    ],
    [activeFilteredSubject]
  );

  const categoryOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'Todos los Tipos' },
      ...TASK_CATEGORY_LIST.map((cat) => ({
        value: cat.id,
        label: cat.label,
        badge: cat.kindLabel,
      })),
    ],
    []
  );

  const activeFiltersCount =
    (subjectFilter !== 'all' ? 1 : 0) +
    (corteFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusMode === 'pending' && t.status === 'completed') return false;
      if (statusMode === 'completed' && t.status !== 'completed') return false;
      if (
        statusMode === 'ungraded_completed' &&
        !(t.status === 'completed' && t.grade === null)
      ) {
        return false;
      }
      if (statusMode === 'graded' && t.grade === null) return false;

      if (subjectFilter !== 'all' && t.subject_id !== subjectFilter) {
        return false;
      }

      if (corteFilter !== 'all' && (t.corte || 'corte_1') !== corteFilter) {
        return false;
      }

      if (categoryFilter !== 'all' && t.task_type !== categoryFilter) {
        return false;
      }

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchDesc = (t.description || '').toLowerCase().includes(q);
        const subName =
          subjectMap.get(t.subject_id)?.name.toLowerCase() || '';
        if (!matchTitle && !matchDesc && !subName.includes(q)) return false;
      }

      return true;
    });
  }, [
    tasks,
    statusMode,
    subjectFilter,
    corteFilter,
    categoryFilter,
    searchQuery,
    subjectMap,
  ]);

  const handleDelete = async (task: UniTask) => {
    if (!window.confirm(`¿Eliminar la actividad "${task.title}"?`)) return;
    await deleteTask(task.id);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-[#D8DADD] p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          {/* MOBILE Status Dropdown (< sm) */}
          <div className="sm:hidden">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6068] block mb-1">
              Estado de Actividades
            </span>
            <CustomSelect
              size="sm"
              value={statusMode}
              onChange={(val) => setStatusMode(val as FilterStatusMode)}
              options={statusSelectOptions}
            />
          </div>

          {/* DESKTOP Status Pills (sm and above) */}
          <div className="hidden sm:flex flex-wrap items-center gap-1.5">
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusMode(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  statusMode === tab.id
                    ? 'bg-[#2B2D31] text-white shadow-2xs'
                    : 'bg-[#F7F7F5] text-[#5A6068] hover:text-[#2B2D31]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {/* Search Box & Mobile Filter Accordion Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 lg:w-72">
              <Search className="w-4 h-4 text-[#5A6068] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar parcial, proyecto, materia..."
                className="w-full pl-10 pr-4 py-2 text-xs bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className={`md:hidden px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                mobileFiltersOpen || activeFiltersCount > 0
                  ? 'bg-[#2B2D31] text-white border-[#2B2D31]'
                  : 'bg-[#F7F7F5] text-[#2B2D31] border-[#D8DADD]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B4A]" />
              <span>Filtros</span>
              {activeFiltersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#FF6B4A] text-white font-mono-num text-[10px]">
                  {activeFiltersCount}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  mobileFiltersOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Second Row: CustomSelect Dropdowns for Subject, Corte, and Category (Collapsible on mobile, always open on md+) */}
        <div
          className={`${
            mobileFiltersOpen ? 'flex' : 'hidden md:flex'
          } pt-3 border-t border-[#D8DADD]/70 flex-col xl:flex-row xl:items-center xl:justify-between gap-3`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-3xl">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] block mb-1">
                Filtrar por Materia
              </span>
              <CustomSelect
                size="sm"
                value={subjectFilter}
                onChange={setSubjectFilter}
                options={subjectOptions}
              />
            </div>

            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] block mb-1">
                Filtrar por Corte
              </span>
              <CustomSelect
                size="sm"
                value={corteFilter}
                onChange={(val) =>
                  setCorteFilter(val as AcademicCorteId | 'all')
                }
                options={corteOptions}
              />
            </div>

            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6068] block mb-1">
                Tipo de Actividad
              </span>
              <CustomSelect
                size="sm"
                value={categoryFilter}
                onChange={(val) =>
                  setCategoryFilter(val as TaskCategoryType | 'all')
                }
                options={categoryOptions}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenNewTask(
                subjectFilter !== 'all' ? subjectFilter : undefined,
                categoryFilter !== 'all' ? categoryFilter : undefined,
                corteFilter !== 'all' ? corteFilter : undefined
              )
            }
            disabled={subjects.length === 0}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 self-end"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar Actividad</span>
          </button>
        </div>
      </div>

      {/* Tasks List */}
      <div className="bg-white rounded-2xl border border-[#D8DADD] overflow-hidden shadow-2xs">
        {filteredTasks.length === 0 ? (
          <div className="p-10 sm:p-12 text-center">
            <Filter className="w-8 h-8 text-[#5A6068] mx-auto mb-2 opacity-60" />
            <p className="text-sm font-semibold text-[#2B2D31]">
              No se encontraron actividades con los filtros seleccionados
            </p>
            <p className="text-xs text-[#5A6068] mt-1">
              Cambia los filtros de estado, materia o corte académico, o registra una nueva entrega.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#D8DADD]/80">
            {filteredTasks.map((task) => {
              const subject = subjectMap.get(task.subject_id);
              const corteId = task.corte || 'corte_1';
              const corteMeta =
                ACADEMIC_CORTES[corteId] ?? ACADEMIC_CORTES.corte_1;
              const corteWeight = getSubjectCorteWeight(subject, corteId);
              const cat =
                TASK_CATEGORIES[task.task_type] ?? TASK_CATEGORIES.otro;
              const prio = TASK_PRIORITY_META[task.priority];
              const isCompleted = task.status === 'completed';

              return (
                <div
                  key={task.id}
                  className="p-4 sm:p-5 hover:bg-[#F7F7F5]/60 transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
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
                      {isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5">
                        {subject && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#2B2D31] text-white text-[11px] font-semibold">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{
                                backgroundColor:
                                  subject.color_tag || '#FF6B4A',
                              }}
                            />
                            {subject.name}
                          </span>
                        )}

                        <span className="px-2 py-0.5 rounded-md bg-[#F7F7F5] border border-[#D8DADD] text-[#2B2D31] font-mono-num text-[11px] font-bold">
                          {corteMeta.shortLabel} ({corteWeight}%)
                        </span>

                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${cat.badgeBg} ${cat.badgeText} ${cat.badgeBorder}`}
                        >
                          <CategoryIcon
                            category={task.task_type}
                            className="w-3 h-3"
                          />
                          {cat.shortLabel}
                        </span>

                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-[#FF6B4A]/10 text-[#FF6B4A] border-[#FF6B4A]/25'
                          }`}
                        >
                          {isCompleted ? 'Cumplida' : 'Pendiente'}
                        </span>

                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${prio.badgeStyle}`}
                        >
                          {prio.label}
                        </span>

                        {task.weight_percent !== null && (
                          <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded-md bg-[#F7F7F5] text-[#2B2D31] border border-[#D8DADD]">
                            Peso corte:{' '}
                            {formatPercentValue(task.weight_percent)}%
                          </span>
                        )}
                      </div>

                      <h4 className="font-display font-bold text-sm sm:text-base text-[#2B2D31]">
                        {task.title}
                      </h4>

                      {task.description && (
                        <p className="text-xs text-[#5A6068] mt-0.5">
                          {task.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[#5A6068]">
                        {task.due_date && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <Calendar className="w-3.5 h-3.5 text-[#FF6B4A]" />
                            Entrega:{' '}
                            {new Date(task.due_date).toLocaleDateString(
                              'es-CO',
                              {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              }
                            )}
                          </span>
                        )}
                        {task.feedback_notes && (
                          <span className="text-[#2B2D31] bg-[#F7F7F5] px-2 py-0.5 rounded border border-[#D8DADD]">
                            Obs: “{task.feedback_notes}”
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end pt-2 md:pt-0 border-t md:border-t-0 border-[#D8DADD]/60">
                    {task.grade !== null ? (
                      <button
                        type="button"
                        onClick={() => onOpenGradeModal(task)}
                        className="flex-1 md:flex-initial justify-center px-3.5 py-2 rounded-xl bg-[#2B2D31] hover:bg-[#FF6B4A] text-white font-mono-num text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5 text-[#FF6B4A]" />
                        <span>
                          Nota: {Number(task.grade).toFixed(2)} /{' '}
                          {Number(task.max_grade).toFixed(1)}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenGradeModal(task)}
                        className="flex-1 md:flex-initial justify-center px-3.5 py-2 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Calificar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenEditTask(task)}
                      title="Editar actividad"
                      className="p-2 rounded-xl bg-[#F7F7F5] hover:bg-[#D8DADD]/60 text-[#5A6068] hover:text-[#2B2D31] border border-[#D8DADD] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      title="Eliminar actividad"
                      className="p-2 rounded-xl bg-[#F7F7F5] hover:bg-[#FF6B4A]/15 text-[#5A6068] hover:text-[#FF6B4A] border border-[#D8DADD] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
