import React, { useState, useRef, useEffect, useCallback } from 'react';

interface CarouselViewerProps {
    urls: string[];
    altTexts?: string[];
}

const CarouselViewer: React.FC<CarouselViewerProps> = ({ urls, altTexts = [] }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [touchStart, setTouchStart] = useState(0);
    const [touchDiff, setTouchDiff] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const total = urls.length;
    if (total === 0) return null;

    const goTo = useCallback((index: number) => {
        setCurrentIndex(Math.max(0, Math.min(total - 1, index)));
    }, [total]);

    const goNext = useCallback(() => goTo(currentIndex + 1), [currentIndex, goTo]);
    const goPrev = useCallback(() => goTo(currentIndex - 1), [currentIndex, goTo]);

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') goPrev();
            if (e.key === 'ArrowRight') goNext();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [goNext, goPrev]);

    // Touch handlers
    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStart(e.touches[0].clientX);
        setIsDragging(true);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isDragging) return;
        setTouchDiff(e.touches[0].clientX - touchStart);
    };

    const handleTouchEnd = () => {
        if (Math.abs(touchDiff) > 50) {
            if (touchDiff < 0) goNext();
            else goPrev();
        }
        setTouchDiff(0);
        setIsDragging(false);
    };

    // Mouse drag handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        setTouchStart(e.clientX);
        setIsDragging(true);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        setTouchDiff(e.clientX - touchStart);
    };

    const handleMouseUp = () => {
        if (Math.abs(touchDiff) > 50) {
            if (touchDiff < 0) goNext();
            else goPrev();
        }
        setTouchDiff(0);
        setIsDragging(false);
    };

    if (total === 1) {
        return (
            <div className="relative w-full bg-stone-100">
                <img
                    src={urls[0]}
                    alt={altTexts[0] || ''}
                    className="w-full object-contain max-h-[500px]"
                    draggable={false}
                />
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className="relative w-full bg-stone-100 overflow-hidden select-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => { setIsDragging(false); setTouchDiff(0); }}
        >
            {/* Counter */}
            <div className="absolute top-3 right-3 bg-black/50 text-white text-xs font-semibold px-2.5 py-1 rounded-full z-10">
                {currentIndex + 1}/{total}
            </div>

            {/* Images track */}
            <div
                className="flex transition-transform duration-300 ease-out"
                style={{
                    transform: `translateX(calc(-${currentIndex * 100}% + ${isDragging ? touchDiff : 0}px))`,
                    transition: isDragging ? 'none' : undefined,
                }}
            >
                {urls.map((url, i) => (
                    <div key={i} className="w-full flex-shrink-0">
                        <img
                            src={url}
                            alt={altTexts[i] || ''}
                            className="w-full object-contain max-h-[500px]"
                            draggable={false}
                        />
                    </div>
                ))}
            </div>

            {/* Nav arrows (desktop) */}
            {currentIndex > 0 && (
                <button
                    onClick={(e) => { e.stopPropagation(); goPrev(); }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 shadow flex items-center justify-center text-stone-600 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    aria-label="Previous image"
                >
                    ‹
                </button>
            )}
            {currentIndex < total - 1 && (
                <button
                    onClick={(e) => { e.stopPropagation(); goNext(); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 shadow flex items-center justify-center text-stone-600 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    aria-label="Next image"
                >
                    ›
                </button>
            )}

            {/* Dot indicators */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                {urls.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => goTo(i)}
                        className={`w-1.5 h-1.5 rounded-full transition-all ${i === currentIndex ? 'bg-white w-3' : 'bg-white/50'}`}
                        aria-label={`Go to image ${i + 1}`}
                    />
                ))}
            </div>
        </div>
    );
};

export default CarouselViewer;
