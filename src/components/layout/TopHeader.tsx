import React from 'react';
import {
  Bell,
  BellRing,
  BookPlus,
  CheckCircle2,
  Clock,
  Layers,
  Menu,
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
  onOpenNotificationSettings: () => void;
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<
  NavigationTab,
  { title: string; shortTitle: string; subtitle: string }
> = {
  overview: {
    title: 'Panel de Control Académico',
    shortTitle: 'Panel General',
    subtitle:
      'Seguimiento integral de materias, tareas pendientes/cumplidas y promedio aproximado.',
  },
  subjects: {
    title: 'Materias y Categorías de Evaluación',
    shortTitle: 'Materias y Cortes',
    subtitle:
      'Organiza cada asignatura por Cortes Académicos, Parciales, Quices y calcula tu promedio.',
  },
  tasks: {
    title: 'Gestión de Tareas Universitarias',
    shortTitle: 'Tareas y Entregas',
    subtitle:
      'Filtra tus entregas pendientes y cumplidas por materia, corte o tipo de actividad.',
  },
  simulator: {
    title: 'Simulador y Proyección de Promedios',
    shortTitle: 'Simulador de Notas',
    subtitle:
      'Analiza qué calificación necesitas en el porcentaje restante para aprobar o alcanzar tu meta.',
  },
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  onOpenNewSubject,
  onOpenNewTask,
  onOpenSemesterModal,
  onOpenNotificationSettings,
  onOpenMobileMenu,
}) => {
  const { profile } = useAuth();
  const { activeSemester, semesters, globalStats, careerStats, subjects } =
    useAcademic();

  const headerInfo = TAB_TITLES[activeTab];
  const scale = profile?.grading_scale ?? 5.0;
  const passing = profile?.passing_grade ?? 3.0;
  const notificationsActive = Boolean(
    profile?.ntfy_enabled && profile?.ntfy_topic
  );
  const semesterGpa =
    globalStats.creditWeightedAverage ?? globalStats.globalAverage;
  const careerGpa =
    careerStats.creditWeightedAverage ?? careerStats.globalAverage;

  return (
    <header className="sticky top-0 z-30 shrink-0 bg-white border-b border-[#D8DADD] px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 shadow-2xs">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        {/* Top Row on Mobile: Hamburger + Title + Semester Badge + Quick Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 rounded-xl bg-[#2B2D31] text-white hover:bg-[#FF6B4A] transition-colors shrink-0 cursor-pointer"
              aria-label="Abrir menú lateral"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-base sm:text-xl lg:text-2xl font-bold text-[#2B2D31] truncate">
                  <span className="sm:hidden">{headerInfo.shortTitle}</span>
                  <span className="hidden sm:inline">{headerInfo.title}</span>
                </h1>

                {/* Active Semester Badge */}
                <button
                  type="button"
                  onClick={onOpenSemesterModal}
                  title="Gestionar o cambiar de semestre"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold bg-[#2B2D31] hover:bg-[#FF6B4A] text-white transition-colors cursor-pointer shrink-0"
                >
                  <Layers className="w-3 h-3 text-[#FF6B4A]" />
                  <span>{activeSemester?.name || 'Semestre 1'}</span>
                </button>

                <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F7F7F5] text-[#5A6068] border border-[#D8DADD]">
                  Escala 0.0 – {scale.toFixed(1)}
                </span>
              </div>
              <p className="hidden sm:block text-xs sm:text-sm text-[#5A6068] mt-0.5 truncate">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>

          {/* Mobile Quick Action Buttons (shown inline on top right on small screens) */}
          <div className="flex xl:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenNotificationSettings}
              title={
                notificationsActive
                  ? 'Alertas al teléfono activas (ntfy)'
                  : 'Configurar alertas al teléfono (ntfy)'
              }
              className="relative p-2 rounded-xl bg-[#F7F7F5] hover:bg-[#D8DADD]/50 text-[#2B2D31] border border-[#D8DADD] cursor-pointer"
            >
              {notificationsActive ? (
                <BellRing className="w-4 h-4 text-emerald-600" />
              ) : (
                <Bell className="w-4 h-4 text-[#5A6068]" />
              )}
              <span
                className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                  notificationsActive ? 'bg-emerald-500' : 'bg-[#FF6B4A]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={onOpenNewSubject}
              title="Nueva Materia"
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#F7F7F5] hover:bg-[#D8DADD]/50 text-[#2B2D31] border border-[#D8DADD] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <BookPlus className="w-4 h-4 text-[#5A6068]" />
              <span className="hidden sm:inline">Materia</span>
            </button>

            <button
              type="button"
              onClick={onOpenNewTask}
              disabled={subjects.length === 0}
              title="Nueva Tarea"
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs disabled:opacity-50 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Tarea</span>
            </button>
          </div>
        </div>

        {/* KPI Pills & Desktop Primary Actions */}
        <div className="flex flex-wrap items-center justify-between xl:justify-end gap-3">
          {/* Quick Status Metrics Strip */}
          <div className="w-full xl:w-auto grid grid-cols-3 sm:flex items-center justify-around sm:justify-start gap-2 sm:gap-4 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#F7F7F5] border border-[#D8DADD]">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FF6B4A] shrink-0" />
              <div>
                <span className="text-[10px] sm:text-[11px] text-[#5A6068] block leading-none">
                  Pendientes
                </span>
                <span className="font-mono-num text-xs sm:text-sm font-bold text-[#2B2D31]">
                  {globalStats.pendingTasksCount}
                </span>
              </div>
            </div>

            <div className="hidden sm:block h-6 w-px bg-[#D8DADD]" />

            <div className="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 border-x sm:border-x-0 border-[#D8DADD] px-2 sm:px-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
              <div>
                <span className="text-[10px] sm:text-[11px] text-[#5A6068] block leading-none">
                  Cumplidas
                </span>
                <span className="font-mono-num text-xs sm:text-sm font-bold text-[#2B2D31]">
                  {globalStats.completedTasksCount}
                </span>
              </div>
            </div>

            <div className="hidden sm:block h-6 w-px bg-[#D8DADD]" />

            <div className="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2B2D31] shrink-0" />
              <div>
                <span className="text-[10px] sm:text-[11px] text-[#5A6068] block leading-none truncate">
                  Prom. Sem.
                </span>
                <span
                  className={`font-mono-num text-xs sm:text-sm font-bold ${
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
                <div className="hidden sm:block h-6 w-px bg-[#D8DADD]" />
                <div className="hidden sm:block">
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

          {/* Desktop Action Buttons */}
          <div className="hidden xl:flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenNotificationSettings}
              title={
                notificationsActive
                  ? `Alertas activas en ntfy (${profile?.ntfy_days_before ?? 3} días antes)`
                  : 'Configurar alertas al teléfono por ntfy'
              }
              className={`relative px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                notificationsActive
                  ? 'bg-emerald-50 hover:bg-emerald-100/70 text-emerald-800 border-emerald-200'
                  : 'bg-white hover:bg-[#F7F7F5] text-[#2B2D31] border-[#D8DADD]'
              }`}
            >
              {notificationsActive ? (
                <BellRing className="w-4 h-4 text-emerald-600" />
              ) : (
                <Bell className="w-4 h-4 text-[#FF6B4A]" />
              )}
              <span>{notificationsActive ? 'Alertas ON' : 'Alertas'}</span>
            </button>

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
      </div>
    </header>
  );
};
