import { useId, useState } from "react";
import { ThumbsDown, ThumbsUp, Send } from "lucide-react";
import { Button, Field, Textarea } from "@/design-system/minimal-and-sleek-69c4a4";
import { t } from "@/i18n";
import { submitFeedback, type FeedbackRating } from "@/lib/feedback";

export function Feedback({ calculator }: { calculator: string }) {
  const id = useId();
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [commentSent, setCommentSent] = useState(false);

  const send = async (vote: FeedbackRating, followUp: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(false);
    // Show the thanks state immediately; the request keeps running in the background.
    setRating(vote);
    const promise = submitFeedback(
      `${calculator} · ${window.location.pathname}`,
      vote,
      followUp ? `[Follow-up comment] ${comment.trim()}` : "",
    );
    if (followUp) {
      try {
        await promise;
        setCommentSent(true);
      } catch {
        setError(true);
      } finally {
        setBusy(false);
      }
    } else {
      promise.catch(() => setError(true)).finally(() => setBusy(false));
    }
  };

  return (
    <section aria-label={t("feedback.title")} className="flex flex-col gap-3 rounded-xl border border-border bg-background/60 p-3.5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium">{rating ? t("feedback.thanks") : t("feedback.question")}</p>
        <div className="flex gap-2">
          <Button variant={rating === "up" ? "accent" : "secondary"} size="sm" aria-pressed={rating === "up"} disabled={busy || (rating !== null && !error)} onClick={() => void send("up", false)}><ThumbsUp className="size-4" aria-hidden />{t("feedback.helpful")}</Button>
          <Button variant={rating === "down" ? "accent" : "secondary"} size="sm" aria-pressed={rating === "down"} disabled={busy || (rating !== null && !error)} onClick={() => void send("down", false)}><ThumbsDown className="size-4" aria-hidden />{t("feedback.unhelpful")}</Button>
        </div>
      </div>
      {rating && !commentSent && (
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); if (comment.trim()) void send(rating, true); }}>
          <Field htmlFor={id} label={t("feedback.comment")}>
            <Textarea id={id} value={comment} onChange={(event) => setComment(event.target.value)} disabled={busy} rows={3} />
          </Field>
          <div><Button variant="secondary" size="sm" type="submit" loading={busy} disabled={busy || !comment.trim()}><Send className="size-4" aria-hidden />{t("feedback.send")}</Button></div>
        </form>
      )}
      <p role="status" className={error ? "text-sm text-destructive" : "text-xs text-muted-foreground"}>
        {error ? t("feedback.error") : busy ? t("feedback.sending") : rating ? t("feedback.dispatched") : t("feedback.privacy")}
      </p>
    </section>
  );
}