import { useEffect, useId, useRef } from "react";
import { AlertTriangle } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const value = dialog.returnValue;
      dialog.returnValue = "";
      if (value === "confirm") {
        onConfirm();
      } else {
        onCancel();
      }
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onConfirm, onCancel]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-slate-700/80 bg-[#0d1326] p-6 text-slate-100 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
            destructive
              ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
              : "border-indigo-500/30 bg-indigo-500/10 text-indigo-400"
          }`}
        >
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 id={titleId} className="text-lg font-semibold text-white">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{description}</p>
        </div>
      </div>

      <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="min-h-11 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
            destructive
              ? "bg-rose-600 hover:bg-rose-500"
              : "bg-indigo-600 hover:bg-indigo-500"
          }`}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
