import React, { useState } from 'react';
import TrustPassportHeader from '../shared/TrustPassportHeader';
import ProfileTabNav from '../shared/ProfileTabNav';
import CollegeStatsCard from './CollegeStatsCard';
import ProgrammesTable from './ProgrammesTable';
import ProfileActionGroup, { ProfileActionButton } from '../shared/ProfileActionButtons';
import { CollegeProfile as CollegeProfileType } from '../../../types/profile.types';

interface CollegeProfileProps {
  profile: CollegeProfileType;
}

const CollegeProfile: React.FC<CollegeProfileProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'programmes', label: 'Programmes' },
    { id: 'students', label: 'Students' },
    { id: 'placements', label: 'Placements' },
  ];

  const headerSignals = [
    { label: 'Placement Rate', value: `${profile.placement_rate_percent}%`, subValue: 'VERIFIED', variant: 'cyan' as const },
    { label: 'Avg Package', value: `₹${profile.avg_package_lpa} LPA`, subValue: 'PLACED' },
    { label: 'Students on platform', value: profile.students_on_platform, subValue: 'TALENT' },
    { label: 'Hires via CoreSetu', value: profile.total_placements_via_coresetu, subValue: 'OUTCOMES' },
  ];

  const headerActions = (
    <ProfileActionGroup>
      {profile.is_own_profile ? (
        <>
          <ProfileActionButton label="College Admin" variant="secondary" />
          <ProfileActionButton label="Post Update" variant="secondary" />
        </>
      ) : (
        <>
          <ProfileActionButton label={profile.is_connected ? 'Following' : 'Follow'} variant={profile.is_connected ? 'secondary' : 'primary'} />
          <ProfileActionButton label="Apply Now" variant="outline" />
        </>
      )}
    </ProfileActionGroup>
  );

  return (
    <div className="min-h-screen bg-navy">
      <TrustPassportHeader 
        displayName={profile.display_name}
        headline={profile.affiliation || 'Educational Institution'}
        location={profile.location}
        category="College / University"
        avatarUrl={profile.logo_url}
        bannerUrl={profile.banner_url}
        tier={profile.is_coresetu_verified ? 'gold' : 'unverified'}
        signals={headerSignals}
        actions={headerActions}
        isVerified={profile.is_coresetu_verified}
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
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">About the Institution</h3>
                  <div className="bg-surface-raised/40 p-6 rounded-2xl border border-white/5">
                    <p className="text-text-primary leading-relaxed whitespace-pre-line text-base opacity-90">
                      {profile.description || 'No description provided.'}
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-8 pt-8 border-t border-white/5">
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Affiliation</div>
                        <div className="text-sm font-bold text-text-primary">{profile.affiliation || 'Not Set'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">NAAC Grade</div>
                        <div className="text-sm font-bold text-text-primary">{profile.naac_grade || 'Not Set'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Location</div>
                        <div className="text-sm font-bold text-text-primary text-balance">{profile.location}</div>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Academic Programmes</h3>
                  <ProgrammesTable programmes={profile.programmes} />
                </section>
              </>
            )}

            {activeTab === 'programmes' && (
               <section>
                 <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">All Course Offerings</h3>
                 <ProgrammesTable programmes={profile.programmes} />
               </section>
            )}

            {activeTab === 'students' && (
              <section className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
                <p className="text-text-muted">Student directory is loading...</p>
              </section>
            )}

            {activeTab === 'placements' && (
              <section className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
                <p className="text-text-muted">Placement records are loading...</p>
              </section>
            )}

          </div>

          <div className="lg:col-span-4 space-y-8">
            <section className="sticky top-28">
              <CollegeStatsCard 
                placementRate={profile.placement_rate_percent}
                avgLpa={profile.avg_package_lpa}
                highestLpa={profile.highest_package_lpa}
                totalPlacements={profile.total_placements_via_coresetu}
              />
              
              <div className="mt-8 p-6 rounded-2xl bg-surface-raised border border-white/5">
                <h4 className="text-xs uppercase tracking-widest font-black text-text-muted mb-6">Campus Activity</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-text-muted">Active Hires (This Month)</span>
                    <span className="text-emerald-400 font-bold">42</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-text-muted">Job Seekers Verified</span>
                    <span className="text-text-primary font-bold">{profile.students_on_platform}</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

        </div>
      </main>
    </div>
  );
};

export default CollegeProfile;
