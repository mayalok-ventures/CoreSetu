import React, { useState, useRef, useEffect } from 'react';
import { BiPlay, BiPause } from 'react-icons/bi';

interface Props {
    fileUrl?: string;
    mediaDurationSeconds?: number;
    voiceTranscript?: string;
    isOwn: boolean;
}

const VoiceMessage: React.FC<Props> = ({ fileUrl, mediaDurationSeconds, voiceTranscript, isOwn }) => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const updateProgress = () => {
            setProgress((audio.currentTime / (audio.duration || 1)) * 100);
        };
        const onEnded = () => {
            setIsPlaying(false);
            setProgress(0);
        };

        audio.addEventListener('timeupdate', updateProgress);
        audio.addEventListener('ended', onEnded);
        return () => {
            audio.removeEventListener('timeupdate', updateProgress);
            audio.removeEventListener('ended', onEnded);
        };
    }, []);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) audioRef.current.pause();
        else audioRef.current.play();
        setIsPlaying(!isPlaying);
    };

    if (!fileUrl) return null;

    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="w-64">
            <audio ref={audioRef} src={fileUrl} />
            <div className={`flex items-center gap-3 p-1 rounded-full ${isOwn ? 'bg-navy-800/80' : 'bg-stone-100 dark:bg-stone-800'}`}>
                <button
                    onClick={togglePlay}
                    className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors
                        ${isOwn ? 'bg-electric-500 hover:bg-electric-400 text-white' : 'bg-electric-500 hover:bg-electric-600 text-white'}`}
                >
                    {isPlaying ? <BiPause className="w-6 h-6" /> : <BiPlay className="w-6 h-6 ml-0.5" />}
                </button>

                <div className="flex-1 min-w-0 mr-3">
                    {/* Dummy waveform using stacked divs for visual effect */}
                    <div className="relative h-6 flex items-center w-full bg-transparent overflow-hidden gap-[2px]">
                        {Array.from({ length: 30 }).map((_, i) => {
                            const active = (i / 30) * 100 <= progress;
                            const h = 20 + Math.random() * 80;
                            return (
                                <div
                                    key={i}
                                    className={`flex-1 rounded-full transition-colors duration-150 ${active
                                            ? (isOwn ? 'bg-white' : 'bg-electric-500')
                                            : (isOwn ? 'bg-stone-600' : 'bg-stone-300 dark:bg-stone-600')
                                        }`}
                                    style={{ height: `${h}%` }}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="flex justify-between items-center mt-1.5 px-1">
                <span className={`text-[10px] font-medium tracking-wide ${isOwn ? 'text-white/70' : 'text-stone-500 dark:text-stone-400'}`}>
                    {mediaDurationSeconds ? formatTime(mediaDurationSeconds) : '0:00'}
                </span>
            </div>

            {voiceTranscript && (
                <div className={`mt-2 p-2.5 rounded-lg text-sm italic border ${isOwn
                        ? 'bg-stone-800/50 border-stone-700/50 text-white/80'
                        : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                    }`}>
                    &quot;{voiceTranscript}&quot;
                </div>
            )}
        </div>
    );
};

export default VoiceMessage;
