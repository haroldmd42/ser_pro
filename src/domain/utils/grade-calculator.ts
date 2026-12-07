import {
  AcademicCorteId,
  CorteAnalytics,
  CorteTaskBreakdownItem,
  SubjectGradeAnalytics,
  TaskCategoryType,
  UniSubject,
  UniTask,
} from '@/core/types/database.types';
import {
  ACADEMIC_CORTE_LIST,
  getSubjectCorteWeight,
  TASK_CATEGORY_LIST,
} from '@/domain/constants/academic.constants';

/**
 * Normalizes a task's grade to the student's configured grading scale (default 5.0).
 */
export function normalizeTaskGrade(
  task: UniTask,
  gradingScale: number = 5.0
): number | null {
  if (task.grade === null || task.grade === undefined) {
    return null;
  }
  const max = task.max_grade > 0 ? task.max_grade : gradingScale;
  const normalized = (Number(task.grade) / max) * gradingScale;
  return Math.round(normalized * 100) / 100;
}

/**
 * Computes comprehensive academic analytics for a single subject, using the
 * subject's custom Corte weights (corte_1_weight, corte_2_weight, corte_3_weight).
 */
export function calculateSubjectAnalytics(
  subject: UniSubject,
  tasks: UniTask[],
  gradingScale: number = 5.0,
  passingGrade: number = 3.0
): SubjectGradeAnalytics {
  const subjectTasks = tasks.filter((t) => t.subject_id === subject.id);

  // 1. Initialize Category buckets
  const byCategory = {} as SubjectGradeAnalytics['byCategory'];
  for (const cat of TASK_CATEGORY_LIST) {
    byCategory[cat.id] = {
      total: 0,
      completed: 0,
      graded: 0,
      average: null,
      tasks: [],
    };
  }

  let completedTasks = 0;
  let gradedTasksCount = 0;
  let simpleSum = 0;

  for (const task of subjectTasks) {
    const catBucket = byCategory[task.task_type] ?? byCategory.otro;
    catBucket.total += 1;
    catBucket.tasks.push(task);

    if (task.status === 'completed') {
      completedTasks += 1;
      catBucket.completed += 1;
    }

    const normalized = normalizeTaskGrade(task, gradingScale);
    if (normalized !== null) {
      gradedTasksCount += 1;
      catBucket.graded += 1;
      simpleSum += normalized;
    }
  }

  // Compute per-category averages
  (Object.keys(byCategory) as TaskCategoryType[]).forEach((catKey) => {
    const bucket = byCategory[catKey];
    const gradedInCat = bucket.tasks
      .map((t) => normalizeTaskGrade(t, gradingScale))
      .filter((g): g is number => g !== null);

    if (gradedInCat.length > 0) {
      const sum = gradedInCat.reduce((acc, val) => acc + val, 0);
      bucket.average = Math.round((sum / gradedInCat.length) * 100) / 100;
    }
  });

  // 2. Compute Corte Analytics using the Subject's configured weights
  const byCorte = {} as Record<AcademicCorteId, CorteAnalytics>;
  let totalCourseGrade = 0;
  let evaluatedCourseWeightPercent = 0;
  let allocatedCourseWeightPercent = 0;
  let weightedEvaluatedGradeSum = 0;

  const rawCortesWeightSum = ACADEMIC_CORTE_LIST.reduce(
    (sum, c) => sum + getSubjectCorteWeight(subject, c.id),
    0
  );
  const totalConfiguredCortesWeight = rawCortesWeightSum;
  // Normalize 33.33 + 33.33 + 33.33 = 99.99% (or 100.01%) to exact 100% so repeating thirds match university platforms
  const corteWeightNormFactor =
    rawCortesWeightSum >= 99.9 &&
    rawCortesWeightSum <= 100.1 &&
    rawCortesWeightSum !== 100
      ? 100 / rawCortesWeightSum
      : 1;

  for (const corteMeta of ACADEMIC_CORTE_LIST) {
    const corteId = corteMeta.id;
    const corteWeight = getSubjectCorteWeight(subject, corteId);
    const calcCorteWeight = corteWeight * corteWeightNormFactor;

    const tasksInCorte = subjectTasks.filter(
      (t) => (t.corte || 'corte_1') === corteId
    );

    const explicitWeights = tasksInCorte.map((t) =>
      t.weight_percent !== null && t.weight_percent !== undefined
        ? Number(t.weight_percent)
        : 0
    );
    const configuredWeightSum = explicitWeights.reduce((a, b) => a + b, 0);
    const tasksWithoutExplicitWeight = tasksInCorte.filter(
      (t) =>
        t.weight_percent === null ||
        t.weight_percent === undefined ||
        Number(t.weight_percent) === 0
    ).length;

    // Distribute remaining percentage (up to 100%) equally among unweighted tasks in this corte
    const remainingCortePool = Math.max(0, 100 - configuredWeightSum);
    const defaultUnweightedShare =
      tasksWithoutExplicitWeight > 0
        ? remainingCortePool / tasksWithoutExplicitWeight
        : 0;

    // Normalize repeating decimals like 33.33 + 33.33 + 33.33 = 99.99% or 66.67 + 33.33 = 100.00%
    const taskWeightNormFactor =
      tasksWithoutExplicitWeight === 0 &&
      configuredWeightSum >= 99.9 &&
      configuredWeightSum <= 100.1 &&
      configuredWeightSum !== 100
        ? 100 / configuredWeightSum
        : 1;

    let corteTotalGrade = 0;
    let corteEvaluatedWeightSum = 0;
    let corteEvaluatedWeightedGradeSum = 0;
    let corteCompletedCount = 0;
    let corteGradedCount = 0;

    const items: CorteTaskBreakdownItem[] = tasksInCorte.map((task) => {
      if (task.status === 'completed') {
        corteCompletedCount += 1;
      }

      const rawWeight =
        task.weight_percent !== null &&
        task.weight_percent !== undefined &&
        Number(task.weight_percent) > 0
          ? Number(task.weight_percent)
          : defaultUnweightedShare;

      const effectiveWeightInCorte = Math.round(rawWeight * 100) / 100;
      const calcWeightInCorte = rawWeight * taskWeightNormFactor;
      const normalizedGrade = normalizeTaskGrade(task, gradingScale);

      // Course-level weight of this task based on the subject's configured corteWeight
      const taskCourseWeight = (calcWeightInCorte * calcCorteWeight) / 100;
      allocatedCourseWeightPercent += taskCourseWeight;

      let achievedPercent: number | null = null;
      let pointsInCorte = 0;
      let courseContributionPercent = 0;

      if (normalizedGrade !== null) {
        corteGradedCount += 1;
        achievedPercent =
          Math.round((normalizedGrade / gradingScale) * 10000) / 100;
        pointsInCorte = (normalizedGrade * calcWeightInCorte) / 100;
        corteTotalGrade += pointsInCorte;

        corteEvaluatedWeightSum += calcWeightInCorte;
        corteEvaluatedWeightedGradeSum += normalizedGrade * calcWeightInCorte;

        evaluatedCourseWeightPercent += taskCourseWeight;
        weightedEvaluatedGradeSum += normalizedGrade * taskCourseWeight;

        courseContributionPercent =
          Math.round(
            (((normalizedGrade / gradingScale) * 100 * taskCourseWeight) /
              100) *
              100
          ) / 100;
      }

      return {
        task,
        effectiveWeightInCorte,
        normalizedGrade,
        achievedPercent,
        courseContributionPercent,
        pointsInCorte: Math.round(pointsInCorte * 100) / 100,
      };
    });

    const roundedCorteTotalGrade = Math.round(corteTotalGrade * 100) / 100;
    const corteAchievedPercent =
      Math.round((corteTotalGrade / gradingScale) * 10000) / 100;
    const coursePointsContributed =
      Math.round(((corteTotalGrade * calcCorteWeight) / 100) * 100) / 100;

    totalCourseGrade += (corteTotalGrade * calcCorteWeight) / 100;

    const corteEvaluatedAverage =
      corteEvaluatedWeightSum > 0
        ? Math.round(
            (corteEvaluatedWeightedGradeSum / corteEvaluatedWeightSum) * 100
          ) / 100
        : null;

    byCorte[corteId] = {
      corteId,
      label: corteMeta.label,
      shortLabel: corteMeta.shortLabel,
      corteWeightPercent: corteWeight,
      totalTasks: tasksInCorte.length,
      completedTasks: corteCompletedCount,
      gradedTasks: corteGradedCount,
      configuredWeightSum: Math.round(configuredWeightSum * 100) / 100,
      corteTotalGrade: roundedCorteTotalGrade,
      corteEvaluatedAverage,
      corteAchievedPercent,
      coursePointsContributed,
      items,
    };
  }

  const roundedTotalCourseGrade = Math.round(totalCourseGrade * 100) / 100;
  const totalCoursePercent =
    Math.round((roundedTotalCourseGrade / gradingScale) * 10000) / 100;

  const simpleAverage =
    gradedTasksCount > 0
      ? Math.round((simpleSum / gradedTasksCount) * 100) / 100
      : null;

  const weightedAverage =
    evaluatedCourseWeightPercent > 0
      ? Math.round(
          (weightedEvaluatedGradeSum / evaluatedCourseWeightPercent) * 100
        ) / 100
      : null;

  const approximateAverage =
    gradedTasksCount > 0 ? weightedAverage ?? simpleAverage : null;

  // Projections for remaining course weight
  let requiredGradeToPass: number | null = null;
  let requiredGradeForTarget: number | null = null;

  if (
    evaluatedCourseWeightPercent > 0 &&
    evaluatedCourseWeightPercent < 100
  ) {
    const remainingFraction = (100 - evaluatedCourseWeightPercent) / 100;
    const neededPass =
      (passingGrade - roundedTotalCourseGrade) / remainingFraction;
    requiredGradeToPass = Math.max(0, Math.round(neededPass * 100) / 100);

    const target = subject.target_grade || passingGrade;
    const neededTarget =
      (target - roundedTotalCourseGrade) / remainingFraction;
    requiredGradeForTarget = Math.max(0, Math.round(neededTarget * 100) / 100);
  }

  return {
    subjectId: subject.id,
    totalTasks: subjectTasks.length,
    completedTasks,
    pendingTasks: subjectTasks.length - completedTasks,
    gradedTasksCount,
    approximateAverage,
    simpleAverage,
    weightedAverage,
    totalCourseGrade: roundedTotalCourseGrade,
    totalCoursePercent,
    totalConfiguredCortesWeight:
      Math.round(totalConfiguredCortesWeight * 100) / 100,
    accruedWeightedPoints: roundedTotalCourseGrade,
    evaluatedWeightPercent:
      Math.round(evaluatedCourseWeightPercent * 100) / 100,
    allocatedWeightPercent:
      Math.round(allocatedCourseWeightPercent * 100) / 100,
    requiredGradeToPass,
    requiredGradeForTarget,
    byCorte,
    byCategory,
  };
}

