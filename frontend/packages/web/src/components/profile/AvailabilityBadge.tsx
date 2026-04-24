interface AvailabilityBadgeProps {
  availability?: string;
  profileType?: string;
}

const config: Record<string, { label: string; dot: string; bg: string; text: string; border: string }> = {
  open_to_work: { label: 'Open to Work', dot: 'bg-green-500', bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  hiring: { label: 'Hiring', dot: 'bg-blue-500', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  actively_hiring: { label: 'Actively Hiring', dot: 'bg-blue-500 animate-pulse', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  not_looking: { label: 'Not Looking', dot: 'bg-stone-400', bg: 'bg-stone-50', text: 'text-stone-600', border: 'border-stone-200' },
  paused: { label: 'Hiring Paused', dot: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  not_hiring: { label: 'Not Hiring', dot: 'bg-stone-400', bg: 'bg-stone-50', text: 'text-stone-600', border: 'border-stone-200' },
};

export default function AvailabilityBadge({ availability, profileType }: AvailabilityBadgeProps) {
  if (!availability || availability === 'not_set') return null;
  const c = config[availability];
  if (!c) return null;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${c.bg} ${c.text} ${c.border} border`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}
