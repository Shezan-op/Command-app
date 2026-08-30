import { db } from '@/db/db';
import type { Task, Mission, WorkSession } from '@/types';

export interface NextActionRecommendation {
  type: 'active_session' | 'today_mission' | 'project_task' | 'general_task';
  id: string; // taskId, missionId, or sessionId
  title: string;
  nextPhysicalAction: string;
  projectName: string;
  projectId?: string;
  estimatedMinutes: number;
  priorityLabel: string;
  reason: string;
  rawTask?: Task;
  rawMission?: Mission;
  rawSession?: WorkSession;
}

export async function getSmartNextAction(skippedIds?: Set<string>): Promise<NextActionRecommendation | null> {
  const isSkipped = (id: string) => skippedIds && skippedIds.has(id);
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Check for an active running or paused WorkSession
  const activeSessions = await db.workSessions
    .filter((s) => !s.isCompleted && !isSkipped(s.id))
    .reverse()
    .sortBy('startedAt');

  if (activeSessions.length > 0) {
    const session = activeSessions[0];
    return {
      type: 'active_session',
      id: session.id,
      title: session.taskTitle,
      nextPhysicalAction: session.nextPhysicalAction || session.taskTitle,
      projectName: session.projectName || 'Active Mission',
      projectId: session.projectId,
      estimatedMinutes: session.targetDurationMinutes || 25,
      priorityLabel: 'ACTIVE WORK IN PROGRESS',
      reason: session.isPaused ? 'Resuming paused work session' : 'Currently in progress',
      rawSession: session,
    };
  }

  // 2. Check today's missions in order (0, 1, 2)
  const todayMissions = await db.missions
    .where('dateStr')
    .equals(todayStr)
    .sortBy('order');

  const actionableMission = todayMissions.find(
    (m) => m.status !== 'done' && m.status !== 'blocked' && m.status !== 'parked' && !isSkipped(m.id)
  );

  if (actionableMission) {
    let projectName = "Today's Mission";
    if (actionableMission.projectId) {
      const proj = await db.projects.get(actionableMission.projectId);
      if (proj && proj.currentPhase !== 'dead' && !proj.isArchived) {
        projectName = proj.name;
      }
    }

    return {
      type: 'today_mission',
      id: actionableMission.id,
      title: actionableMission.title,
      nextPhysicalAction: actionableMission.nextPhysicalAction || actionableMission.title,
      projectName,
      projectId: actionableMission.projectId,
      estimatedMinutes: actionableMission.estimatedMinutes || 25,
      priorityLabel: `TODAY'S MISSION #${actionableMission.order + 1}`,
      reason: "Selected as today's highest priority uncompleted mission",
      rawMission: actionableMission,
    };
  }

  // 3. Check active projects for actionable next physical steps
  const activeProjects = await db.projects
    .filter((p) => p.currentPhase === 'active' && !p.isArchived)
    .toArray();

  for (const project of activeProjects) {
    // Find project tasks
    const projectTasks = await db.tasks
      .where('projectId')
      .equals(project.id)
      .sortBy('order');

    const actionableTask = projectTasks.find(
      (t) => t.status !== 'done' && t.status !== 'blocked' && t.status !== 'parked' && !isSkipped(t.id)
    );

    if (actionableTask) {
      return {
        type: 'project_task',
        id: actionableTask.id,
        title: actionableTask.title,
        nextPhysicalAction: actionableTask.nextPhysicalAction || actionableTask.title,
        projectName: project.name,
        projectId: project.id,
        estimatedMinutes: actionableTask.estimatedMinutes || 25,
        priorityLabel: 'ACTIVE PROJECT NEXT MOVE',
        reason: `Next actionable step in ${project.name}`,
        rawTask: actionableTask,
      };
    }

    // If project itself has a nextPhysicalAction defined
    if (project.nextPhysicalAction && project.nextPhysicalAction.trim() && !isSkipped(project.id)) {
      return {
        type: 'project_task',
        id: project.id,
        title: `${project.name}: Next Action`,
        nextPhysicalAction: project.nextPhysicalAction,
        projectName: project.name,
        projectId: project.id,
        estimatedMinutes: 25,
        priorityLabel: 'PROJECT CORE ACTION',
        reason: `Defined milestone action for ${project.name}`,
      };
    }
  }

  // 4. Check any remaining actionable tasks in backlog (sorted by priority and creation date)
  const allTasks = await db.tasks.toArray();
  const deadOrArchivedProjects = new Set(
    (await db.projects.filter((p) => p.currentPhase === 'dead' || Boolean(p.isArchived)).toArray()).map((p) => p.id)
  );

  const actionableTasks = allTasks.filter(
    (t) =>
      t.status !== 'done' &&
      t.status !== 'blocked' &&
      t.status !== 'parked' &&
      !isSkipped(t.id) &&
      (!t.projectId || !deadOrArchivedProjects.has(t.projectId))
  );

  if (actionableTasks.length > 0) {
    // Sort by priority (1 is highest), then by createdAt (oldest first)
    actionableTasks.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    const chosenTask = actionableTasks[0];
    let projectName = 'General Backlog';
    if (chosenTask.projectId) {
      const proj = await db.projects.get(chosenTask.projectId);
      if (proj && proj.currentPhase !== 'dead' && !proj.isArchived) {
        projectName = proj.name;
      }
    }

    return {
      type: 'general_task',
      id: chosenTask.id,
      title: chosenTask.title,
      nextPhysicalAction: chosenTask.nextPhysicalAction || chosenTask.title,
      projectName,
      projectId: chosenTask.projectId,
      estimatedMinutes: chosenTask.estimatedMinutes || 25,
      priorityLabel: 'PRIORITY BACKLOG TASK',
      reason: 'Highest priority actionable task in your backlog',
      rawTask: chosenTask,
    };
  }

  return null;
}
