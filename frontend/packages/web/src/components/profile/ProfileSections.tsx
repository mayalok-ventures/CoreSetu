import { FiMapPin, FiLink, FiCalendar, FiPhone, FiGithub, FiLinkedin, FiTwitter, FiGlobe,
  FiBriefcase, FiBook, FiHash, FiAward, FiFileText, FiStar, FiTarget, FiUsers, FiPlay,
  FiMessageCircle, FiCheckCircle, FiHeart, FiExternalLink } from 'react-icons/fi';
import { format } from 'date-fns';

/* ── Section Card Wrapper ── */
export function SectionCard({ title, icon, iconColor, children, className }: {
  title: string; icon: React.ReactNode; iconColor?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden ${className || ''}`}>
      <div className="px-5 py-3 border-b border-stone-100">
        <h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2">
          {icon} {title}
        </h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

/* ── Meta Info (location, website, phone, joined) ── */
export function MetaInfo({ profile }: { profile: any }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-stone-400">
      {profile.location && <span className="flex items-center gap-1"><FiMapPin className="w-3.5 h-3.5" /> {profile.location}</span>}
      {profile.website && (
        <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-brand-600 hover:underline">
          <FiLink className="w-3.5 h-3.5" /> {profile.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
        </a>
      )}
      {profile.phone && <span className="flex items-center gap-1"><FiPhone className="w-3.5 h-3.5" /> {profile.phone}</span>}
      <span className="flex items-center gap-1"><FiCalendar className="w-3.5 h-3.5" /> Joined {profile.createdAt ? format(new Date(profile.createdAt), 'MMM yyyy') : 'recently'}</span>
    </div>
  );
}

/* ── Social Links ── */
export function SocialLinks({ socialLinks }: { socialLinks?: any }) {
  if (!socialLinks || (!socialLinks.github && !socialLinks.linkedin && !socialLinks.twitter)) return null;
  return (
    <div className="flex items-center gap-2">
      {socialLinks.github && (
        <a href={socialLinks.github} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 hover:text-stone-900 transition"><FiGithub className="w-4 h-4" /></a>
      )}
      {socialLinks.linkedin && (
        <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-blue-50 hover:bg-blue-100 flex items-center justify-center text-blue-600 hover:text-blue-700 transition"><FiLinkedin className="w-4 h-4" /></a>
      )}
      {socialLinks.twitter && (
        <a href={socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-sky-50 hover:bg-sky-100 flex items-center justify-center text-sky-500 hover:text-sky-600 transition"><FiTwitter className="w-4 h-4" /></a>
      )}
    </div>
  );
}

/* ── Skills / Tags Section ── */
export function SkillsSection({ skills, title, icon, color }: { skills?: string[]; title?: string; icon?: React.ReactNode; color?: string }) {
  if (!skills || skills.length === 0) return null;
  const bgColor = color || 'bg-brand-50 text-brand-700 border-brand-100';
  return (
    <SectionCard title={title || 'Skills'} icon={icon || <FiHash className="w-4 h-4 text-brand-500" />}>
      <div className="flex flex-wrap gap-2">
        {skills.map((s, i) => (
          <span key={i} className={`px-3 py-1 text-xs font-medium rounded-full border ${bgColor}`}>{s}</span>
        ))}
      </div>
    </SectionCard>
  );
}

/* ── Experience Section ── */
export function ExperienceSection({ experience }: { experience?: any[] }) {
  if (!experience || experience.length === 0) return null;
  return (
    <SectionCard title="Experience" icon={<FiBriefcase className="w-4 h-4 text-brand-500" />}>
      <div className="relative pl-6 space-y-5">
        <div className="absolute left-[7px] top-1 bottom-1 w-0.5 bg-brand-100 rounded-full" />
        {experience.map((exp, i) => (
          <div key={i} className="relative">
            <div className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-brand-400 bg-white" />
            <h4 className="text-sm font-semibold text-stone-800">{exp.title}</h4>
            <p className="text-sm text-stone-500">{exp.company}</p>
            <p className="text-xs text-stone-400 mt-0.5">{exp.startDate}{exp.current ? ' — Present' : exp.endDate ? ` — ${exp.endDate}` : ''}</p>
            {exp.description && <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">{exp.description}</p>}
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ── Education Section ── */
export function EducationSection({ education, color }: { education?: any[]; color?: string }) {
  if (!education || education.length === 0) return null;
  const iconColor = color || 'text-brand-500';
  return (
    <SectionCard title="Education" icon={<FiBook className={`w-4 h-4 ${iconColor}`} />}>
      <div className="space-y-4">
        {education.map((edu, i) => (
          <div key={i} className="flex gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-50 flex items-center justify-center flex-shrink-0">
              <FiBook className="w-5 h-5 text-accent-500" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-stone-800">{edu.school}</h4>
              <p className="text-sm text-stone-500">{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</p>
              {edu.year && <p className="text-xs text-stone-400 mt-0.5">{edu.year}</p>}
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ── Languages Section ── */
export function LanguagesSection({ languages }: { languages?: string[] }) {
  if (!languages || languages.length === 0) return null;
  return (
    <SectionCard title="Languages" icon={<FiGlobe className="w-4 h-4 text-brand-500" />}>
      <div className="flex flex-wrap gap-2">
        {languages.map((l, i) => (
          <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-stone-100 text-stone-600 border border-stone-200">{l}</span>
        ))}
      </div>
    </SectionCard>
  );
}

/* ── Certificates Section ── */
export function CertificatesSection({ certificates }: { certificates?: any[] }) {
  if (!certificates || certificates.length === 0) return null;
  return (
    <SectionCard title="Certificates" icon={<FiAward className="w-4 h-4 text-amber-500" />}>
      <div className="space-y-3">
        {certificates.map((cert, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
              <FiFileText className="w-5 h-5 text-amber-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm font-semibold text-stone-800 truncate">{cert.name}</h4>
                {cert.verified && <FiCheckCircle className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />}
              </div>
              <p className="text-xs text-stone-500">{cert.issuer}{cert.date ? ` · ${cert.date}` : ''}</p>
              {cert.url && (
                <a href={cert.url} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-600 hover:underline flex items-center gap-1 mt-0.5">
                  <FiExternalLink className="w-3 h-3" /> View
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ── Resume Section ── */
export function ResumeSection({ resumeUrl, resumeVerified }: { resumeUrl?: string; resumeVerified?: boolean }) {
  if (!resumeUrl) return null;
  return (
    <SectionCard title="Resume" icon={<FiFileText className="w-4 h-4 text-brand-500" />}>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center">
          <FiFileText className="w-6 h-6 text-brand-500" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-medium text-stone-800">Resume uploaded</p>
            {resumeVerified && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded-full">
                <FiCheckCircle className="w-3 h-3" /> Verified
              </span>
            )}
          </div>
          <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-600 hover:underline flex items-center gap-1 mt-0.5">
            <FiExternalLink className="w-3 h-3" /> View Resume
          </a>
        </div>
      </div>
    </SectionCard>
  );
}

/* ── Endorsements Section ── */
export function EndorsementsSection({ endorsements }: { endorsements?: any[] }) {
  if (!endorsements || endorsements.length === 0) return null;
  return (
    <SectionCard title="Endorsements" icon={<FiStar className="w-4 h-4 text-amber-500" />}>
      <div className="space-y-3">
        {endorsements.map((e, i) => (
          <div key={i} className="bg-stone-50 rounded-xl p-3 border border-stone-100">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-7 h-7 rounded-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600">
                {e.fromName?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-800">{e.fromName}</p>
                <p className="text-[10px] text-stone-400">{e.skill} · {e.date}</p>
              </div>
            </div>
            {e.message && <p className="text-xs text-stone-600 leading-relaxed mt-1.5 pl-9">&ldquo;{e.message}&rdquo;</p>}
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ── Interest Tags Section ── */
export function InterestTagsSection({ tags, careerGoal }: { tags?: string[]; careerGoal?: string }) {
  if ((!tags || tags.length === 0) && !careerGoal) return null;
  return (
    <SectionCard title="Interests & Goals" icon={<FiTarget className="w-4 h-4 text-accent-500" />}>
      {careerGoal && (
        <p className="text-sm text-stone-600 leading-relaxed mb-3">{careerGoal}</p>
      )}
      {tags && tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((t, i) => (
            <span key={i} className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-accent-50 text-accent-600 border border-accent-100">{t}</span>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

/* ── Company Culture Section ── */
export function CultureSection({ culture }: { culture?: any }) {
  if (!culture || (!culture.environment && !culture.values && !culture.benefits && !culture.vibe)) return null;
  return (
    <SectionCard title="Culture & Values" icon={<FiHeart className="w-4 h-4 text-rose-500" />}>
      <div className="space-y-3">
        {culture.environment && (
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Work Environment</p>
            <p className="text-sm text-stone-700">{culture.environment}</p>
          </div>
        )}
        {culture.values && (
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Core Values</p>
            <p className="text-sm text-stone-700">{culture.values}</p>
          </div>
        )}
        {culture.benefits && (
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Benefits & Perks</p>
            <p className="text-sm text-stone-700">{culture.benefits}</p>
          </div>
        )}
        {culture.vibe && (
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Team Vibe</p>
            <p className="text-sm text-stone-700">{culture.vibe}</p>
          </div>
        )}
      </div>
    </SectionCard>
  );
}

/* ── Hiring Roles Section (Company) ── */
export function HiringRolesSection({ roles }: { roles?: any[] }) {
  if (!roles || roles.length === 0) return null;
  return (
    <SectionCard title="Roles Hiring For" icon={<FiUsers className="w-4 h-4 text-blue-500" />}>
      <div className="space-y-2">
        {roles.map((r, i) => (
          <div key={i} className="flex items-center gap-3 p-2.5 bg-blue-50/50 rounded-lg border border-blue-100">
            <FiBriefcase className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-stone-800 truncate">{r.title}</p>
              <div className="flex items-center gap-2 text-[11px] text-stone-400">
                {r.level && <span>{r.level}</span>}
                {r.location && <span>· {r.location}</span>}
                {r.mode && <span>· {r.mode}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ── Featured Content Section (Creator) ── */
export function FeaturedContentSection({ content }: { content?: any[] }) {
  if (!content || content.length === 0) return null;
  return (
    <SectionCard title="Featured Content" icon={<FiPlay className="w-4 h-4 text-accent-500" />}>
      <div className="space-y-2">
        {content.map((c, i) => (
          <a key={i} href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-2.5 bg-orange-50/50 rounded-lg border border-orange-100 hover:bg-orange-50 transition">
            <FiPlay className="w-4 h-4 text-orange-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-stone-800 truncate">{c.title}</p>
              {c.type && <p className="text-[11px] text-stone-400">{c.type}</p>}
            </div>
            <FiExternalLink className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
          </a>
        ))}
      </div>
    </SectionCard>
  );
}
