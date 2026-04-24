import React, { useState } from 'react';
import TrustPassportHeader from '../shared/TrustPassportHeader';
import ProfileTabNav from '../shared/ProfileTabNav';
import OutcomeRecords from './OutcomeRecords';
import ProfileActionGroup, { ProfileActionButton } from '../shared/ProfileActionButtons';
import { CreatorProfile as CreatorProfileType } from '../../../types/profile.types';

interface CreatorProfileProps {
  profile: CreatorProfileType;
}

const CreatorProfile: React.FC<CreatorProfileProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'About' },
    { id: 'outcomes', label: 'Outcomes' },
    { id: 'courses', label: `Courses (${profile.total_courses_published})` },
    { id: 'activity', label: 'Activity' },
  ];

  const headerSignals = [
    { label: 'Total Learners', value: profile.total_learners, subValue: 'ENROLLED', variant: 'cyan' as const },
    { label: 'Outcome Rate', value: `${profile.avg_completion_rate_percent}%`, subValue: 'COMPLETED' },
    { label: 'Hired Students', value: profile.total_students_placed, subValue: 'PLACED', variant: 'gold' as const },
    { label: 'Avg Rating', value: `${profile.avg_learner_rating}/5.0`, subValue: 'LEARNER SCORE' },
  ];

  const headerActions = (
    <ProfileActionGroup>
      {profile.is_own_profile ? (
        <>
          <ProfileActionButton label="Creator Dashboard" variant="secondary" />
          <ProfileActionButton label="Start Course" variant="primary" />
        </>
      ) : (
        <>
          <ProfileActionButton label={profile.is_subscribed ? 'Subscribed' : 'Subscribe'} variant={profile.is_subscribed ? 'secondary' : 'primary'} />
          <ProfileActionButton label="Hire Talent" variant="outline" />
        </>
      )}
    </ProfileActionGroup>
  );

  return (
    <div className="min-h-screen bg-navy text-text-primary">
      <TrustPassportHeader 
        displayName={profile.display_name}
        headline={profile.tagline || 'Course Creator & Industry Expert'}
        location={profile.past_employers || 'Global'}
        category="Verified Creator"
        avatarUrl={profile.avatar_url}
        bannerUrl={profile.banner_url}
        tier={profile.is_verified ? 'apex' : 'unverified'}
        signals={headerSignals}
        actions={headerActions}
        isVerified={profile.is_verified}
      />

      <ProfileTabNav 
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          <div className="lg:col-span-8 space-y-12">
            
            {activeTab === 'overview' && (
              <>
                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Philosophy & Background</h3>
                  <div className="bg-surface-raised/40 p-6 rounded-2xl border border-white/5">
                    <p className="text-text-primary leading-relaxed whitespace-pre-line text-base opacity-90">
                      {profile.bio || 'No bio provided.'}
                    </p>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 mt-8 pt-8 border-t border-white/5">
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Industry Experience</div>
                        <div className="text-sm font-bold text-text-primary">{profile.years_of_experience}+ Years</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Past Employers</div>
                        <div className="text-sm font-bold text-text-primary">{profile.past_employers || 'Various'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Creator Status</div>
                        <div className="text-sm font-bold text-emerald-400">Verified Outcome Pilot</div>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Expertise Areas</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.expertise_areas.map(skill => (
                      <span key={skill.id} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-bold">
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </section>
                
                <section>
                   <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Latest Verified Student Outcomes</h3>
                   <OutcomeRecords records={profile.outcome_records.slice(0, 3)} />
                </section>
              </>
            )}

            {activeTab === 'outcomes' && (
              <section>
                <div className="flex items-center justify-between mb-8">
                   <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted">Student Success History</h3>
                </div>
                <OutcomeRecords records={profile.outcome_records} />
              </section>
            )}

            {activeTab === 'courses' && (
              <section className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
                <p className="text-text-muted">Course library is loading...</p>
              </section>
            )}

             {activeTab === 'activity' && (
              <section className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
                <p className="text-text-muted">Creator activity feed is loading...</p>
              </section>
            )}

          </div>

          <div className="lg:col-span-4 space-y-8">
            <section className="sticky top-28">
              <div className="p-6 rounded-2xl bg-surface-raised border border-white/10 shadow-xl">
                 <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Outcome Integrity</h3>
                 <div className="space-y-6">
                    <div className="flex items-center gap-4">
                       <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                          </svg>
                       </div>
                       <div>
                          <div className="text-xl font-heading font-bold">{profile.total_students_placed}</div>
                          <div className="text-[10px] uppercase font-black text-text-muted">Total Placed Students</div>
                       </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                       <div className="w-10 h-10 rounded-full bg-electric/10 text-electric flex items-center justify-center border border-electric/20">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                          </svg>
                       </div>
                       <div>
                          <div className="text-xl font-heading font-bold">{profile.total_learners}</div>
                          <div className="text-[10px] uppercase font-black text-text-muted">Active Community</div>
                       </div>
                    </div>
                 </div>
                 
                 <div className="mt-8 pt-6 border-t border-white/5">
                    <div className="flex justify-between items-center mb-2">
                       <span className="text-[10px] uppercase font-black text-text-muted">Avg Completion Rate</span>
                       <span className="text-xs font-bold text-text-primary">{profile.avg_completion_rate_percent}%</span>
                    </div>
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-text-primary" style={{ width: `${profile.avg_completion_rate_percent}%` }} />
                    </div>
                 </div>
              </div>
              
              <div className="mt-8 p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-surface-raised to-navy">
                 <h4 className="text-xs uppercase tracking-widest font-black text-text-muted mb-4">Subscriber Stats</h4>
                 <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold font-heading text-text-primary">{profile.subscriber_count.toLocaleString()}</span>
                    <span className="text-xs text-text-muted mb-1 self-end font-medium">Followers</span>
                 </div>
              </div>
            </section>
          </div>

        </div>
      </main>
    </div>
  );
};

export default CreatorProfile;
