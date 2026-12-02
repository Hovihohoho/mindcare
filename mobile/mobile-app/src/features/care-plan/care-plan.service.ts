import { apiRequest } from '@/services/api/api.client';

export type CareGoal = 'REDUCE_STRESS' | 'IMPROVE_SLEEP' | 'MANAGE_ANXIETY' | 'BUILD_BALANCE';
export type CareActivity = { id: string; activityCode: string; title: string; shortDescription: string; instructions: string; evidenceSourceTitle: string | null; evidenceSourceUrl: string | null; evidenceSection: string | null; evidenceNote: string | null; targetPerWeek: number; completedThisWeek: number; completedToday: boolean };
export type CarePlan = { id: string; title: string; goal: CareGoal; status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED'; templateCode: string | null; templateVersion: string | null; sourceTitle: string | null; sourceUrl: string | null; weekStartedOn: string; completedThisWeek: number; targetThisWeek: number; activities: CareActivity[]; updatedAt: string };
export type CarePlanTemplate = { templateCode: string; templateVersion: string; goal: CareGoal; title: string; description: string; activities: CarePlanTemplateActivity[]; sourceTitle: string; sourceUrl: string; implementationSourceUrl: string; limitation: string };
export type CarePlanTemplateActivity = { activityCode: string; title: string; shortDescription: string; instructions: string; targetPerWeek: number; evidenceSourceTitle: string; evidenceSourceUrl: string; evidenceSection: string; evidenceNote: string };
export type CarePlanRecommendation = { templateCode: string; message: string; benchmarkSourceUrl: string };

export const carePlanService = {
  list(token: string) { return apiRequest<CarePlan[]>('/api/v1/self-care-plans', { token, responseType: 'raw' }); },
  get(token: string, planId: string) { return apiRequest<CarePlan>(`/api/v1/self-care-plans/${planId}`, { token, responseType: 'raw' }); },
  templates(token: string) { return apiRequest<CarePlanTemplate[]>('/api/v1/self-care-plans/templates', { token, responseType: 'raw' }); },
  recommendations(token: string) { return apiRequest<CarePlanRecommendation[]>('/api/v1/self-care-plans/recommendations', { token, responseType: 'raw' }); },
  applyTemplate(token: string, templateCode: string) { return apiRequest<CarePlan>(`/api/v1/self-care-plans/templates/${templateCode}:apply`, { method: 'POST', responseType: 'raw', token }); },
  status(token: string, planId: string, status: CarePlan['status']) { return apiRequest<CarePlan>(`/api/v1/self-care-plans/${planId}/status`, { body: { status }, method: 'PATCH', responseType: 'raw', token }); },
  complete(token: string, planId: string, activityId: string, completedOn: string) { return apiRequest<CarePlan>(`/api/v1/self-care-plans/${planId}/activities/${activityId}/completions`, { body: { completedOn }, method: 'POST', responseType: 'raw', token }); },
  undo(token: string, planId: string, activityId: string, completedOn: string) { return apiRequest<CarePlan>(`/api/v1/self-care-plans/${planId}/activities/${activityId}/completions/${completedOn}`, { method: 'DELETE', responseType: 'raw', token }); },
};
