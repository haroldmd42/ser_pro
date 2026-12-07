import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CreateSemesterDTO,
  CreateSubjectDTO,
  CreateTaskDTO,
  GradeSubmissionDTO,
  SubjectGradeAnalytics,
  UniSemester,
  UniSubject,
  UniTask,
  UpdateSemesterDTO,
  UpdateSubjectDTO,
  UpdateTaskDTO,
} from '@/core/types/database.types';
import {
  calculateGlobalGPA,
  calculateSubjectAnalytics,
} from '@/domain/utils/grade-calculator';
import { App as CapacitorApp } from '@capacitor/app';
import { academicService } from '@/services/academic.service';
import {
  isNativeMobileApp,
  nativeNotificationsService,
} from '@/services/native-notifications.service';
import { useAuth } from '@/context/AuthContext';

interface AcademicContextValue {
  semesters: UniSemester[];
  activeSemesterId: string | null;
  activeSemester: UniSemester | null;
  setActiveSemesterId: (id: string) => void;
  /** Subjects belonging to the currently active semester */
  subjects: UniSubject[];
  /** All subjects across all semesters */
  allSubjects: UniSubject[];
  /** Tasks belonging to the subjects of the currently active semester */
  tasks: UniTask[];
  /** All tasks across all semesters */
  allTasks: UniTask[];
  loadingData: boolean;
  error: string | null;
  subjectAnalytics: Record<string, SubjectGradeAnalytics>;
  /** Stats for the currently active semester */
  globalStats: {
    globalAverage: number | null;
    creditWeightedAverage: number | null;
    evaluatedSubjectsCount: number;
    totalCredits: number;
    totalTasks: number;
    pendingTasksCount: number;
    completedTasksCount: number;
    gradedTasksCount: number;
  };
  /** Cumulative stats across all semesters in the career */
  careerStats: {
    globalAverage: number | null;
    creditWeightedAverage: number | null;
    totalSubjectsCount: number;
    totalCredits: number;
  };
  refreshAll: () => Promise<void>;
  resyncNativeNotifications: () => Promise<number>;
  createSemester: (dto: CreateSemesterDTO) => Promise<UniSemester>;
  updateSemester: (id: string, dto: UpdateSemesterDTO) => Promise<UniSemester>;
  deleteSemester: (id: string) => Promise<void>;
  createSubject: (dto: CreateSubjectDTO) => Promise<UniSubject>;
  updateSubject: (id: string, dto: UpdateSubjectDTO) => Promise<UniSubject>;
  deleteSubject: (id: string) => Promise<void>;
  createTask: (dto: CreateTaskDTO) => Promise<UniTask>;
  updateTask: (id: string, dto: UpdateTaskDTO) => Promise<UniTask>;
  toggleTaskCompletion: (task: UniTask) => Promise<UniTask>;
  submitTaskGrade: (
    taskId: string,
    dto: GradeSubmissionDTO
  ) => Promise<UniTask>;
  deleteTask: (id: string) => Promise<void>;
}

const AcademicContext = createContext<AcademicContextValue | undefined>(
  undefined
);

