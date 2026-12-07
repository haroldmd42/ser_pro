import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import {
  ACADEMIC_CORTES,
  getSubjectCorteWeight,
  TASK_CATEGORIES,
} from '@/domain/constants/academic.constants';
import { calculateSubjectAnalytics } from '@/domain/utils/grade-calculator';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { CustomSelect, SelectOption } from '@/components/shared/CustomSelect';
import {
  formatPercentValue,
  normalizeDecimalInput,
} from '@/core/utils/security';

export const GradeSimulatorView: React.FC = () => {
  const { profile } = useAuth();
  const { subjects, tasks, subjectAnalytics } = useAcademic();

  const scale = profile?.grading_scale ?? 5.0;
  const passing = profile?.passing_grade ?? 3.0;

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id || ''
  );

  const [simulatedGrades, setSimulatedGrades] = useState<
    Record<string, string>
  >({});

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  const subjectOptions: SelectOption[] = useMemo(
    () =>
      subjects.map((sub) => ({
        value: sub.id,
        label: sub.name,
        badge: sub.code || undefined,
        dotColor: sub.color_tag || '#FF6B4A',
      })),
    [subjects]
  );

  const subjectTasks = useMemo(
    () =>
      activeSubject
        ? tasks.filter((t) => t.subject_id === activeSubject.id)
        : [],
    [tasks, activeSubject]
  );

  const realAnalytics = activeSubject
    ? subjectAnalytics[activeSubject.id]
    : null;

  const projectedAnalytics = useMemo(() => {
    if (!activeSubject) return null;

    const mergedTasks = subjectTasks.map((t) => {
      const simValue = simulatedGrades[t.id];
      if (simValue !== undefined && simValue.trim() !== '') {
        const num = parseFloat(simValue.replace(/,/g, '.'));
        if (!Number.isNaN(num)) {
          return {
            ...t,
            grade: Math.max(0, Math.min(t.max_grade || scale, num)),
          };
        }
      }
      return t;
    });

    return calculateSubjectAnalytics(
      activeSubject,
      mergedTasks,
      scale,
      passing
    );
  }, [activeSubject, subjectTasks, simulatedGrades, scale, passing]);

  if (!activeSubject) {
    return (
      <div className="bg-white rounded-2xl border border-[#D8DADD] p-10 text-center max-w-xl mx-auto">
        <Calculator className="w-10 h-10 text-[#FF6B4A] mx-auto mb-3" />
        <h3 className="font-display font-bold text-lg text-[#2B2D31]">
          Simulador de Promedios no disponible
        </h3>
        <p className="text-xs text-[#5A6068] mt-1">
          Primero registra al menos una materia y sus actividades para simular tus calificaciones por corte.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Subject Selector */}
      <div className="bg-white rounded-2xl border border-[#D8DADD] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#2B2D31] text-[#FF6B4A] flex items-center justify-center">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#2B2D31]">
              Simulador de Promedio y Nota Única por Cortes
            </h2>
            <p className="text-xs text-[#5A6068]">
              Escribe notas hipotéticas en tus actividades pendientes para proyectar el Total de cada Corte y tu Nota Definitiva.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="flex-1 sm:w-64 min-w-0">
            <CustomSelect
              size="sm"
              value={activeSubject.id}
              onChange={(val) => {
                setSelectedSubjectId(val);
                setSimulatedGrades({});
              }}
              options={subjectOptions}
            />
          </div>

          <button
            type="button"
            onClick={() => setSimulatedGrades({})}
            title="Reiniciar simulación"
            className="px-3.5 py-2 rounded-xl bg-[#F7F7F5] hover:bg-[#D8DADD]/50 text-[#2B2D31] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
        </div>
      </div>

      {/* Comparison Cards: Current vs Simulated */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#D8DADD] p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6068] block">
            Nota Única Actual
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-mono-num text-3xl font-bold text-[#2B2D31]">
              {realAnalytics
                ? realAnalytics.totalCourseGrade.toFixed(2)
                : '0.00'}
            </span>
            <span className="text-xs text-[#5A6068] font-mono-num">
              / {scale.toFixed(1)} (
              {realAnalytics?.totalCoursePercent.toFixed(1) ?? '0.0'}%)
            </span>
          </div>
          <p className="text-xs text-[#5A6068] mt-1.5">
            Promedio de lo evaluado:{' '}
            <strong>
              {realAnalytics?.approximateAverage !== null &&
              realAnalytics?.approximateAverage !== undefined
                ? realAnalytics.approximateAverage.toFixed(2)
                : 'S/N'}
            </strong>
          </p>
        </div>

        <div className="bg-[#2B2D31] text-white rounded-2xl border border-[#2B2D31] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#D8DADD]">
              Nota Única Proyectada (Simulación)
            </span>
            <TrendingUp className="w-4 h-4 text-[#FF6B4A]" />
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span
              className={`font-mono-num text-3xl font-bold ${
                !projectedAnalytics
                  ? 'text-[#D8DADD]'
                  : projectedAnalytics.totalCourseGrade >= passing
                  ? 'text-emerald-400'
                  : 'text-[#FF6B4A]'
              }`}
            >
              {projectedAnalytics
                ? projectedAnalytics.totalCourseGrade.toFixed(2)
                : '0.00'}
            </span>
            <span className="text-xs text-[#D8DADD] font-mono-num">
              / {scale.toFixed(1)} (
              {projectedAnalytics?.totalCoursePercent.toFixed(1) ?? '0.0'}%)
            </span>
          </div>
          <p className="text-xs text-[#D8DADD]/80 mt-1.5">
            Promedio evaluado simulado:{' '}
            <strong className="text-white">
              {projectedAnalytics?.approximateAverage !== null &&
              projectedAnalytics?.approximateAverage !== undefined
                ? projectedAnalytics.approximateAverage.toFixed(2)
                : 'S/N'}
            </strong>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#D8DADD] p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6068] block">
            Nota Necesaria Restante
          </span>
          <div className="mt-2">
            {realAnalytics?.requiredGradeToPass !== null &&
            realAnalytics?.requiredGradeToPass !== undefined ? (
              <>
                <span className="font-mono-num text-3xl font-bold text-[#FF6B4A]">
                  {realAnalytics.requiredGradeToPass.toFixed(2)}
                </span>
                <p className="text-xs text-[#5A6068] mt-1.5">
                  Promedio mínimo en el{' '}
                  <strong>
                    {Math.max(
                      0,
                      100 - realAnalytics.evaluatedWeightPercent
                    ).toFixed(1)}
                    %
                  </strong>{' '}
                  restante del curso para aprobar con {passing.toFixed(1)}
                </p>
              </>
            ) : (
              <>
                <span className="font-mono-num text-xl font-bold text-[#2B2D31] block">
                  Meta: {activeSubject.target_grade.toFixed(1)}
                </span>
                <p className="text-xs text-[#5A6068] mt-1.5">
                  Registra tus actividades por corte para proyectar el puntaje requerido.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Tasks Table */}
      <div className="bg-white rounded-2xl border border-[#D8DADD] overflow-hidden shadow-2xs">
        <div className="px-6 py-4 bg-[#F7F7F5] border-b border-[#D8DADD] flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-[#2B2D31]">
            Simulación por Cortes de {activeSubject.name}
          </h3>
          <span className="text-xs text-[#5A6068]">
            Las notas simuladas son de prueba y no modifican tus registros reales.
          </span>
        </div>

        {subjectTasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5A6068]">
            Esta materia aún no tiene actividades registradas.
          </div>
        ) : (
          <div className="divide-y divide-[#D8DADD]/80">
            {subjectTasks.map((task) => {
              const cat =
                TASK_CATEGORIES[task.task_type] ?? TASK_CATEGORIES.otro;
              const corteId = task.corte || 'corte_1';
              const corteMeta =
                ACADEMIC_CORTES[corteId] ?? ACADEMIC_CORTES.corte_1;
              const corteW = getSubjectCorteWeight(activeSubject, corteId);
              const hasRealGrade =
                task.grade !== null && task.grade !== undefined;
              const simVal = simulatedGrades[task.id] ?? '';

              return (
                <div
                  key={task.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F7F7F5] border border-[#D8DADD] text-[#2B2D31] flex items-center justify-center shrink-0 mt-0.5">
                      <CategoryIcon
                        category={task.task_type}
                        className="w-4 h-4"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-0.5">
                        <span className="px-2 py-0.2 rounded bg-[#2B2D31] text-white font-mono-num text-[10px] font-bold">
                          {corteMeta.shortLabel} ({corteW}%)
                        </span>
                        <span className="text-[11px] font-semibold text-[#FF6B4A]">
                          {cat.kindLabel} · {cat.shortLabel}
                        </span>
                        {task.weight_percent !== null && (
                          <span className="text-[11px] font-mono-num text-[#5A6068]">
                            • Peso en corte:{' '}
                            {formatPercentValue(task.weight_percent)}%
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-[#2B2D31] truncate">
                        {task.title}
                      </h4>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#D8DADD]/60">
                    {hasRealGrade && simVal === '' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono-num font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Nota Real: {Number(task.grade).toFixed(2)}
                      </span>
                    ) : null}

                    <div className="flex items-center gap-2 ml-auto sm:ml-0">
                      <label className="text-xs font-semibold text-[#5A6068]">
                        {hasRealGrade ? 'Simular cambio:' : 'Nota simulada:'}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={simVal}
                        onChange={(e) =>
                          setSimulatedGrades((prev) => ({
                            ...prev,
                            [task.id]: normalizeDecimalInput(e.target.value),
                          }))
                        }
                        placeholder={
                          hasRealGrade
                            ? Number(task.grade).toFixed(2)
                            : `0.00 - ${scale.toFixed(1)}`
                        }
                        className="w-28 px-3 py-1.5 text-sm font-mono-num font-bold bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white"
                      />
                    </div>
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
