import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  title: string;
  kicker: string;
  children: ReactNode;
  controls?: ReactNode;
  onClose: () => void;
}

export function LegendaryDialog({ title, kicker, children, controls, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { tr } = useI18n();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={title} className="lg-dialog" onCancel={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="lg-shell">
        <header>
          <div><small>{kicker}</small><h2>{title}</h2></div>
          {controls}
          <button type="button" onClick={onClose} aria-label={tr('Đóng', 'Close')}><X size={18} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
