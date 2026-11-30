import { useCallback, useEffect, useRef, useState } from 'react';

/** Muestra la foto del reporte y permite abrirla en tamaño completo en un diálogo accesible. */
export function ReportImage({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  return (
    <div className="report-img-wrap">
      <button
        ref={triggerRef}
        type="button"
        className="report-img-btn"
        onClick={() => setOpen(true)}
        aria-label="Ampliar foto"
      >
        <img src={src} alt={alt} className="report-img" loading="lazy" />
        <span className="report-img-hint" aria-hidden="true">Ampliar foto</span>
      </button>
      {open && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="lightbox-content">
            <button ref={closeRef} type="button" className="btn lightbox-close" onClick={close}>
              Cerrar
            </button>
            <img src={src} alt={alt} className="lightbox-img" />
          </div>
        </div>
      )}
    </div>
  );
}
