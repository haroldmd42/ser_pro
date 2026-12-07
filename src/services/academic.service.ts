import { supabase } from '@/core/lib/supabase';
import {
  AcademicCorteId,
  CreateSemesterDTO,
  CreateSubjectDTO,
  CreateTaskDTO,
  GradeSubmissionDTO,
  TaskCategoryType,
  TaskPriority,
  TaskStatus,
  UniSemester,
  UniSubject,
  UniTask,
  UpdateSemesterDTO,
  UpdateSubjectDTO,
  UpdateTaskDTO,
} from '@/core/types/database.types';
import { ACADEMIC_CORTES } from '@/domain/constants/academic.constants';
import {
  isValidUUID,
  sanitizeHexColor,
  sanitizeISODate,
  sanitizeNullableNumber,
  sanitizeNumber,
  sanitizeText,
} from '@/core/utils/security';

const VALID_CORTES = new Set<AcademicCorteId>(['corte_1', 'corte_2', 'corte_3']);
const VALID_CATEGORIES = new Set<TaskCategoryType>([
  'parcial',
  'quiz',
  'trabajo_final',
  'proyecto',
  'taller',
  'laboratorio',
  'exposicion',
  'otro',
]);
const VALID_STATUSES = new Set<TaskStatus>([
  'pending',
  'in_progress',
  'completed',
]);
const VALID_PRIORITIES = new Set<TaskPriority>([
  'low',
  'medium',
  'high',
  'urgent',
]);

export interface AcademicBackupPayload {
  version: '1.0';
  exportedAt: string;
  semesters: UniSemester[];
  subjects: UniSubject[];
  tasks: UniTask[];
}

function mapSemesterRow(row: Record<string, unknown>): UniSemester {
  return {
    ...(row as unknown as UniSemester),
    number: Number(row.number ?? 1),
    period: String(row.period ?? ''),
    is_current: Boolean(row.is_current),
  };
}

function mapSubjectRow(row: Record<string, unknown>): UniSubject {
  return {
    ...(row as unknown as UniSubject),
    semester_id: (row.semester_id as string) || null,
    color_tag: sanitizeHexColor(row.color_tag, '#FF6B4A'),
    credits: Number(row.credits ?? 3),
    target_grade: Number(row.target_grade ?? 4.0),
    corte_1_weight: Number(row.corte_1_weight ?? 30),
    corte_2_weight: Number(row.corte_2_weight ?? 30),
    corte_3_weight: Number(row.corte_3_weight ?? 40),
  };
}

function mapTaskRow(row: Record<string, unknown>): UniTask {
  const corte = ((row.corte as AcademicCorteId) || 'corte_1') as AcademicCorteId;
  const defaultCorteWeight =
    ACADEMIC_CORTES[corte]?.defaultWeightPercent ?? 30;

  return {
    ...(row as unknown as UniTask),
    corte,
    corte_weight_percent: Number(
      row.corte_weight_percent ?? defaultCorteWeight
    ),
    grade:
      row.grade !== null && row.grade !== undefined ? Number(row.grade) : null,
    max_grade: Number(row.max_grade ?? 5.0),
    weight_percent:
      row.weight_percent !== null && row.weight_percent !== undefined
        ? Number(row.weight_percent)
        : null,
  };
}

const LEGACY_DEMO_SIGNATURES = new Set([
  'ISW-402::Ing. Roberto Salazar',
  'BDD-310::Dra. Elena Vásquez',
  'MAT-205::Dr. Julián Restrepo',
]);

