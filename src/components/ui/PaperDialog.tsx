import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { Icon } from '../layout/Icon';

interface Props {
  title: string;
  icon: 'fortune' | 'sliders' | 'share';
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}

export function PaperDialog({ title, icon, closeLabel, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLockBodyScroll(true);
  useLayoutEffect(() => {
    const node = ref.current!;
    const opener = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      className="paper-dialog"
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <header className="dialog-head">
        <h2 id={titleId}>
          <Icon name={icon} size={24} />
          <span>{title}</span>
        </h2>
        <button type="button" aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" size={22} />
        </button>
      </header>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}
