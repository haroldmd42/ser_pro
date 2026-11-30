import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  TrendingUp,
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
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from '@/domain/constants/academic.constants';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import { CategoryIcon } from '@/components/shared/CategoryIcon';

interface AcademicOverviewProps {
  onNavigateToSubject: (subjectId: string) => void;
  onNavigateToTasks: () => void;
  onOpenNewSubject: () => void;
  onOpenNewTask: (
    subjectId?: string,
    category?: TaskCategoryType,
    corte?: AcademicCorteId
  ) => void;
  onOpenGradeModal: (task: UniTask) => void;
}

export const AcademicOverview: React.FC<AcademicOverviewProps> = ({
  onNavigateToSubject,
  onNavigateToTasks,
  onOpenNewSubject,
  onOpenNewTask,
  onOpenGradeModal,
}) => {
  const { profile } = useAuth();
  const {
    activeSemester,
    subjects,
    tasks,
    subjectAnalytics,
    globalStats,
    toggleTaskCompletion,
  } = useAcademic();

  const scale = profile?.grading_scale ?? 5.0;
  const passing = profile?.passing_grade ?? 3.0;
  const gpa = globalStats.creditWeightedAverage ?? globalStats.globalAverage;

  const subjectMap = new Map<string, UniSubject>(
    subjects.map((s) => [s.id, s])
  );

  const pendingTasks = tasks
    .filter((t) => t.status !== 'completed')
    .slice(0, 6);

  const completedTasks = tasks
    .filter((t) => t.status === 'completed')
    .slice(0, 6);

  if (subjects.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#D8DADD] p-8 lg:p-12 text-center max-w-3xl mx-auto my-6 shadow-2xs">
        <div className="w-14 h-14 rounded-2xl bg-[#2B2D31] text-[#FF6B4A] flex items-center justify-center mx-auto mb-5">
          <BookOpen className="w-7 h-7" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#2B2D31] mb-2">
          Comienza a estructurar {activeSemester?.name || 'tu semestre'}
        </h2>
        <p className="text-sm text-[#5A6068] max-w-xl mx-auto leading-relaxed mb-8">
          Registra las materias de <strong>{activeSemester?.name || 'este semestre'}</strong> para organizar tus actividades por Cortes Académicos con porcentajes personalizables, clasificar entregas pendientes o cumplidas y calcular tu promedio en tiempo real.
        </p>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenNewSubject}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              Registrar Primera Materia en {activeSemester?.name || 'Semestre'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  const completionPercentage =
    globalStats.totalTasks > 0
      ? Math.round(
          (globalStats.completedTasksCount / globalStats.totalTasks) * 100
        )
      : 0;

  return (
    <div className="space-y-8">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#2B2D31] text-white rounded-2xl p-5 border border-[#2B2D31] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#D8DADD]">
              Promedio General Aprox.
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#FF6B4A] text-white flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-3xl font-bold text-white">
                {gpa !== null ? gpa.toFixed(2) : 'S/N'}
              </span>
              <span className="text-xs text-[#D8DADD] font-mono-num">
                / {scale.toFixed(1)}
              </span>
            </div>
            <p className="text-xs text-[#D8DADD]/80 mt-1.5">
              {globalStats.evaluatedSubjectsCount} de {subjects.length} materias con notas registradas
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#D8DADD] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6068]">
              Tareas Pendientes
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#FF6B4A]/12 text-[#FF6B4A] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="font-mono-num text-3xl font-bold text-[#2B2D31]">
              {globalStats.pendingTasksCount}
            </span>
            <p className="text-xs text-[#5A6068] mt-1.5">
              Entregas o evaluaciones por cumplir
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#D8DADD] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6068]">
              Tareas Cumplidas
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono-num text-3xl font-bold text-[#2B2D31]">
                {globalStats.completedTasksCount}
              </span>
              <span className="font-mono-num text-xs font-semibold text-emerald-700">
                {completionPercentage}% completado
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#F7F7F5] rounded-full overflow-hidden mt-2 border border-[#D8DADD]/60">
              <div
                className="h-full bg-[#FF6B4A] rounded-full transition-all"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#D8DADD] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6068]">
              Notas Registradas
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#F7F7F5] text-[#2B2D31] border border-[#D8DADD] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="font-mono-num text-3xl font-bold text-[#2B2D31]">
              {globalStats.gradedTasksCount}
            </span>
            <p className="text-xs text-[#5A6068] mt-1.5">
              {globalStats.totalCredits} créditos inscritos en {subjects.length} materias
            </p>
          </div>
        </div>
      </div>

      {/* Subject Averages & Cortes Breakdown Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#2B2D31]">
              Materias, Cortes Académicos y Promedios
            </h2>
            <p className="text-xs text-[#5A6068]">
              Haz clic en cualquier materia para ver o editar el porcentaje de sus cortes y registrar calificaciones.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewSubject}
            className="text-xs font-semibold text-[#FF6B4A] hover:text-[#2B2D31] flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar Materia</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects.map((subject) => {
            const stats = subjectAnalytics[subject.id];
            const avg = stats?.approximateAverage ?? null;
            const isPassing = avg !== null && avg >= passing;

            return (
              <div
                key={subject.id}
                className="bg-white rounded-2xl border border-[#D8DADD] hover:border-[#5A6068] transition-all flex flex-col justify-between overflow-hidden shadow-2xs"
              >
                <div>
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: subject.color_tag || '#FF6B4A' }}
                  />

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {subject.code && (
                            <span className="px-2 py-0.5 rounded-md bg-[#F7F7F5] border border-[#D8DADD] font-mono-num text-[11px] font-semibold text-[#5A6068]">
                              {subject.code}
                            </span>
                          )}
                          <span className="text-[11px] text-[#5A6068] font-medium">
                            {subject.credits} créditos
                          </span>
                        </div>
                        <h3
                          onClick={() => onNavigateToSubject(subject.id)}
                          className="font-display font-bold text-base text-[#2B2D31] hover:text-[#FF6B4A] transition-colors truncate cursor-pointer"
                        >
                          {subject.name}
                        </h3>
                        {subject.professor && (
                          <p className="text-xs text-[#5A6068] truncate">
                            {subject.professor}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6068] block mb-0.5">
                          Prom. Evaluado
                        </span>
                        <div
                          className={`px-3 py-1.5 rounded-xl font-mono-num text-lg font-bold border ${
                            avg === null
                              ? 'bg-[#F7F7F5] text-[#5A6068] border-[#D8DADD]'
                              : isPassing
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-[#FF6B4A]/12 text-[#FF6B4A] border-[#FF6B4A]/30'
                          }`}
                        >
                          {avg !== null ? avg.toFixed(2) : 'S/N'}
                        </div>
                      </div>
                    </div>

                    {/* 3 Cortes Summary Strip using Subject's custom corte weights */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {ACADEMIC_CORTE_LIST.map((c) => {
                        const cStats = stats?.byCorte[c.id];
                        const corteW = getSubjectCorteWeight(subject, c.id);
                        return (
                          <div
                            key={c.id}
                            onClick={() => onNavigateToSubject(subject.id)}
                            className="p-2.5 rounded-xl bg-[#F7F7F5] hover:bg-[#2B2D31]/6 border border-[#D8DADD] cursor-pointer transition-colors"
                          >
                            <div className="flex items-center justify-between text-[10px] font-semibold text-[#5A6068]">
                              <span>{c.shortLabel}</span>
                              <span className="font-mono-num">{corteW}%</span>
                            </div>
                            <div className="font-mono-num text-sm font-bold text-[#2B2D31] mt-1">
                              {cStats
                                ? cStats.corteTotalGrade.toFixed(2)
                                : '0.00'}
                            </div>
                            <span className="text-[10px] text-[#5A6068] block">
                              {cStats?.completedTasks ?? 0}/
                              {cStats?.totalTasks ?? 0} tareas
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Total Nota Acumulada bar */}
                    <div className="px-3.5 py-2.5 rounded-xl bg-[#2B2D31] text-white flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#D8DADD]">
                        Total Nota Acumulada:
                      </span>
                      <div className="flex items-center gap-2 font-mono-num">
                        <span className="font-bold text-white text-sm">
                          {stats ? stats.totalCourseGrade.toFixed(2) : '0.00'}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#FF6B4A] text-white font-bold">
                          {stats
                            ? stats.totalCoursePercent.toFixed(1)
                            : '0.0'}
                          %
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-3 bg-[#F7F7F5] border-t border-[#D8DADD] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onOpenNewTask(subject.id)}
                    className="text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar por Corte</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateToSubject(subject.id)}
                    className="text-xs font-semibold text-[#2B2D31] hover:text-[#FF6B4A] flex items-center gap-1 cursor-pointer"
                  >
                    <span>Abrir Planilla de Cortes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Two Columns: Pending Tasks vs Completed/Graded Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#D8DADD] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-[#D8DADD] flex items-center justify-between bg-[#F7F7F5]/60">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#FF6B4A]" />
                <h3 className="font-display font-bold text-sm text-[#2B2D31]">
                  Actividades Pendientes por Cumplir
                </h3>
              </div>
              <button
                type="button"
                onClick={onNavigateToTasks}
                className="text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] cursor-pointer"
              >
                Ver todas ({globalStats.pendingTasksCount})
              </button>
            </div>

            <div className="divide-y divide-[#D8DADD]/70">
              {pendingTasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5A6068]">
                  No tienes actividades pendientes en este momento.
                </div>
              ) : (
                pendingTasks.map((task) => {
                  const sub = subjectMap.get(task.subject_id);
                  const corteId = task.corte || 'corte_1';
                  const corteMeta =
                    ACADEMIC_CORTES[corteId] ?? ACADEMIC_CORTES.corte_1;
                  const corteW = getSubjectCorteWeight(sub, corteId);
                  const cat =
                    TASK_CATEGORIES[task.task_type] ?? TASK_CATEGORIES.otro;
                  const prio = TASK_PRIORITY_META[task.priority];

                  return (
                    <div
                      key={task.id}
                      className="p-4 hover:bg-[#F7F7F5]/50 transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleTaskCompletion(task)}
                          title="Marcar tarea como cumplida"
                          className="mt-0.5 w-5 h-5 rounded-md border-2 border-[#5A6068] hover:border-[#FF6B4A] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            {sub && (
                              <span className="text-[11px] font-semibold text-[#2B2D31] bg-[#F7F7F5] px-2 py-0.5 rounded border border-[#D8DADD]">
                                {sub.name}
                              </span>
                            )}
                            <span className="text-[10px] font-bold font-mono-num px-1.5 py-0.5 rounded bg-[#2B2D31] text-white">
                              {corteMeta.shortLabel} ({corteW}%)
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${cat.badgeBg} ${cat.badgeText} ${cat.badgeBorder}`}
                            >
                              <CategoryIcon
                                category={task.task_type}
                                className="w-3 h-3"
                              />
                              {cat.shortLabel}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${prio.badgeStyle}`}
                            >
                              {prio.label}
                            </span>
                          </div>

                          <h4 className="text-sm font-semibold text-[#2B2D31] truncate">
                            {task.title}
                          </h4>

                          <div className="flex items-center gap-3 mt-1 text-xs text-[#5A6068]">
                            {task.due_date && (
                              <span className="inline-flex items-center gap-1 font-mono-num">
                                <Calendar className="w-3 h-3 text-[#FF6B4A]" />
                                {new Date(task.due_date).toLocaleDateString(
                                  'es-CO',
                                  {
                                    day: '2-digit',
                                    month: 'short',
                                  }
                                )}
                              </span>
                            )}
                            {task.weight_percent !== null && (
                              <span className="font-mono-num">
                                Peso en corte: {task.weight_percent}%
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenGradeModal(task)}
                        className="px-3 py-1.5 rounded-xl bg-[#F7F7F5] hover:bg-[#FF6B4A] text-[#2B2D31] hover:text-white border border-[#D8DADD] hover:border-[#FF6B4A] text-xs font-semibold shrink-0 transition-all cursor-pointer"
                      >
                        Calificar
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#D8DADD] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-[#D8DADD] flex items-center justify-between bg-[#F7F7F5]/60">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="font-display font-bold text-sm text-[#2B2D31]">
                  Actividades Cumplidas y Notas Recibidas
                </h3>
              </div>
              <button
                type="button"
                onClick={onNavigateToTasks}
                className="text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] cursor-pointer"
              >
                Ver historial ({globalStats.completedTasksCount})
              </button>
            </div>

            <div className="divide-y divide-[#D8DADD]/70">
              {completedTasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5A6068]">
                  Aún no hay actividades marcadas como cumplidas.
                </div>
              ) : (
                completedTasks.map((task) => {
                  const sub = subjectMap.get(task.subject_id);
                  const corteId = task.corte || 'corte_1';
                  const corteMeta =
                    ACADEMIC_CORTES[corteId] ?? ACADEMIC_CORTES.corte_1;
                  const corteW = getSubjectCorteWeight(sub, corteId);
                  const cat =
                    TASK_CATEGORIES[task.task_type] ?? TASK_CATEGORIES.otro;
                  const statusMeta = TASK_STATUS_META[task.status];

                  return (
                    <div
                      key={task.id}
                      className="p-4 hover:bg-[#F7F7F5]/50 transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleTaskCompletion(task)}
                          title="Reabrir como pendiente"
                          className="mt-0.5 w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            {sub && (
                              <span className="text-[11px] font-semibold text-[#2B2D31] bg-[#F7F7F5] px-2 py-0.5 rounded border border-[#D8DADD]">
                                {sub.name}
                              </span>
                            )}
                            <span className="text-[10px] font-bold font-mono-num px-1.5 py-0.5 rounded bg-[#2B2D31] text-white">
                              {corteMeta.shortLabel} ({corteW}%)
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${cat.badgeBg} ${cat.badgeText} ${cat.badgeBorder}`}
                            >
                              <CategoryIcon
                                category={task.task_type}
                                className="w-3 h-3"
                              />
                              {cat.shortLabel}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${statusMeta.chipStyle}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>

                          <h4 className="text-sm font-semibold text-[#2B2D31] truncate">
                            {task.title}
                          </h4>

                          {task.feedback_notes && (
                            <p className="text-xs text-[#5A6068] truncate mt-0.5">
                              “{task.feedback_notes}”
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {task.grade !== null ? (
                          <button
                            type="button"
                            onClick={() => onOpenGradeModal(task)}
                            title="Editar calificación"
                            className="px-3 py-1.5 rounded-xl bg-[#2B2D31] hover:bg-[#FF6B4A] text-white font-mono-num text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5 text-[#FF6B4A]" />
                            <span>
                              {Number(task.grade).toFixed(2)} /{' '}
                              {Number(task.max_grade).toFixed(1)}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenGradeModal(task)}
                            className="px-3 py-1.5 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Agregar Nota</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
