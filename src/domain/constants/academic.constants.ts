import {
  AcademicCorteId,
  TaskCategoryType,
  TaskPriority,
  TaskStatus,
  UniSubject,
} from '@/core/types/database.types';

export interface CorteMeta {
  id: AcademicCorteId;
  label: string;
  shortLabel: string;
  totalLabel: string;
  defaultWeightPercent: number;
}

export const ACADEMIC_CORTES: Record<AcademicCorteId, CorteMeta> = {
  corte_1: {
    id: 'corte_1',
    label: 'PRIMER CORTE',
    shortLabel: '1er Corte',
    totalLabel: 'Total PRIMER CORTE',
    defaultWeightPercent: 30,
  },
  corte_2: {
    id: 'corte_2',
    label: 'SEGUNDO CORTE',
    shortLabel: '2do Corte',
    totalLabel: 'Total SEGUNDO CORTE',
    defaultWeightPercent: 30,
  },
  corte_3: {
    id: 'corte_3',
    label: 'TERCER CORTE',
    shortLabel: '3er Corte',
    totalLabel: 'Total TERCER CORTE',
    defaultWeightPercent: 40,
  },
};

export const ACADEMIC_CORTE_LIST: CorteMeta[] = Object.values(ACADEMIC_CORTES);

/**
 * Returns the configured weight percentage of a specific Corte for a given Subject,
 * falling back to the default (30%, 30%, 40%) if not defined.
 */
export function getSubjectCorteWeight(
  subject: UniSubject | undefined | null,
  corteId: AcademicCorteId
): number {
  if (!subject) {
    return ACADEMIC_CORTES[corteId]?.defaultWeightPercent ?? 30;
  }
  switch (corteId) {
    case 'corte_1':
      return Number(subject.corte_1_weight ?? 30);
    case 'corte_2':
      return Number(subject.corte_2_weight ?? 30);
    case 'corte_3':
      return Number(subject.corte_3_weight ?? 40);
    default:
      return 30;
  }
}

