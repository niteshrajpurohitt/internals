import type { ToastType } from "@/lib/toast-context";

interface SharePostOptions {
  title: string;
  companyName: string;
  url: string;
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  onCopied?: () => void;
}

/**
 * Triggers the native share sheet directly when supported, falling back to
 * copying the preview URL to the clipboard with a confirmation toast.
 */
export async function sharePostLink({
  title,
  companyName,
  url,
  showToast,
  onCopied,
}: SharePostOptions): Promise<void> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: `${title} — ${companyName}`,
        url,
      });
      return;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      // Fall through to clipboard copy if navigator.share is blocked or unsupported in context
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    onCopied?.();
    showToast("Link copied", "success");
  } catch {
    showToast("Could not copy link to clipboard", "error");
  }
}
