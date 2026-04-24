import React, { useState } from 'react';
import TrustPassportHeader from '../shared/TrustPassportHeader';
import ProfileTabNav from '../shared/ProfileTabNav';
import CompanyTrustScoreCard from './CompanyTrustScoreCard';
import BenefitsGrid from './BenefitsGrid';
import CulturePhotosGrid from './CulturePhotosGrid';
import ProfileActionGroup, { ProfileActionButton } from '../shared/ProfileActionButtons';
import { CompanyProfile as CompanyProfileType } from '../../../types/profile.types';

interface CompanyProfileProps {
  profile: CompanyProfileType;
}

const CompanyProfile: React.FC<CompanyProfileProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Company Overview' },
    { id: 'jobs', label: `Jobs (${profile.active_job_count})` },
    { id: 'culture', label: 'Culture & Life' },
  ];

  const headerSignals = [
    { label: 'Employer Status', value: profile.trust_score_status.toUpperCase(), subValue: 'TRUST VERIFIED', variant: (profile.trust_score_status === 'verified' ? 'cyan' : 'gold') as 'cyan' | 'gold' },
    { label: 'Hires via CoreSetu', value: profile.total_hires_via_coresetu, subValue: 'PLACED' },
    { label: 'Active Openings', value: profile.active_job_count, subValue: 'LIVE JOBS' },
    { label: 'Avg Resp. Time', value: `${profile.avg_response_time_days}d`, subValue: 'QUICK' },
  ];

  const headerActions = (
    <ProfileActionGroup>
      {profile.is_own_profile ? (
        <>
          <ProfileActionButton label="Manage Company" variant="secondary" />
          <ProfileActionButton label="Post Job" variant="primary" />
        </>
      ) : (
        <>
          <ProfileActionButton label={profile.is_connected ? 'Connected' : 'Connect'} variant={profile.is_connected ? 'secondary' : 'primary'} />
          <ProfileActionButton label="Message" variant="secondary" />
        </>
      )}
    </ProfileActionGroup>
  );

  return (
    <div className="min-h-screen bg-navy">
      <TrustPassportHeader 
        displayName={profile.display_name}
        headline={profile.tagline || profile.industry}
        location={profile.headquarters}
        category={profile.industry}
        avatarUrl={profile.logo_url}
        bannerUrl={profile.banner_url}
        tier={profile.trust_score_status === 'verified' ? 'gold' : 'unverified'}
        signals={headerSignals}
        actions={headerActions}
        isVerified={profile.is_legally_verified}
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
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">About the Company</h3>
                  <div className="bg-surface-raised/40 p-6 rounded-2xl border border-white/5">
                    <p className="text-text-primary leading-relaxed whitespace-pre-line text-base opacity-90">
                      {profile.description || 'No description provided.'}
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-8 pt-8 border-t border-white/5">
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Company Size</div>
                        <div className="text-sm font-bold text-text-primary">{profile.company_size || 'Not Set'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Founded</div>
                        <div className="text-sm font-bold text-text-primary">{profile.founded_year || 'Not Set'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-text-muted mb-1">Headquarters</div>
                        <div className="text-sm font-bold text-text-primary text-balance">{profile.headquarters}</div>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-6">Employee Benefits</h3>
                  <BenefitsGrid benefits={profile.benefits} />
                </section>
              </>
            )}

            {activeTab === 'jobs' && (
              <section>
                <div className="flex items-center justify-between mb-8">
                   <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted">Active Opportunities</h3>
                </div>
                {/* Jobs grid would go here */}
                <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
                   <p className="text-text-muted">Loading live opportunities...</p>
                </div>
              </section>
            )}

            {activeTab === 'culture' && (
              <section>
                <h3 className="text-xs uppercase tracking-[0.2em] font-black text-text-muted mb-8">Life at {profile.display_name}</h3>
                <CulturePhotosGrid photos={[]} /> {/* Photos would go here */}
              </section>
            )}

          </div>

          <div className="lg:col-span-4 space-y-8">
            <section className="sticky top-28">
              <CompanyTrustScoreCard 
                status={profile.trust_score_status} 
                breakdown={profile.trust_score_breakdown} 
              />
              
              <div className="mt-8 p-6 rounded-2xl bg-surface-raised border border-white/5">
                <h4 className="text-xs uppercase tracking-widest font-black text-text-muted mb-6">Recruitment Performance</h4>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-2">
                      <span className="text-text-muted uppercase">Application Resp. Rate</span>
                      <span className="text-electric">{profile.trust_score_breakdown.response_rate}%</span>
                    </div>
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-electric" style={{ width: `${profile.trust_score_breakdown.response_rate}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-2">
                      <span className="text-text-muted uppercase">Offer Acceptance</span>
                      <span className="text-emerald-400">92%</span>
                    </div>
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-emerald-500" style={{ width: '92%' }} />
                    </div>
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

export default CompanyProfile;
