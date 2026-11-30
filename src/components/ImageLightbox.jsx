import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function ImageLightbox({
  images = [],
  currentIndex = 0,
  caption = '',
  isOpen = false,
  onClose,
  onNavigate,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight') onNavigate?.(1);
      if (e.key === 'ArrowLeft') onNavigate?.(-1);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, onNavigate]);

  if (!isOpen || !images.length) return null;

  const activeImg = images[currentIndex] || images[0];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-5 right-5 text-white/70 hover:text-white p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition-all z-20 cursor-pointer"
      >
        <X className="w-6 h-6" />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => onNavigate?.(-1)}
            aria-label="Previous"
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/25 transition-all z-20 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.(1)}
            aria-label="Next"
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/25 transition-all z-20 cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      <div className="max-w-4xl max-h-[88vh] flex flex-col items-center justify-center pointer-events-auto w-full">
        <img
          src={activeImg}
          alt={caption || 'Activity image'}
          referrerPolicy="no-referrer"
          className="max-w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl transition-all duration-200"
        />
        {caption && (
          <div className="mt-3 text-white/90 text-sm font-bold text-center line-clamp-2 px-4">
            {caption}
          </div>
        )}
        {images.length > 1 && (
          <div className="mt-1 text-white/50 text-xs font-mono">
            {currentIndex + 1} / {images.length}
          </div>
        )}
      </div>
    </div>
  );
}
