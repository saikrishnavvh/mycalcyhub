import { config } from "@/config";

export type FeedbackRating = "up" | "down";

/** Google Apps Script accepts JSON as text/plain without a CORS preflight.
 * An opaque response confirms dispatch only, not a Sheet write or email delivery.
 */
export async function submitFeedback(page: string, rating: FeedbackRating, comment = "") {
  await fetch(config.feedbackUrl, {
    method: "POST",
    mode: "no-cors",
    credentials: "omit",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ page, rating, comment }),
    signal: AbortSignal.timeout(15000),
  });
}