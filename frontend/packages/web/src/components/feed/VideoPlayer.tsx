import React, { useRef, useEffect, useState } from 'react';
import { FiVolume2, FiVolumeX } from 'react-icons/fi';

interface VideoPlayerProps {
    src: string;
    maxDuration?: number;
}

/** Custom video player: autoplay at 50% visibility, muted by default, sound toggle, duration badge. */
const VideoPlayer: React.FC<VideoPlayerProps> = ({ src, maxDuration = 60 }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isMuted, setIsMuted] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);

    // IntersectionObserver for autoplay at 50% visibility
    useEffect(() => {
        const container = containerRef.current;
        const video = videoRef.current;
        if (!container || !video) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        video.play().catch(() => {});
                        setIsPlaying(true);
                    } else {
                        video.pause();
                        setIsPlaying(false);
                    }
                });
            },
            { threshold: 0.5 }
        );

        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    const toggleMute = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (videoRef.current) {
            videoRef.current.muted = !videoRef.current.muted;
            setIsMuted(!isMuted);
        }
    };

    const togglePlay = () => {
        if (!videoRef.current) return;
        if (videoRef.current.paused) {
            videoRef.current.play().catch(() => {});
            setIsPlaying(true);
        } else {
            videoRef.current.pause();
            setIsPlaying(false);
        }
    };

    const formatTime = (s: number) => {
        const mins = Math.floor(s / 60);
        const secs = Math.floor(s % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div
            ref={containerRef}
            className="relative w-full bg-black cursor-pointer group"
            onClick={togglePlay}
        >
            <video
                ref={videoRef}
                src={src}
                className="w-full max-h-[500px] object-contain"
                muted={isMuted}
                playsInline
                loop
                preload="metadata"
                onLoadedMetadata={(e) => {
                    setDuration((e.target as HTMLVideoElement).duration);
                }}
                onTimeUpdate={(e) => {
                    setCurrentTime((e.target as HTMLVideoElement).currentTime);
                }}
            />

            {/* Sound toggle */}
            <button
                onClick={toggleMute}
                className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70 transition z-10"
                aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
                {isMuted ? <FiVolumeX className="w-4 h-4" /> : <FiVolume2 className="w-4 h-4" />}
            </button>

            {/* Duration badge */}
            {duration > 0 && (
                <div className="absolute bottom-3 left-3 bg-black/50 text-white text-xs font-medium px-2 py-0.5 rounded z-10">
                    {formatTime(currentTime)} / {formatTime(Math.min(duration, maxDuration))}
                </div>
            )}

            {/* Play indicator (when paused) */}
            {!isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-14 h-14 rounded-full bg-black/40 flex items-center justify-center">
                        <svg className="w-7 h-7 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    </div>
                </div>
            )}

            {/* Progress bar */}
            {duration > 0 && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/20">
                    <div
                        className="h-full bg-brand-500 transition-all"
                        style={{ width: `${(currentTime / duration) * 100}%` }}
                    />
                </div>
            )}
        </div>
    );
};

export default VideoPlayer;