export const AcademicProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, profile } = useAuth();
  const [semesters, setSemesters] = useState<UniSemester[]>([]);
  const [activeSemesterId, setActiveSemesterId] = useState<string | null>(null);
  const [allSubjects, setAllSubjects] = useState<UniSubject[]>([]);
  const [allTasks, setAllTasks] = useState<UniTask[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const gradingScale = profile?.grading_scale ?? 5.0;
  const passingGrade = profile?.passing_grade ?? 3.0;

  const refreshAll = useCallback(async () => {
    if (!user) {
      setSemesters([]);
      setActiveSemesterId(null);
      setAllSubjects([]);
      setAllTasks([]);
      return;
    }
    setLoadingData(true);
    setError(null);
    try {
      const loadedSemesters = await academicService.fetchSemesters(user.id);
      const firstSemester = loadedSemesters[0];

      const [loadedSubjects, loadedTasks] = await Promise.all([
        academicService.fetchSubjects(user.id, firstSemester),
        academicService.fetchTasks(user.id),
      ]);

      setSemesters(loadedSemesters);
      setAllSubjects(loadedSubjects);
      setAllTasks(loadedTasks);

      setActiveSemesterId((prev) => {
        if (prev && loadedSemesters.some((s) => s.id === prev)) {
          return prev;
        }
        const currentSem =
          loadedSemesters.find((s) => s.is_current) || loadedSemesters[0];
        return currentSem ? currentSem.id : null;
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al sincronizar los datos académicos';
      setError(msg);
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Inside Android APK: refresh tasks from Supabase whenever app returns to foreground
  useEffect(() => {
    if (!isNativeMobileApp() || !user) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    let disposed = false;

    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive && !disposed) {
        refreshAll();
      }
    })
      .then((handle) => {
        if (disposed) {
          handle.remove();
        } else {
          listenerHandle = handle;
        }
      })
      .catch(() => {});

    return () => {
      disposed = true;
      if (listenerHandle) {
        listenerHandle.remove().catch(() => {});
      }
    };
  }, [user, refreshAll]);

  // Inside Android APK: automatically schedule/update native local notifications
  useEffect(() => {
    if (!isNativeMobileApp() || !user || loadingData) return;
    nativeNotificationsService
      .syncTaskNotifications(allTasks, allSubjects, {
        allowAutoPromptOnce: true,
      })
      .catch(() => {});
  }, [user, loadingData, allTasks, allSubjects]);

  const resyncNativeNotifications = useCallback(async (): Promise<number> => {
    if (!isNativeMobileApp() || !user) return 0;
    const res = await nativeNotificationsService.syncTaskNotifications(
      allTasks,
      allSubjects
    );
    return res.scheduledCount;
  }, [user, allTasks, allSubjects]);

  const activeSemester = useMemo(
    () =>
      semesters.find((s) => s.id === activeSemesterId) || semesters[0] || null,
    [semesters, activeSemesterId]
  );

  // Filter subjects to the active semester
  const subjects = useMemo(() => {
    if (!activeSemester) return allSubjects;
    return allSubjects.filter((s) => s.semester_id === activeSemester.id);
  }, [allSubjects, activeSemester]);

  // Filter tasks to those belonging to subjects in the active semester
  const tasks = useMemo(() => {
    const activeSubjectIds = new Set(subjects.map((s) => s.id));
    return allTasks.filter((t) => activeSubjectIds.has(t.subject_id));
  }, [allTasks, subjects]);

  // Compute analytics for ALL subjects so both active semester and career GPA work seamlessly
  const subjectAnalytics = useMemo(() => {
    const map: Record<string, SubjectGradeAnalytics> = {};
    for (const subject of allSubjects) {
      map[subject.id] = calculateSubjectAnalytics(
        subject,
        allTasks,
        gradingScale,
        passingGrade
      );
    }
    return map;
  }, [allSubjects, allTasks, gradingScale, passingGrade]);

  // Active semester stats
  const globalStats = useMemo(() => {
    const gpa = calculateGlobalGPA(subjects, subjectAnalytics);
    let completedTasksCount = 0;
    let gradedTasksCount = 0;

    for (const t of tasks) {
      if (t.status === 'completed') completedTasksCount += 1;
      if (t.grade !== null && t.grade !== undefined) gradedTasksCount += 1;
    }

    return {
      ...gpa,
      totalTasks: tasks.length,
      pendingTasksCount: tasks.length - completedTasksCount,
      completedTasksCount,
      gradedTasksCount,
    };
  }, [subjects, tasks, subjectAnalytics]);

  // Career cumulative stats across all semesters
  const careerStats = useMemo(() => {
    const gpa = calculateGlobalGPA(allSubjects, subjectAnalytics);
    return {
      globalAverage: gpa.globalAverage,
      creditWeightedAverage: gpa.creditWeightedAverage,
      totalSubjectsCount: allSubjects.length,
      totalCredits: gpa.totalCredits,
    };
  }, [allSubjects, subjectAnalytics]);

  const createSemester = async (dto: CreateSemesterDTO) => {
    if (!user) throw new Error('Sesión no activa');
    const created = await academicService.createSemester(user.id, dto);
    setSemesters((prev) =>
      [...prev.map((s) => (dto.is_current ? { ...s, is_current: false } : s)), created].sort(
        (a, b) => a.number - b.number
      )
    );
    setActiveSemesterId(created.id);
    return created;
  };

  const updateSemester = async (id: string, dto: UpdateSemesterDTO) => {
    if (!user) throw new Error('Sesión no activa');
    const updated = await academicService.updateSemester(id, user.id, dto);
    setSemesters((prev) =>
      prev
        .map((s) => {
          if (s.id === id) return updated;
          if (dto.is_current) return { ...s, is_current: false };
          return s;
        })
        .sort((a, b) => a.number - b.number)
    );
    return updated;
  };

  const deleteSemester = async (id: string) => {
    if (!user) throw new Error('Sesión no activa');
    if (semesters.length <= 1) {
      throw new Error('Debes conservar al menos un semestre en tu cuenta.');
    }
    await academicService.deleteSemester(id, user.id);
    const remainingSemesters = semesters.filter((s) => s.id !== id);
    const removedSubjectIds = new Set(
      allSubjects.filter((sub) => sub.semester_id === id).map((sub) => sub.id)
    );

    setSemesters(remainingSemesters);
    setAllSubjects((prev) => prev.filter((sub) => sub.semester_id !== id));
    setAllTasks((prev) =>
      prev.filter((t) => !removedSubjectIds.has(t.subject_id))
    );

    if (activeSemesterId === id) {
      setActiveSemesterId(remainingSemesters[0]?.id || null);
    }
  };

  const createSubject = async (dto: CreateSubjectDTO) => {
    if (!user) throw new Error('Sesión no activa');
    const targetSemId = dto.semester_id || activeSemester?.id || null;
    const targetSemName =
      semesters.find((s) => s.id === targetSemId)?.name ||
      activeSemester?.name ||
      dto.semester;

    const created = await academicService.createSubject(user.id, {
      ...dto,
      semester_id: targetSemId,
      semester: targetSemName,
    });
    setAllSubjects((prev) => [...prev, created]);
    return created;
  };

  const updateSubject = async (id: string, dto: UpdateSubjectDTO) => {
    if (!user) throw new Error('Sesión no activa');
    const payload = { ...dto };
    if (dto.semester_id) {
      const targetSem = semesters.find((s) => s.id === dto.semester_id);
      if (targetSem) {
        payload.semester = targetSem.name;
      }
    }
    const updated = await academicService.updateSubject(id, user.id, payload);
    setAllSubjects((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  };

  const deleteSubject = async (id: string) => {
    if (!user) throw new Error('Sesión no activa');
    await academicService.deleteSubject(id, user.id);
    setAllSubjects((prev) => prev.filter((s) => s.id !== id));
    setAllTasks((prev) => prev.filter((t) => t.subject_id !== id));
  };

  const createTask = async (dto: CreateTaskDTO) => {
    if (!user) throw new Error('Sesión no activa');
    const created = await academicService.createTask(user.id, dto);
    setAllTasks((prev) => [...prev, created]);
    return created;
  };

  const updateTask = async (id: string, dto: UpdateTaskDTO) => {
    if (!user) throw new Error('Sesión no activa');
    const updated = await academicService.updateTask(id, user.id, dto);
    setAllTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    return updated;
  };

  const toggleTaskCompletion = async (task: UniTask) => {
    if (!user) throw new Error('Sesión no activa');
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    return updateTask(task.id, {
      status: nextStatus,
      completed_at:
        nextStatus === 'completed' ? new Date().toISOString() : null,
    });
  };

  const submitTaskGrade = async (taskId: string, dto: GradeSubmissionDTO) => {
    if (!user) throw new Error('Sesión no activa');
    const updated = await academicService.submitTaskGrade(
      taskId,
      user.id,
      dto
    );
    setAllTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    return updated;
  };

  const deleteTask = async (id: string) => {
    if (!user) throw new Error('Sesión no activa');
    await academicService.deleteTask(id, user.id);
    setAllTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <AcademicContext.Provider
      value={{
        semesters,
        activeSemesterId,
        activeSemester,
        setActiveSemesterId,
        subjects,
        allSubjects,
        tasks,
        allTasks,
        loadingData,
        error,
        subjectAnalytics,
        globalStats,
        careerStats,
        refreshAll,
        resyncNativeNotifications,
        createSemester,
        updateSemester,
        deleteSemester,
        createSubject,
        updateSubject,
        deleteSubject,
        createTask,
        updateTask,
        toggleTaskCompletion,
        submitTaskGrade,
        deleteTask,
      }}
    >
      {children}
    </AcademicContext.Provider>
  );
};

export function useAcademic(): AcademicContextValue {
  const ctx = useContext(AcademicContext);
  if (!ctx) {
    throw new Error(
      'useAcademic debe utilizarse dentro de un AcademicProvider'
    );
  }
  return ctx;
}