/**
 * Calculates the global semester GPA weighted by subject credits.
 */
export function calculateGlobalGPA(
  subjects: UniSubject[],
  analyticsMap: Record<string, SubjectGradeAnalytics>
): {
  globalAverage: number | null;
  creditWeightedAverage: number | null;
  evaluatedSubjectsCount: number;
  totalCredits: number;
} {
  let weightedSum = 0;
  let evaluatedCredits = 0;
  let simpleSubjectSum = 0;
  let evaluatedSubjectsCount = 0;
  let totalCredits = 0;

  for (const subject of subjects) {
    const credits = Number(subject.credits) || 0;
    totalCredits += credits;

    const stats = analyticsMap[subject.id];
    if (stats && stats.approximateAverage !== null) {
      evaluatedSubjectsCount += 1;
      simpleSubjectSum += stats.approximateAverage;
      const effectiveCredits = credits > 0 ? credits : 1;
      weightedSum += stats.approximateAverage * effectiveCredits;
      evaluatedCredits += effectiveCredits;
    }
  }

  const globalAverage =
    evaluatedSubjectsCount > 0
      ? Math.round((simpleSubjectSum / evaluatedSubjectsCount) * 100) / 100
      : null;

  const creditWeightedAverage =
    evaluatedCredits > 0
      ? Math.round((weightedSum / evaluatedCredits) * 100) / 100
      : null;

  return {
    globalAverage,
    creditWeightedAverage,
    evaluatedSubjectsCount,
    totalCredits,
  };
}
