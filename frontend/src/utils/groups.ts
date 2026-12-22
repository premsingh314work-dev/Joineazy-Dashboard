import type { Group } from '../types';

export function normalizeGroup(group: Group): Group {
  return {
    ...group,
    scope: group.scope ?? 'course',
  };
}

export function getReusableGroupsForCourse(groups: Group[], courseId: string): Group[] {
  return groups
    .map(normalizeGroup)
    .filter((group) => group.courseId === courseId && group.scope === 'course');
}

export function getStudentReusableGroup(
  groups: Group[],
  studentId: string,
  courseId: string
): Group | null {
  return (
    getReusableGroupsForCourse(groups, courseId).find((group) =>
      group.memberIds.includes(studentId)
    ) ?? null
  );
}

export function getStudentAssignmentGroup(
  groups: Group[],
  studentId: string,
  assignmentId: string
): Group | null {
  return (
    groups
      .map(normalizeGroup)
      .find(
        (group) =>
          group.scope === 'assignment' &&
          group.assignmentId === assignmentId &&
          group.memberIds.includes(studentId)
      ) ?? null
  );
}

/**
 * Resolves which group applies to a student for a specific group assignment:
 * assignment-only group takes precedence over the course's reusable group.
 */
export function getResolvedGroup(
  groups: Group[],
  studentId: string,
  courseId: string,
  assignmentId: string
): Group | null {
  return (
    getStudentAssignmentGroup(groups, studentId, assignmentId) ??
    getStudentReusableGroup(groups, studentId, courseId)
  );
}

export interface EffectiveGroupEntry {
  group: Group;
  effectiveMemberIds: string[];
}

/**
 * Returns the groups that apply to a group assignment:
 * - all assignment-only groups for that assignment
 * - reusable groups in the course that still have >= 1 member not in an assignment-only group
 */
export function getAssignmentGroupsWithEffectiveMembers(
  groups: Group[],
  courseId: string,
  assignmentId: string
): EffectiveGroupEntry[] {
  const normalized = groups.map(normalizeGroup).filter((g) => g.courseId === courseId);
  const assignmentOnly = normalized.filter(
    (g) => g.scope === 'assignment' && g.assignmentId === assignmentId
  );

  const overriddenStudentIds = new Set<string>();
  for (const group of assignmentOnly) {
    for (const memberId of group.memberIds) {
      overriddenStudentIds.add(memberId);
    }
  }

  const reusable = normalized.filter((g) => g.scope === 'course');
  const entries: EffectiveGroupEntry[] = assignmentOnly.map((group) => ({
    group,
    effectiveMemberIds: [...group.memberIds],
  }));

  for (const group of reusable) {
    const remainingMembers = group.memberIds.filter((id) => !overriddenStudentIds.has(id));
    if (remainingMembers.length > 0) {
      entries.push({ group, effectiveMemberIds: remainingMembers });
    }
  }

  return entries;
}