export interface CategoryMeta {
  id: TaskCategoryType;
  label: string;
  shortLabel: string;
  kindLabel: string;
  description: string;
  defaultWeightHint: number;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

export const TASK_CATEGORIES: Record<TaskCategoryType, CategoryMeta> = {
  parcial: {
    id: 'parcial',
    label: 'Parcial / Examen',
    shortLabel: 'Parcial',
    kindLabel: 'EVALUACIÓN',
    description: 'Evaluación formal de corte o examen parcial',
    defaultWeightHint: 50,
    badgeBg: 'bg-[#FF6B4A]/12',
    badgeText: 'text-[#FF6B4A]',
    badgeBorder: 'border-[#FF6B4A]/30',
  },
  quiz: {
    id: 'quiz',
    label: 'Quiz / Cuestionario',
    shortLabel: 'Quiz',
    kindLabel: 'CUESTIONARIO',
    description: 'Control corto o cuestionario evaluativo del corte',
    defaultWeightHint: 25,
    badgeBg: 'bg-[#5A6068]/12',
    badgeText: 'text-[#5A6068]',
    badgeBorder: 'border-[#5A6068]/25',
  },
  trabajo_final: {
    id: 'trabajo_final',
    label: 'Trabajo Final / Entregable',
    shortLabel: 'Trabajo Final',
    kindLabel: 'ENTREGABLE',
    description: 'Entrega integradora, trabajo de corte o evaluación final',
    defaultWeightHint: 40,
    badgeBg: 'bg-[#2B2D31]/10',
    badgeText: 'text-[#2B2D31]',
    badgeBorder: 'border-[#2B2D31]/25',
  },
  proyecto: {
    id: 'proyecto',
    label: 'Proyecto Aplicado',
    shortLabel: 'Proyecto',
    kindLabel: 'PROYECTO',
    description: 'Desarrollo práctico o investigación de curso',
    defaultWeightHint: 30,
    badgeBg: 'bg-[#FF6B4A]/10',
    badgeText: 'text-[#D94E2F]',
    badgeBorder: 'border-[#FF6B4A]/25',
  },
  taller: {
    id: 'taller',
    label: 'Taller / Tarea',
    shortLabel: 'Taller',
    kindLabel: 'TAREA',
    description: 'Ejercicios prácticos, guías o entregables del corte',
    defaultWeightHint: 15,
    badgeBg: 'bg-[#F7F7F5]',
    badgeText: 'text-[#2B2D31]',
    badgeBorder: 'border-[#D8DADD]',
  },
  laboratorio: {
    id: 'laboratorio',
    label: 'Laboratorio / Práctica',
    shortLabel: 'Laboratorio',
    kindLabel: 'PRÁCTICA',
    description: 'Práctica experimental o sesión técnica evaluable',
    defaultWeightHint: 20,
    badgeBg: 'bg-[#5A6068]/10',
    badgeText: 'text-[#2B2D31]',
    badgeBorder: 'border-[#D8DADD]',
  },
  exposicion: {
    id: 'exposicion',
    label: 'Exposición / Coevaluación',
    shortLabel: 'Exposición',
    kindLabel: 'SUSTENTACIÓN',
    description: 'Presentación oral, sustentación o coevaluación',
    defaultWeightHint: 15,
    badgeBg: 'bg-[#2B2D31]/8',
    badgeText: 'text-[#2B2D31]',
    badgeBorder: 'border-[#D8DADD]',
  },
  otro: {
    id: 'otro',
    label: 'Autoevaluación / Otra',
    shortLabel: 'Otra Actividad',
    kindLabel: 'ACTIVIDAD',
    description: 'Autoevaluación, participación o actividad complementaria',
    defaultWeightHint: 10,
    badgeBg: 'bg-[#F7F7F5]',
    badgeText: 'text-[#5A6068]',
    badgeBorder: 'border-[#D8DADD]',
  },
};

export const TASK_CATEGORY_LIST: CategoryMeta[] = Object.values(TASK_CATEGORIES);

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; dotColor: string; chipStyle: string }
> = {
  pending: {
    label: 'Pendiente',
    dotColor: '#FF6B4A',
    chipStyle: 'bg-[#FF6B4A]/10 text-[#FF6B4A] border-[#FF6B4A]/25',
  },
  in_progress: {
    label: 'En Curso',
    dotColor: '#5A6068',
    chipStyle: 'bg-[#5A6068]/12 text-[#2B2D31] border-[#5A6068]/30',
  },
  completed: {
    label: 'Cumplida',
    dotColor: '#059669',
    chipStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; dotColor: string; badgeStyle: string }
> = {
  low: {
    label: 'Baja',
    dotColor: '#5A6068',
    badgeStyle: 'bg-[#F7F7F5] text-[#5A6068] border-[#D8DADD]',
  },
  medium: {
    label: 'Media',
    dotColor: '#2B2D31',
    badgeStyle: 'bg-[#D8DADD]/45 text-[#2B2D31] border-[#D8DADD]',
  },
  high: {
    label: 'Alta',
    dotColor: '#FF6B4A',
    badgeStyle: 'bg-[#FF6B4A]/12 text-[#FF6B4A] border-[#FF6B4A]/30',
  },
  urgent: {
    label: 'Urgente',
    dotColor: '#D94E2F',
    badgeStyle: 'bg-[#FF6B4A] text-white border-[#FF6B4A]',
  },
};

/**
 * Curated architectural accent tags aligned with the brand palette
 */
export const SUBJECT_COLOR_TAGS = [
  { hex: '#FF6B4A', name: 'Coral Vibrante' },
  { hex: '#2B2D31', name: 'Carbón Profundo' },
  { hex: '#5A6068', name: 'Gris Acero' },
  { hex: '#D94E2F', name: 'Terracota Oscuro' },
  { hex: '#3E4C59', name: 'Pizarra Nórdica' },
  { hex: '#1F7A68', name: 'Verde Salvia' },
];
