/**
 * Feedback mutation hook — POST /feedback.
 *
 * No cache invalidation needed (no read queries for feedback).
 */

import { useMutation } from "@tanstack/react-query";
import {
  submitFeedback,
  type SubmitFeedbackParams,
} from "@/lib/api/feedback";

export function useSubmitFeedback() {
  return useMutation({
    mutationFn: (params: SubmitFeedbackParams) => submitFeedback(params),
  });
}
