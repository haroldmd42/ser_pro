import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AcademicProvider, useAcademic } from '@/context/AcademicContext';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { NavigationTab, Sidebar } from '@/components/layout/Sidebar';
import { TopHeader } from '@/components/layout/TopHeader';
import { AcademicOverview } from '@/components/dashboard/AcademicOverview';
import { SubjectsView } from '@/components/subjects/SubjectsView';
import { TasksBoardView } from '@/components/tasks/TasksBoardView';
import { GradeSimulatorView } from '@/components/dashboard/GradeSimulatorView';
import { SubjectFormModal } from '@/components/subjects/SubjectFormModal';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { GradeEntryModal } from '@/components/tasks/GradeEntryModal';
import {
  ProfileModalSection,
  ProfileSettingsModal,
} from '@/components/profile/ProfileSettingsModal';
import { SemesterFormModal } from '@/components/semesters/SemesterFormModal';
import {
  AcademicCorteId,
  CreateSubjectDTO,
  CreateTaskDTO,
  TaskCategoryType,
  UniSubject,
  UniTask,
} from '@/core/types/database.types';

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file',
  'range',
  'color',
]);

function isTextEntryElement(el: EventTarget | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return el.isContentEditable;
}

const PortalWorkspace: React.FC<{ inputFocused: boolean }> = ({
  inputFocused,
}) => {
  const {
    subjects,
    allSubjects,
    loadingData,
    error,
    createSubject,
    updateSubject,
    createTask,
    updateTask,
    submitTaskGrade,
  } = useAcademic();

  const [activeTab, setActiveTab] = useState<NavigationTab>('overview');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(
    null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Modal states
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<UniSubject | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<UniTask | null>(null);
  const [defaultTaskSubjectId, setDefaultTaskSubjectId] = useState<
    string | null
  >(null);
  const [defaultTaskCorte, setDefaultTaskCorte] =
    useState<AcademicCorteId | null>(null);
  const [defaultTaskCategory, setDefaultTaskCategory] =
    useState<TaskCategoryType | null>(null);

  const [gradingTask, setGradingTask] = useState<UniTask | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileModalSection, setProfileModalSection] =
    useState<ProfileModalSection>('academic');

  const openProfileSettings = (section: ProfileModalSection = 'academic') => {
    setProfileModalSection(section);
    setProfileModalOpen(true);
  };

  const handleOpenNewSubject = () => {
    setEditingSubject(null);
    setSubjectModalOpen(true);
  };

  const handleOpenEditSubject = (subject: UniSubject) => {
    setEditingSubject(subject);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (
    dto: CreateSubjectDTO,
    existingId?: string
  ) => {
    if (existingId) {
      await updateSubject(existingId, dto);
    } else {
      const created = await createSubject(dto);
      setSelectedSubjectId(created.id);
    }
  };

  const handleOpenNewTask = (
    subjectId?: string,
    category?: TaskCategoryType,
    corte?: AcademicCorteId
  ) => {
    setEditingTask(null);
    setDefaultTaskSubjectId(
      subjectId || selectedSubjectId || subjects[0]?.id || null
    );
    setDefaultTaskCategory(category || null);
    setDefaultTaskCorte(corte || null);
    setTaskModalOpen(true);
  };

  const handleOpenEditTask = (task: UniTask) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (dto: CreateTaskDTO, existingId?: string) => {
    if (existingId) {
      await updateTask(existingId, dto);
    } else {
      await createTask(dto);
    }
  };

  return (
    <div className="h-dvh overflow-hidden bg-[#F7F7F5] text-[#2B2D31] flex flex-col lg:flex-row">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        selectedSubjectId={selectedSubjectId}
        onSelectSubject={setSelectedSubjectId}
        onOpenNewSubject={handleOpenNewSubject}
        onOpenSemesterModal={() => setSemesterModalOpen(true)}
        onOpenProfileSettings={() => openProfileSettings('academic')}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        hideMobileBottomBar={inputFocused}
      />

      <div className="flex-1 flex flex-col min-w-0 h-dvh overflow-hidden">
        <TopHeader
          activeTab={activeTab}
          onOpenNewSubject={handleOpenNewSubject}
          onOpenNewTask={() => handleOpenNewTask()}
          onOpenSemesterModal={() => setSemesterModalOpen(true)}
          onOpenApkNotifications={() =>
            openProfileSettings('apk_notifications')
          }
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          className={`flex-1 overflow-y-auto min-h-0 p-3.5 sm:p-6 lg:p-8 ${
            inputFocused ? 'pb-6' : 'pb-24'
          } lg:pb-8`}
        >
          <div className="max-w-7xl w-full mx-auto">
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 text-xs text-[#2B2D31]">
                <strong>Aviso de sincronización:</strong> {error}
              </div>
            )}

            {loadingData && allSubjects.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-10 h-10 rounded-xl bg-[#2B2D31] text-[#FF6B4A] flex items-center justify-center mx-auto mb-3 animate-pulse">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#5A6068]">
                  Sincronizando semestres, materias y calificaciones con Supabase...
                </p>
              </div>
            ) : (
              <>
                {activeTab === 'overview' && (
                  <AcademicOverview
                    onNavigateToSubject={(subId) => {
                      setSelectedSubjectId(subId);
                      setActiveTab('subjects');
                    }}
                    onNavigateToTasks={() => setActiveTab('tasks')}
                    onOpenNewSubject={handleOpenNewSubject}
                    onOpenNewTask={handleOpenNewTask}
                    onOpenGradeModal={(task) => setGradingTask(task)}
                  />
                )}

                {activeTab === 'subjects' && (
                  <SubjectsView
                    selectedSubjectId={selectedSubjectId}
                    onSelectSubject={setSelectedSubjectId}
                    onOpenNewSubject={handleOpenNewSubject}
                    onOpenEditSubject={handleOpenEditSubject}
                    onOpenNewTask={handleOpenNewTask}
                    onOpenEditTask={handleOpenEditTask}
                    onOpenGradeModal={(task) => setGradingTask(task)}
                  />
                )}

                {activeTab === 'tasks' && (
                  <TasksBoardView
                    onOpenNewTask={handleOpenNewTask}
                    onOpenEditTask={handleOpenEditTask}
                    onOpenGradeModal={(task) => setGradingTask(task)}
                  />
                )}

                {activeTab === 'simulator' && <GradeSimulatorView />}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <SemesterFormModal
        isOpen={semesterModalOpen}
        onClose={() => setSemesterModalOpen(false)}
      />

      <SubjectFormModal
        isOpen={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        onSave={handleSaveSubject}
        editingSubject={editingSubject}
      />

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        subjects={subjects}
        defaultSubjectId={defaultTaskSubjectId}
        defaultCorte={defaultTaskCorte}
        defaultCategory={defaultTaskCategory}
        editingTask={editingTask}
        onSave={handleSaveTask}
      />

      <GradeEntryModal
        isOpen={gradingTask !== null}
        onClose={() => setGradingTask(null)}
        task={gradingTask}
        subject={allSubjects.find((s) => s.id === gradingTask?.subject_id)}
        onSubmitGrade={async (taskId, dto) => {
          await submitTaskGrade(taskId, dto);
        }}
      />

      <ProfileSettingsModal
        isOpen={profileModalOpen}
        initialSection={profileModalSection}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
};

const RootRouter: React.FC = () => {
  const { session, loading } = useAuth();
  const [inputFocused, setInputFocused] = useState(false);

  useEffect(() => {
    let focusTimer: number | undefined;
    let blurTimer: number | undefined;

    const handleFocusIn = (e: FocusEvent) => {
      if (isTextEntryElement(e.target)) {
        if (blurTimer) window.clearTimeout(blurTimer);
        setInputFocused(true);
        const target = e.target;
        if (focusTimer) window.clearTimeout(focusTimer);
        focusTimer = window.setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 240);
      }
    };

    const handleFocusOut = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (!isTextEntryElement(document.activeElement)) {
          setInputFocused(false);
        }
      }, 120);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      if (focusTimer) window.clearTimeout(focusTimer);
      if (blurTimer) window.clearTimeout(blurTimer);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#2B2D31] text-white flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-[#FF6B4A] flex items-center justify-center mb-4 animate-pulse">
          <GraduationCap className="w-6 h-6 text-white" />
        </div>
        <p className="font-display font-bold text-base tracking-tight">
          VÉRTICE ACADÉMICO
        </p>
        <p className="text-xs text-[#D8DADD] mt-1">
          Iniciando sesión segura con Supabase...
        </p>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <AcademicProvider>
      <PortalWorkspace inputFocused={inputFocused} />
    </AcademicProvider>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <RootRouter />
    </AuthProvider>
  );
};

export default App;
