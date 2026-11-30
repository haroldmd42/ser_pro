import React from 'react';
import {
  BookOpen,
  Calculator,
  CheckSquare,
  ChevronRight,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAcademic } from '@/context/AcademicContext';

export type NavigationTab = 'overview' | 'subjects' | 'tasks' | 'simulator';

interface SidebarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  selectedSubjectId: string | null;
  onSelectSubject: (subjectId: string | null) => void;
  onOpenNewSubject: () => void;
  onOpenSemesterModal: () => void;
  onOpenProfileSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  selectedSubjectId,
  onSelectSubject,
  onOpenNewSubject,
  onOpenSemesterModal,
  onOpenProfileSettings,
}) => {
  const { profile, user, signOut } = useAuth();
  const {
    semesters,
    activeSemester,
    setActiveSemesterId,
    subjects,
    allSubjects,
    subjectAnalytics,
    globalStats,
  } = useAcademic();

  const navItems: {
    id: NavigationTab;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }[] = [
    {
      id: 'overview',
      label: 'Resumen General',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'subjects',
      label: 'Materias y Promedios',
      icon: <BookOpen className="w-4 h-4" />,
      badge: subjects.length,
    },
    {
      id: 'tasks',
      label: 'Tareas y Entregas',
      icon: <CheckSquare className="w-4 h-4" />,
      badge:
        globalStats.pendingTasksCount > 0
          ? `${globalStats.pendingTasksCount} pend.`
          : undefined,
    },
    {
      id: 'simulator',
      label: 'Proyección de Notas',
      icon: <Calculator className="w-4 h-4" />,
    },
  ];

  return (
    <aside className="w-full lg:w-72 lg:h-screen lg:overflow-hidden bg-[#2B2D31] text-[#F7F7F5] flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-r border-[#5A6068]/30">
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Brand Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF6B4A] flex items-center justify-center text-white shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-base tracking-tight text-white block leading-none">
                VÉRTICE
              </span>
              <span className="text-[11px] text-[#D8DADD] tracking-wider uppercase">
                Portal Universitario
              </span>
            </div>
          </div>
          {activeSemester?.period && (
            <span className="px-2 py-0.5 rounded-md bg-white/8 text-[11px] font-mono-num text-[#D8DADD] border border-white/10">
              {activeSemester.period}
            </span>
          )}
        </div>

        {/* Active Semester Switcher Bar */}
        <div className="px-4 pt-3.5 pb-3 border-b border-white/10 shrink-0 bg-black/15">
          <div className="flex items-center justify-between px-1 mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D8DADD]/70 flex items-center gap-1.5">
              <Layers className="w-3 h-3 text-[#FF6B4A]" />
              Semestres
            </span>
            <button
              type="button"
              onClick={onOpenSemesterModal}
              className="text-[11px] text-[#FF6B4A] hover:text-white font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Nuevo Semestre</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {semesters.map((sem) => {
              const isSelected = sem.id === activeSemester?.id;
              const semSubjectsCount = allSubjects.filter(
                (s) => s.semester_id === sem.id
              ).length;

              return (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => {
                    setActiveSemesterId(sem.id);
                    onSelectSubject(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#FF6B4A] text-white shadow-2xs'
                      : 'bg-white/8 text-[#D8DADD] hover:bg-white/15 hover:text-white border border-white/10'
                  }`}
                >
                  <span>{sem.name}</span>
                  <span
                    className={`font-mono-num text-[10px] px-1.5 py-0.2 rounded ${
                      isSelected
                        ? 'bg-black/20 text-white'
                        : 'bg-white/10 text-[#D8DADD]'
                    }`}
                  >
                    {semSubjectsCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Navigation */}
        <div className="p-4 shrink-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#D8DADD]/60 px-3 mb-2">
            Navegación · {activeSemester?.name || 'Semestre 1'}
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive =
                activeTab === item.id &&
                (item.id !== 'subjects' || selectedSubjectId === null);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    if (item.id !== 'subjects') {
                      onSelectSubject(null);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#FF6B4A] text-white shadow-xs'
                      : 'text-[#D8DADD] hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-md font-mono-num ${
                        isActive
                          ? 'bg-black/20 text-white'
                          : 'bg-white/8 text-[#D8DADD]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Subjects Direct Access for the Active Semester */}
        <div className="px-4 py-2 flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-3 mb-2 shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D8DADD]/60 truncate">
              Materias · {activeSemester?.name || 'Semestre 1'} ({subjects.length})
            </span>
            <button
              type="button"
              onClick={onOpenNewSubject}
              title="Agregar materia a este semestre"
              className="text-xs text-[#FF6B4A] hover:text-white flex items-center gap-1 font-medium transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva</span>
            </button>
          </div>

          <div className="space-y-1 flex-1 overflow-y-auto pr-1">
            {subjects.length === 0 ? (
              <div className="px-3 py-4 rounded-xl bg-white/[0.03] border border-white/8 text-xs text-[#D8DADD]/70 text-center">
                Aún no has registrado materias en{' '}
                <strong>{activeSemester?.name || 'este semestre'}</strong>.
              </div>
            ) : (
              subjects.map((subject) => {
                const stats = subjectAnalytics[subject.id];
                const avg = stats?.approximateAverage;
                const isSelected =
                  activeTab === 'subjects' && selectedSubjectId === subject.id;

                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => {
                      onSelectSubject(subject.id);
                      onSelectTab('subjects');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white/15 text-white border border-white/20'
                        : 'text-[#D8DADD] hover:bg-white/6 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: subject.color_tag || '#FF6B4A',
                        }}
                      />
                      <span className="truncate font-medium">
                        {subject.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <span
                        className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded ${
                          avg === null || avg === undefined
                            ? 'text-[#D8DADD]/50'
                            : avg >= (profile?.passing_grade ?? 3.0)
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[#FF6B4A]/25 text-[#FF6B4A]'
                        }`}
                      >
                        {avg !== null && avg !== undefined
                          ? avg.toFixed(2)
                          : 'S/N'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Student Profile & Footer */}
      <div className="p-4 border-t border-white/10 bg-black/15 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {profile?.full_name || 'Estudiante'}
            </p>
            <p className="text-xs text-[#D8DADD]/75 truncate">
              {profile?.career || 'Ingeniería'} ·{' '}
              {profile?.university || user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProfileSettings}
            title="Configuración académica y escala de notas"
            className="p-2 rounded-lg bg-white/8 hover:bg-white/15 text-[#D8DADD] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => signOut()}
          className="w-full py-2 px-3 rounded-xl bg-white/6 hover:bg-[#FF6B4A]/20 border border-white/10 hover:border-[#FF6B4A]/40 text-xs font-medium text-[#D8DADD] hover:text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
};
