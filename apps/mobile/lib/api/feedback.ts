/**
 * Feedback API functions — maps to POST /feedback.
 */

import { apiFetch } from "../api-client";

export interface SubmitFeedbackParams {
  message: string;
  screenContext?: string;
  appVersion?: string;
  platform?: string;
}

export interface FeedbackResponse {
  id: string;
  createdAt: string;
}

/** POST /feedback — submit user feedback */
export function submitFeedback(
  params: SubmitFeedbackParams
): Promise<FeedbackResponse> {
  return apiFetch<FeedbackResponse>("/feedback", {
    method: "POST",
    body: params,
  });
}