export const academicService = {
  async fetchSemesters(userId: string): Promise<UniSemester[]> {
    if (!isValidUUID(userId)) throw new Error('Identificador de usuario inválido');

    const { data, error } = await supabase
      .from('uni_semesters')
      .select('*')
      .eq('user_id', userId)
      .order('number', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) throw error;
    const list = (data ?? []).map(mapSemesterRow);

    if (list.length > 0) {
      return list;
    }

    const created = await this.createSemester(userId, {
      name: 'Semestre 1',
      number: 1,
      period: '2026-2',
      is_current: true,
    });
    return [created];
  },

  async createSemester(
    userId: string,
    dto: CreateSemesterDTO
  ): Promise<UniSemester> {
    if (!isValidUUID(userId)) throw new Error('Identificador de usuario inválido');

    const cleanName = sanitizeText(dto.name, 120) || 'Semestre';
    const cleanNumber = Math.round(sanitizeNumber(dto.number, 1, 30, 1));
    const cleanPeriod = sanitizeText(dto.period, 40);

    if (dto.is_current) {
      await supabase
        .from('uni_semesters')
        .update({ is_current: false })
        .eq('user_id', userId);
    }

    const { data, error } = await supabase
      .from('uni_semesters')
      .insert({
        user_id: userId,
        name: cleanName,
        number: cleanNumber,
        period: cleanPeriod,
        is_current: Boolean(dto.is_current ?? true),
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapSemesterRow(data);
  },

  async updateSemester(
    semesterId: string,
    userId: string,
    dto: UpdateSemesterDTO
  ): Promise<UniSemester> {
    if (!isValidUUID(semesterId) || !isValidUUID(userId)) {
      throw new Error('Identificador inválido');
    }

    if (dto.is_current) {
      await supabase
        .from('uni_semesters')
        .update({ is_current: false })
        .eq('user_id', userId);
    }

    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (dto.name !== undefined)
      payload.name = sanitizeText(dto.name, 120) || 'Semestre';
    if (dto.number !== undefined)
      payload.number = Math.round(sanitizeNumber(dto.number, 1, 30, 1));
    if (dto.period !== undefined)
      payload.period = sanitizeText(dto.period, 40);
    if (dto.is_current !== undefined)
      payload.is_current = Boolean(dto.is_current);

    const { data, error } = await supabase
      .from('uni_semesters')
      .update(payload)
      .eq('id', semesterId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return mapSemesterRow(data);
  },

  async deleteSemester(semesterId: string, userId: string): Promise<void> {
    if (!isValidUUID(semesterId) || !isValidUUID(userId)) {
      throw new Error('Identificador inválido');
    }

    const { error } = await supabase
      .from('uni_semesters')
      .delete()
      .eq('id', semesterId)
      .eq('user_id', userId);

    if (error) throw error;
  },

  async fetchSubjects(
    userId: string,
    defaultSemester?: UniSemester
  ): Promise<UniSubject[]> {
    if (!isValidUUID(userId)) throw new Error('Identificador de usuario inválido');

    const { data, error } = await supabase
      .from('uni_subjects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    let allSubjects = (data ?? []).map(mapSubjectRow);

    const demoSubjects = allSubjects.filter((s) =>
      LEGACY_DEMO_SIGNATURES.has(`${s.code}::${s.professor}`)
    );

    if (demoSubjects.length > 0) {
      const demoIds = demoSubjects.map((s) => s.id);
      await supabase
        .from('uni_subjects')
        .delete()
        .in('id', demoIds)
        .eq('user_id', userId);

      allSubjects = allSubjects.filter((s) => !demoIds.includes(s.id));
    }

    if (defaultSemester) {
      const orphans = allSubjects.filter((s) => !s.semester_id);
      if (orphans.length > 0) {
        const orphanIds = orphans.map((o) => o.id);
        await supabase
          .from('uni_subjects')
          .update({
            semester_id: defaultSemester.id,
            semester: defaultSemester.name,
          })
          .in('id', orphanIds)
          .eq('user_id', userId);

        allSubjects = allSubjects.map((s) =>
          !s.semester_id
            ? {
                ...s,
                semester_id: defaultSemester.id,
                semester: defaultSemester.name,
              }
            : s
        );
      }
    }

    return allSubjects;
  },

  async createSubject(
    userId: string,
    dto: CreateSubjectDTO
  ): Promise<UniSubject> {
    if (!isValidUUID(userId)) throw new Error('Identificador de usuario inválido');

    const cleanPayload = {
      user_id: userId,
      semester_id: isValidUUID(dto.semester_id) ? dto.semester_id : null,
      name: sanitizeText(dto.name, 200) || 'Materia',
      code: sanitizeText(dto.code, 40).toUpperCase(),
      professor: sanitizeText(dto.professor, 160),
      credits: Math.round(sanitizeNumber(dto.credits, 0, 30, 3)),
      semester: sanitizeText(dto.semester, 120) || 'Semestre 1',
      color_tag: sanitizeHexColor(dto.color_tag, '#FF6B4A'),
      target_grade: sanitizeNumber(dto.target_grade, 0, 100, 4.0, 2),
      corte_1_weight: sanitizeNumber(dto.corte_1_weight, 0, 100, 30, 4),
      corte_2_weight: sanitizeNumber(dto.corte_2_weight, 0, 100, 30, 4),
      corte_3_weight: sanitizeNumber(dto.corte_3_weight, 0, 100, 40, 4),
    };

    const { data, error } = await supabase
      .from('uni_subjects')
      .insert(cleanPayload)
      .select('*')
      .single();

    if (error) throw error;
    return mapSubjectRow(data);
  },

  async updateSubject(
    subjectId: string,
    userId: string,
    dto: UpdateSubjectDTO
  ): Promise<UniSubject> {
    if (!isValidUUID(subjectId) || !isValidUUID(userId)) {
      throw new Error('Identificador inválido');
    }

    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (dto.semester_id !== undefined) {
      payload.semester_id = isValidUUID(dto.semester_id)
        ? dto.semester_id
        : null;
    }
    if (dto.name !== undefined)
      payload.name = sanitizeText(dto.name, 200) || 'Materia';
    if (dto.code !== undefined)
      payload.code = sanitizeText(dto.code, 40).toUpperCase();
    if (dto.professor !== undefined)
      payload.professor = sanitizeText(dto.professor, 160);
    if (dto.credits !== undefined)
      payload.credits = Math.round(sanitizeNumber(dto.credits, 0, 30, 3));
    if (dto.semester !== undefined)
      payload.semester = sanitizeText(dto.semester, 120);
    if (dto.color_tag !== undefined)
      payload.color_tag = sanitizeHexColor(dto.color_tag, '#FF6B4A');
    if (dto.target_grade !== undefined)
      payload.target_grade = sanitizeNumber(dto.target_grade, 0, 100, 4.0);
    if (dto.corte_1_weight !== undefined)
      payload.corte_1_weight = sanitizeNumber(dto.corte_1_weight, 0, 100, 30, 4);
    if (dto.corte_2_weight !== undefined)
      payload.corte_2_weight = sanitizeNumber(dto.corte_2_weight, 0, 100, 30, 4);
    if (dto.corte_3_weight !== undefined)
      payload.corte_3_weight = sanitizeNumber(dto.corte_3_weight, 0, 100, 40, 4);

    const { data, error } = await supabase
      .from('uni_subjects')
      .update(payload)
      .eq('id', subjectId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return mapSubjectRow(data);
  },

  async deleteSubject(subjectId: string, userId: string): Promise<void> {
    if (!isValidUUID(subjectId) || !isValidUUID(userId)) {
      throw new Error('Identificador inválido');
    }

    const { error } = await supabase
      .from('uni_subjects')
      .delete()
      .eq('id', subjectId)
      .eq('user_id', userId);

    if (error) throw error;
  },

  async fetchTasks(userId: string): Promise<UniTask[]> {
    if (!isValidUUID(userId)) throw new Error('Identificador de usuario inválido');

    const { data, error } = await supabase
      .from('uni_tasks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data ?? []).map(mapTaskRow);
  },

  async createTask(userId: string, dto: CreateTaskDTO): Promise<UniTask> {
    if (!isValidUUID(userId) || !isValidUUID(dto.subject_id)) {
      throw new Error('Identificador inválido');
    }

    const cleanCorte: AcademicCorteId = VALID_CORTES.has(dto.corte)
      ? dto.corte
      : 'corte_1';
    const cleanTaskType: TaskCategoryType = VALID_CATEGORIES.has(dto.task_type)
      ? dto.task_type
      : 'taller';
    const cleanStatus: TaskStatus = VALID_STATUSES.has(dto.status)
      ? dto.status
      : 'pending';
    const cleanPriority: TaskPriority = VALID_PRIORITIES.has(dto.priority)
      ? dto.priority
      : 'medium';

    const maxGrade = sanitizeNumber(dto.max_grade, 1, 100, 5.0, 2);
    const grade = sanitizeNullableNumber(dto.grade, 0, maxGrade, 2);
    const weightPercent = sanitizeNullableNumber(dto.weight_percent, 0, 100, 4);
    const completedAt =
      cleanStatus === 'completed' ? new Date().toISOString() : null;

    const { data, error } = await supabase
      .from('uni_tasks')
      .insert({
        user_id: userId,
        subject_id: dto.subject_id,
        corte: cleanCorte,
        corte_weight_percent: sanitizeNumber(
          dto.corte_weight_percent,
          0.01,
          100,
          30,
          4
        ),
        title: sanitizeText(dto.title, 300) || 'Actividad',
        description: sanitizeText(dto.description, 5000),
        task_type: cleanTaskType,
        status: cleanStatus,
        priority: cleanPriority,
        due_date: sanitizeISODate(dto.due_date),
        completed_at: completedAt,
        grade,
        max_grade: maxGrade,
        weight_percent: weightPercent,
        feedback_notes: sanitizeText(dto.feedback_notes, 3000),
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapTaskRow(data);
  },

  async updateTask(
    taskId: string,
    userId: string,
    dto: UpdateTaskDTO
  ): Promise<UniTask> {
    if (!isValidUUID(taskId) || !isValidUUID(userId)) {
      throw new Error('Identificador inválido');
    }

    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (dto.subject_id !== undefined && isValidUUID(dto.subject_id)) {
      payload.subject_id = dto.subject_id;
    }
    if (dto.corte !== undefined && VALID_CORTES.has(dto.corte)) {
      payload.corte = dto.corte;
    }
    if (dto.corte_weight_percent !== undefined) {
      payload.corte_weight_percent = sanitizeNumber(
        dto.corte_weight_percent,
        0.01,
        100,
        30,
        4
      );
    }
    if (dto.title !== undefined) {
      payload.title = sanitizeText(dto.title, 300) || 'Actividad';
    }
    if (dto.description !== undefined) {
      payload.description = sanitizeText(dto.description, 5000);
    }
    if (dto.task_type !== undefined && VALID_CATEGORIES.has(dto.task_type)) {
      payload.task_type = dto.task_type;
    }
    if (dto.status !== undefined && VALID_STATUSES.has(dto.status)) {
      payload.status = dto.status;
    }
    if (dto.priority !== undefined && VALID_PRIORITIES.has(dto.priority)) {
      payload.priority = dto.priority;
    }
    if (dto.due_date !== undefined) {
      payload.due_date = sanitizeISODate(dto.due_date);
    }
    if (dto.max_grade !== undefined) {
      payload.max_grade = sanitizeNumber(dto.max_grade, 1, 100, 5.0);
    }
    if (dto.grade !== undefined) {
      const maxG = Number(payload.max_grade ?? dto.max_grade ?? 100);
      payload.grade = sanitizeNullableNumber(dto.grade, 0, maxG);
    }
    if (dto.weight_percent !== undefined) {
      payload.weight_percent = sanitizeNullableNumber(
        dto.weight_percent,
        0,
        100,
        4
      );
    }
    if (dto.feedback_notes !== undefined) {
      payload.feedback_notes = sanitizeText(dto.feedback_notes, 3000);
    }

    if (dto.status === 'completed' && dto.completed_at === undefined) {
      payload.completed_at = new Date().toISOString();
    } else if (
      dto.status &&
      dto.status !== 'completed' &&
      dto.completed_at === undefined
    ) {
      payload.completed_at = null;
    } else if (dto.completed_at !== undefined) {
      payload.completed_at = sanitizeISODate(dto.completed_at);
    }

    const { data, error } = await supabase
      .from('uni_tasks')
      .update(payload)
      .eq('id', taskId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return mapTaskRow(data);
  },

  async submitTaskGrade(
    taskId: string,
    userId: string,
    dto: GradeSubmissionDTO
  ): Promise<UniTask> {
    if (!isValidUUID(taskId) || !isValidUUID(userId)) {
      throw new Error('Identificador inválido');
    }

    const maxGrade = sanitizeNumber(dto.max_grade, 1, 100, 5.0, 2);
    const grade = sanitizeNullableNumber(dto.grade, 0, maxGrade, 2);
    const weightPercent = sanitizeNullableNumber(dto.weight_percent, 0, 100, 4);

    const payload: Record<string, unknown> = {
      grade,
      max_grade: maxGrade,
      weight_percent: weightPercent,
      feedback_notes: sanitizeText(dto.feedback_notes, 3000),
      updated_at: new Date().toISOString(),
    };

    if (dto.mark_completed) {
      payload.status = 'completed';
      payload.completed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('uni_tasks')
      .update(payload)
      .eq('id', taskId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return mapTaskRow(data);
  },

  async deleteTask(taskId: string, userId: string): Promise<void> {
    if (!isValidUUID(taskId) || !isValidUUID(userId)) {
      throw new Error('Identificador inválido');
    }

    const { error } = await supabase
      .from('uni_tasks')
      .delete()
      .eq('id', taskId)
      .eq('user_id', userId);

    if (error) throw error;
  },

  /**
   * Restores non-existing semesters, subjects, and tasks from a validated JSON backup
   * without deleting or overwriting current user data (Zero Data Loss protection).
   */
  async restoreFromBackup(
    userId: string,
    rawJson: string
  ): Promise<{ restoredSemesters: number; restoredSubjects: number; restoredTasks: number }> {
    if (!isValidUUID(userId)) throw new Error('Identificador de usuario inválido');

    const parsed = JSON.parse(rawJson) as Partial<AcademicBackupPayload>;
    if (
      !parsed ||
      !Array.isArray(parsed.semesters) ||
      !Array.isArray(parsed.subjects) ||
      !Array.isArray(parsed.tasks)
    ) {
      throw new Error('El archivo de respaldo no tiene un formato válido de Vértice Académico.');
    }

    const existingSemesters = await this.fetchSemesters(userId);
    const existingSubjects = await this.fetchSubjects(userId, existingSemesters[0]);
    const existingTasks = await this.fetchTasks(userId);

    const semesterIdMap = new Map<string, string>();
    let restoredSemesters = 0;

    for (const bSem of parsed.semesters) {
      const match = existingSemesters.find(
        (s) =>
          s.id === bSem.id ||
          s.name.toLowerCase() === sanitizeText(bSem.name, 120).toLowerCase()
      );
      if (match) {
        semesterIdMap.set(bSem.id, match.id);
      } else {
        const created = await this.createSemester(userId, {
          name: bSem.name,
          number: bSem.number,
          period: bSem.period,
          is_current: false,
        });
        semesterIdMap.set(bSem.id, created.id);
        restoredSemesters += 1;
      }
    }

    const subjectIdMap = new Map<string, string>();
    let restoredSubjects = 0;

    for (const bSub of parsed.subjects) {
      const targetSemId =
        (bSub.semester_id && semesterIdMap.get(bSub.semester_id)) ||
        existingSemesters[0]?.id ||
        null;

      const match = existingSubjects.find(
        (s) =>
          s.id === bSub.id ||
          (s.name.toLowerCase() === sanitizeText(bSub.name, 200).toLowerCase() &&
            s.semester_id === targetSemId)
      );

      if (match) {
        subjectIdMap.set(bSub.id, match.id);
      } else {
        const created = await this.createSubject(userId, {
          semester_id: targetSemId,
          name: bSub.name,
          code: bSub.code,
          professor: bSub.professor,
          credits: bSub.credits,
          semester: bSub.semester,
          color_tag: bSub.color_tag,
          target_grade: bSub.target_grade,
          corte_1_weight: bSub.corte_1_weight,
          corte_2_weight: bSub.corte_2_weight,
          corte_3_weight: bSub.corte_3_weight,
        });
        subjectIdMap.set(bSub.id, created.id);
        restoredSubjects += 1;
      }
    }

    let restoredTasks = 0;
    for (const bTask of parsed.tasks) {
      const targetSubId = subjectIdMap.get(bTask.subject_id);
      if (!targetSubId) continue;

      const match = existingTasks.find(
        (t) =>
          t.id === bTask.id ||
          (t.subject_id === targetSubId &&
            t.corte === bTask.corte &&
            t.title.toLowerCase() === sanitizeText(bTask.title, 300).toLowerCase())
      );

      if (!match) {
        await this.createTask(userId, {
          subject_id: targetSubId,
          corte: bTask.corte,
          corte_weight_percent: bTask.corte_weight_percent,
          title: bTask.title,
          description: bTask.description,
          task_type: bTask.task_type,
          status: bTask.status,
          priority: bTask.priority,
          due_date: bTask.due_date,
          grade: bTask.grade,
          max_grade: bTask.max_grade,
          weight_percent: bTask.weight_percent,
          feedback_notes: bTask.feedback_notes,
        });
        restoredTasks += 1;
      }
    }

    return { restoredSemesters, restoredSubjects, restoredTasks };
  },
};
