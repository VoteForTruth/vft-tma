import { useEffect, type PropsWithChildren } from 'react';

// A bottom sheet: the usual pattern for actions in mobile and Telegram apps.
// On a wide screen it becomes a dialog in the middle: a sheet across the
// bottom of a monitor is far from the eyes.
export function Sheet({
  title,
  onClose,
  children,
}: PropsWithChildren<{ title: string; onClose: () => void }>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center lg:items-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <div className="relative w-full max-w-xl rounded-t-2xl bg-card p-4 pb-8 lg:rounded-2xl lg:p-6">
        <h2 className="mb-3 text-[17px] font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function PrimaryButton({
  disabled,
  onClick,
  children,
}: PropsWithChildren<{ disabled?: boolean; onClick: () => void }>) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export const inputClass =
  'w-full rounded-xl border border-border bg-secondary px-3 py-2.5 text-[15px] outline-none focus:border-primary';
