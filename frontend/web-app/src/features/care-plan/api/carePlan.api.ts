import { httpClient } from "@/shared";

export type CareGoal = "REDUCE_STRESS" | "IMPROVE_SLEEP" | "MANAGE_ANXIETY" | "BUILD_BALANCE";
export interface CareActivity {
  id: string;
  activityCode: string;
  title: string;
  shortDescription: string;
  instructions: string;
  evidenceSourceTitle: string | null;
  evidenceSourceUrl: string | null;
  evidenceSection: string | null;
  evidenceNote: string | null;
  estimatedMinutes: number;
  targetPerWeek: number;
  completedThisWeek: number;
  completedToday: boolean;
}
export interface CarePlan {
  id: string;
  title: string;
  goal: CareGoal;
  status: "ACTIVE" | "PAUSED" | "ARCHIVED";
  templateCode: string | null;
  templateVersion: string | null;
  sourceTitle: string | null;
  sourceUrl: string | null;
  weekStartedOn: string;
  completedThisWeek: number;
  targetThisWeek: number;
  activities: CareActivity[];
  updatedAt: string;
}
export interface CareActivityInput { activityCode: string; title: string; targetPerWeek: number }
export interface CarePlanTemplateActivity extends CareActivityInput {
  shortDescription: string;
  instructions: string;
  estimatedMinutes: number;
  evidenceSourceTitle: string;
  evidenceSourceUrl: string;
  evidenceSection: string;
  evidenceNote: string;
}
export interface CarePlanTemplate {
  templateCode: string;
  templateVersion: string;
  goal: CareGoal;
  title: string;
  description: string;
  activities: CarePlanTemplateActivity[];
  sourceTitle: string;
  sourceUrl: string;
  implementationSourceUrl: string;
  limitation: string;
}
export interface CarePlanRecommendation {
  templateCode: string;
  reasonCode: string;
  message: string;
  observedValue: number;
  unit: string;
  benchmarkPolicyKey: string;
  benchmarkPolicyVersion: string;
  benchmarkSourceUrl: string;
  reasons: string[];
}

export const carePlanApi = {
  async list() { const { data } = await httpClient.get<CarePlan[]>("/api/v1/self-care-plans"); return data; },
  async get(planId: string) { const { data } = await httpClient.get<CarePlan>(`/api/v1/self-care-plans/${planId}`); return data; },
  async templates() { const { data } = await httpClient.get<CarePlanTemplate[]>("/api/v1/self-care-plans/templates"); return data; },
  async recommendations() { const { data } = await httpClient.get<CarePlanRecommendation[]>("/api/v1/self-care-plans/recommendations"); return data; },
  async applyTemplate(templateCode: string) {
    const { data } = await httpClient.post<CarePlan>(`/api/v1/self-care-plans/templates/${templateCode}:apply`); return data;
  },
  async status(planId: string, status: CarePlan["status"]) {
    const { data } = await httpClient.patch<CarePlan>(`/api/v1/self-care-plans/${planId}/status`, { status }); return data;
  },
  async complete(planId: string, activityId: string, completedOn: string) {
    const { data } = await httpClient.post<CarePlan>(`/api/v1/self-care-plans/${planId}/activities/${activityId}/completions`, { completedOn }); return data;
  },
  async undo(planId: string, activityId: string, completedOn: string) {
    const { data } = await httpClient.delete<CarePlan>(`/api/v1/self-care-plans/${planId}/activities/${activityId}/completions/${completedOn}`); return data;
  },
};
