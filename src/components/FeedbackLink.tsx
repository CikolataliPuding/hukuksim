import { buildFeedbackUrl, FEEDBACK_TEMPLATE, type FeedbackContext } from "@/lib/feedback";

/** "Bu soruda hata mı var?" bağlantısı. Form adresi tanımlı değilse hiçbir şey göstermez. */
export default function FeedbackLink({ label = "⚑ Hata ya da öneri bildir", className = "", ...ctx }: FeedbackContext & { label?: string; className?: string }) {
  const href = buildFeedbackUrl(FEEDBACK_TEMPLATE, ctx);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-block text-xs text-subtle underline decoration-dotted underline-offset-2 hover:text-foreground ${className}`}
    >
      {label}
      <span className="sr-only"> (Google Form, yeni sekmede açılır)</span>
    </a>
  );
}
