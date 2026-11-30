import React from 'react';
import {
  BookPlus,
  CheckCircle2,
  Clock,
  Layers,
  PlusCircle,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';
import { NavigationTab } from '@/components/layout/Sidebar';

interface TopHeaderProps {
  activeTab: NavigationTab;
  onOpenNewSubject: () => void;
  onOpenNewTask: () => void;
  onOpenSemesterModal: () => void;
}

const TAB_TITLES: Record<
  NavigationTab,
  { title: string; subtitle: string }
> = {
  overview: {
    title: 'Panel de Control Académico',
    subtitle:
      'Seguimiento integral de materias, tareas pendientes/cumplidas y promedio aproximado.',
  },
  subjects: {
    title: 'Materias y Categorías de Evaluación',
    subtitle:
      'Organiza cada asignatura por Cortes Académicos, Parciales, Quices y calcula tu promedio.',
  },
  tasks: {
    title: 'Gestión de Tareas Universitarias',
    subtitle:
      'Filtra tus entregas pendientes y cumplidas por materia, corte o tipo de actividad.',
  },
  simulator: {
    title: 'Simulador y Proyección de Promedios',
    subtitle:
      'Analiza qué calificación necesitas en el porcentaje restante para aprobar o alcanzar tu meta.',
  },
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  onOpenNewSubject,
  onOpenNewTask,
  onOpenSemesterModal,
}) => {
  const { profile } = useAuth();
  const { activeSemester, semesters, globalStats, careerStats, subjects } =
    useAcademic();

  const headerInfo = TAB_TITLES[activeTab];
  const scale = profile?.grading_scale ?? 5.0;
  const passing = profile?.passing_grade ?? 3.0;
  const semesterGpa =
    globalStats.creditWeightedAverage ?? globalStats.globalAverage;
  const careerGpa =
    careerStats.creditWeightedAverage ?? careerStats.globalAverage;

  return (
    <header className="sticky top-0 z-30 shrink-0 bg-white border-b border-[#D8DADD] px-6 lg:px-8 py-5 shadow-2xs">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-xl lg:text-2xl font-bold text-[#2B2D31]">
              {headerInfo.title}
            </h1>

            {/* Active Semester Badge (Clickable to manage/switch semesters) */}
            <button
              type="button"
              onClick={onOpenSemesterModal}
              title="Gestionar o cambiar de semestre"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#2B2D31] hover:bg-[#FF6B4A] text-white transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[#FF6B4A] group-hover:text-white" />
              <span>{activeSemester?.name || 'Semestre 1'}</span>
              {activeSemester?.period && (
                <span className="font-mono-num text-[10px] opacity-80">
                  ({activeSemester.period})
                </span>
              )}
            </button>

            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F7F7F5] text-[#5A6068] border border-[#D8DADD]">
              Escala 0.0 – {scale.toFixed(1)}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#5A6068] mt-0.5">
            {headerInfo.subtitle}
          </p>
        </div>

        {/* KPI Pills & Primary Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Status Metrics */}
          <div className="flex items-center gap-4 px-4 py-2 rounded-xl bg-[#F7F7F5] border border-[#D8DADD]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF6B4A]" />
              <div>
                <span className="text-[11px] text-[#5A6068] block leading-none">
                  Pendientes
                </span>
                <span className="font-mono-num text-sm font-bold text-[#2B2D31]">
                  {globalStats.pendingTasksCount}
                </span>
              </div>
            </div>

            <div className="h-6 w-px bg-[#D8DADD]" />

            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <div>
                <span className="text-[11px] text-[#5A6068] block leading-none">
                  Cumplidas
                </span>
                <span className="font-mono-num text-sm font-bold text-[#2B2D31]">
                  {globalStats.completedTasksCount}
                </span>
              </div>
            </div>

            <div className="h-6 w-px bg-[#D8DADD]" />

            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#2B2D31]" />
              <div>
                <span className="text-[11px] text-[#5A6068] block leading-none">
                  Prom. {activeSemester?.name || 'Sem.'}
                </span>
                <span
                  className={`font-mono-num text-sm font-bold ${
                    semesterGpa === null
                      ? 'text-[#5A6068]'
                      : semesterGpa >= passing
                      ? 'text-emerald-700'
                      : 'text-[#FF6B4A]'
                  }`}
                >
                  {semesterGpa !== null ? semesterGpa.toFixed(2) : '—'}
                </span>
              </div>
            </div>

            {semesters.length > 1 && (
              <>
                <div className="h-6 w-px bg-[#D8DADD]" />
                <div>
                  <span className="text-[11px] text-[#5A6068] block leading-none">
                    Acum. Carrera
                  </span>
                  <span className="font-mono-num text-sm font-bold text-[#2B2D31]">
                    {careerGpa !== null ? careerGpa.toFixed(2) : '—'}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Action Buttons */}
          <button
            type="button"
            onClick={onOpenNewSubject}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#F7F7F5] text-[#2B2D31] border border-[#D8DADD] text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <BookPlus className="w-4 h-4 text-[#5A6068]" />
            <span>Nueva Materia</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewTask}
            disabled={subjects.length === 0}
            title={
              subjects.length === 0
                ? 'Primero registra al menos una materia en este semestre'
                : 'Registrar nueva tarea o evaluación'
            }
            className="px-4 py-2.5 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Nueva Tarea</span>
          </button>
        </div>
      </div>
    </header>
  );
};
