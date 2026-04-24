import React, { useState } from 'react';
import TrustPassportHeader from '../shared/TrustPassportHeader';
import ProfileTabNav from '../shared/ProfileTabNav';
import TrustIntelligenceCard from './TrustIntelligenceCard';
import SignalStrengthBar from './SignalStrengthBar';
import VerifiedSkillStack from './VerifiedSkillStack';
import ExperienceSection from './ExperienceSection';
import EducationSection from './EducationSection';
import PortfolioGrid from './PortfolioGrid';
import CareerTimeline from './CareerTimeline';
import EndorsementsSection from './EndorsementsSection';
import ProfileActionGroup, { ProfileActionButton } from '../shared/ProfileActionButtons';
import { CandidateProfile as CandidateProfileType } from '../../../types/profile.types';

interface CandidateProfileProps {
  profile: CandidateProfileType;
}

const CandidateProfile: React.FC<CandidateProfileProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'portfolio', label: 'Portfolio' },
    { id: 'activity', label: 'Activity' },
    { id: 'endorsements', label: 'Endorsements' },
  ];

  const headerSignals = [
    { label: 'Trust Score', value: profile.trust_intelligence.score, subValue: `${profile.trust_intelligence.tier.toUpperCase()} LEVEL`, variant: 'gold' as const },
    { label: 'Verified Skills', value: profile.trust_intelligence.skills_verified_count, subValue: 'CONFIRMED' },
    { label: 'Courses Done', value: profile.trust_intelligence.courses_completed, subValue: 'COMPLETED' },
    { label: 'Signal Strength', value: `${profile.signal_strength_percent}%`, progress: profile.signal_strength_percent, variant: 'cyan' as const },
  ];

  const headerActions = (
    <ProfileActionGroup>
      {profile.is_own_profile ? (
        <>
          <ProfileActionButton label="Edit Profile" variant="secondary" />
          <ProfileActionButton label="Share" variant="secondary" />
        </>
      ) : (
        <>
          <ProfileActionButton label={profile.is_connected ? 'Connected' : 'Connect'} variant={profile.is_connected ? 'secondary' : 'primary'} />
          <ProfileActionButton label="Message" variant="secondary" />
          <ProfileActionButton label="Resume PDF" variant="secondary" />
        </>
      )}
    </ProfileActionGroup>
  );

  return (
    <div className="min-h-screen bg-navy">
      <TrustPassportHeader 
        displayName={profile.display_name}
        headline={profile.headline}
        location={profile.location}
        category={profile.target_role || 'Candidate'}
        avatarUrl={profile.avatar_url}
        bannerUrl={profile.banner_url}
        tier={profile.trust_intelligence.tier}
        signals={headerSignals}
        actions={headerActions}
        isVerified={profile.trust_intelligence.identity_verified}
      />

      <ProfileTabNav 
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-12">
            
            {activeTab === 'overview' && (
              <>
                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">About</h3>
                  <div className="bg-surface-raised/40 p-6 rounded-2xl border border-white/5">
                    <p className="text-text-primary leading-relaxed whitespace-pre-line text-base opacity-90">
                      {profile.bio || 'No bio provided.'}
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-8 pt-8 border-t border-white/5">
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Target Role</div>
                        <div className="text-sm font-bold text-text-primary">{profile.target_role || 'Not Set'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Open To</div>
                        <div className="text-sm font-bold text-text-primary capitalize">{profile.open_to.join(' / ') || 'Not Set'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Available From</div>
                        <div className="text-sm font-bold text-text-primary">{profile.available_from || 'Immediate'}</div>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Verified Skill Stack</h3>
                  <VerifiedSkillStack skills={profile.skills} />
                </section>

                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Experience</h3>
                  <ExperienceSection experiences={profile.experiences} />
                </section>

                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Education</h3>
                  <EducationSection education={profile.education} />
                </section>
              </>
            )}

            {activeTab === 'portfolio' && (
              <section>
                <div className="flex items-center justify-between mb-8">
                   <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted">Portfolio Showcase</h3>
                   <div className="text-xs text-text-muted">{profile.portfolio_count} items</div>
                </div>
                <PortfolioGrid items={[]} /> {/* Items would be passed here */}
              </section>
            )}

            {activeTab === 'activity' && (
              <section>
                <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-10">Career Timeline</h3>
                <CareerTimeline events={[]} /> {/* Events would be passed here */}
              </section>
            )}

            {activeTab === 'endorsements' && (
              <section>
                 <div className="flex items-center justify-between mb-8">
                   <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted">Professional Endorsements</h3>
                   <button className="text-[10px] uppercase font-black text-electric hover:underline tracking-widest">+ Request Endorsement</button>
                </div>
                <EndorsementsSection endorsements={[]} /> {/* Endorsements would be passed here */}
              </section>
            )}

          </div>

          {/* Sidebar Column */}
          <div className="lg:col-span-4 space-y-8">
            {profile.is_own_profile && profile.signal_strength_breakdown && (
              <section>
                <SignalStrengthBar percent={profile.signal_strength_percent} items={[]} />
              </section>
            )}

            <section className="sticky top-28">
              <TrustIntelligenceCard data={profile.trust_intelligence} />
              
              <div className="mt-8 p-6 rounded-2xl bg-surface-raised border border-white/5">
                <h4 className="text-xs uppercase tracking-widest font-black text-text-muted mb-4">Quick Insights</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-text-muted">Profile Views (7d)</span>
                    <span className="text-text-primary font-bold">12</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-text-muted">Followers</span>
                    <span className="text-text-primary font-bold font-heading">{profile.follower_count}</span>
                  </div>
                </div>
                <button className="w-full mt-6 py-3 rounded-xl border border-white/5 bg-white/5 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-colors">
                  View Full Trust Report
                </button>
              </div>
            </section>
          </div>

        </div>
      </main>
    </div>
  );
};

export default CandidateProfile;
