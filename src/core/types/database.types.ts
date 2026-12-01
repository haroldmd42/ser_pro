/**
 * Strict domain and database types for Vértice Académico
 */

export type AcademicCorteId = 'corte_1' | 'corte_2' | 'corte_3';

export type TaskCategoryType =
  | 'parcial'
  | 'quiz'
  | 'trabajo_final'
  | 'proyecto'
  | 'taller'
  | 'laboratorio'
  | 'exposicion'
  | 'otro';

export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface UniProfile {
  id: string;
  full_name: string;
  university: string;
  career: string;
  semester: string;
  grading_scale: number;
  passing_grade: number;
  ntfy_enabled: boolean;
  ntfy_topic: string;
  ntfy_days_before: number;
  ntfy_notify_hour: number;
  ntfy_timezone: string;
  created_at: string;
  updated_at: string;
}

export interface UniTaskNotificationLog {
  id: string;
  user_id: string;
  task_id: string;
  notified_on: string;
  days_remaining: number;
  channel: 'ntfy';
  status: 'sent' | 'failed';
  error_message: string | null;
  sent_at: string;
}

export interface UniSemester {
  id: string;
  user_id: string;
  name: string;
  number: number;
  period: string;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateSemesterDTO {
  name: string;
  number: number;
  period: string;
  is_current?: boolean;
}

export interface UpdateSemesterDTO extends Partial<CreateSemesterDTO> {}

export interface UniSubject {
  id: string;
  user_id: string;
  semester_id: string | null;
  name: string;
  code: string;
  professor: string;
  credits: number;
  semester: string;
  color_tag: string;
  target_grade: number;
  corte_1_weight: number;
  corte_2_weight: number;
  corte_3_weight: number;
  created_at: string;
  updated_at: string;
}

export interface UniTask {
  id: string;
  user_id: string;
  subject_id: string;
  corte: AcademicCorteId;
  corte_weight_percent: number;
  title: string;
  description: string;
  task_type: TaskCategoryType;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  completed_at: string | null;
  grade: number | null;
  max_grade: number;
  /** Weight of this task inside its Corte (0 - 100%) */
  weight_percent: number | null;
  feedback_notes: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSubjectDTO {
  semester_id?: string | null;
  name: string;
  code: string;
  professor: string;
  credits: number;
  semester: string;
  color_tag: string;
  target_grade: number;
  corte_1_weight?: number;
  corte_2_weight?: number;
  corte_3_weight?: number;
}

export interface UpdateSubjectDTO extends Partial<CreateSubjectDTO> {}

export interface CreateTaskDTO {
  subject_id: string;
  corte: AcademicCorteId;
  corte_weight_percent: number;
  title: string;
  description: string;
  task_type: TaskCategoryType;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  grade: number | null;
  max_grade: number;
  weight_percent: number | null;
  feedback_notes: string;
}

export interface UpdateTaskDTO extends Partial<CreateTaskDTO> {
  completed_at?: string | null;
}

export interface GradeSubmissionDTO {
  grade: number | null;
  max_grade: number;
  weight_percent: number | null;
  feedback_notes: string;
  mark_completed: boolean;
}

export interface CorteTaskBreakdownItem {
  task: UniTask;
  /** Effective weight inside the corte (0 - 100%) */
  effectiveWeightInCorte: number;
  /** Normalized grade on the user's scale (e.g. 0.00 - 5.00), or null if ungraded */
  normalizedGrade: number | null;
  /** Percentage achieved on this item (0 - 100%), or null if ungraded */
  achievedPercent: number | null;
  /** Contribution to total course percentage (0 - 100%) */
  courseContributionPercent: number;
  /** Points contributed to the corte score */
  pointsInCorte: number;
}

export interface CorteAnalytics {
  corteId: AcademicCorteId;
  label: string;
  shortLabel: string;
  /** Configured weight of this corte in the subject (e.g. 30%, 35%, 40%) */
  corteWeightPercent: number;
  totalTasks: number;
  completedTasks: number;
  gradedTasks: number;
  /** Sum of explicit weight_percent configured by the user in this corte */
  configuredWeightSum: number;
  /** Accumulated grade in the corte out of gradingScale */
  corteTotalGrade: number;
  /** Running average of ONLY the graded items in this corte (or null if none graded) */
  corteEvaluatedAverage: number | null;
  /** Percentage achieved in the corte overall */
  corteAchievedPercent: number;
  /** Points this corte contributes to the final course grade (corteTotalGrade * corteWeightPercent / 100) */
  coursePointsContributed: number;
  items: CorteTaskBreakdownItem[];
}

export interface SubjectGradeAnalytics {
  subjectId: string;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  gradedTasksCount: number;
  /** Running approximate average of evaluated items (0.00 - 5.00) */
  approximateAverage: number | null;
  /** Simple arithmetic average of all graded tasks */
  simpleAverage: number | null;
  /** Weighted average of graded tasks */
  weightedAverage: number | null;
  /** Total acumulado del curso (sum of corte contributions) */
  totalCourseGrade: number;
  /** Total percentage of the course achieved so far (0 - 100%) */
  totalCoursePercent: number;
  /** Sum of the 3 corte weights configured on this subject (ideally 100%) */
  totalConfiguredCortesWeight: number;
  /** Accumulated points out of total scale */
  accruedWeightedPoints: number;
  /** Percentage of total course (0 - 100%) that has already been graded */
  evaluatedWeightPercent: number;
  /** Total weight_percent assigned across all tasks */
  allocatedWeightPercent: number;
  /** Minimum average grade needed in remaining evaluations to reach passing_grade */
  requiredGradeToPass: number | null;
  /** Minimum average grade needed in remaining evaluations to reach subject's target_grade */
  requiredGradeForTarget: number | null;
  /** Analytics grouped by Academic Corte */
  byCorte: Record<AcademicCorteId, CorteAnalytics>;
  /** Breakdown of tasks & averages grouped by TaskCategoryType */
  byCategory: Record<
    TaskCategoryType,
    {
      total: number;
      completed: number;
      graded: number;
      average: number | null;
      tasks: UniTask[];
    }
  >;
}
