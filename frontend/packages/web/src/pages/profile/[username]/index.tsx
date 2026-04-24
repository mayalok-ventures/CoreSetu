import React from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import Head from 'next/head';
import { FiShield, FiCheckCircle, FiBriefcase, FiAward, FiClock, FiLinkedin } from 'react-icons/fi';

// ---------------------------------------------------------------------------
// Types & API Fetcher
// ---------------------------------------------------------------------------
interface VerifiedSkill {
  skill_name: string;
  score: number;
  test_type: string;
}

interface PublicTrustProfile {
  display_name: string;
  trust_score: number;
  trust_tier: 'NONE' | 'SILVER' | 'GOLD' | 'APEX';
  aadhaar_verified: boolean;
  total_verified_experience_years: number;
  skills_verified: VerifiedSkill[];
  last_verified_at: string | null;
}

const fetcher = (url: string) => fetch(url).then((res) => {
  if (!res.ok) throw new Error('Profile not found');
  return res.json();
});

import Layout from '../../../components/layout/Layout';

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------
export default function PublicTrustProfilePage() {
  const router = useRouter();
  const { username } = router.query;

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  const { data, error, isLoading } = useSWR<PublicTrustProfile>(
    username ? `${API_URL}/api/profile/${username}/` : null,
    fetcher
  );

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-screen bg-navy flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
        </div>
      </Layout>
    );
  }

  if (error || !data) {
    return (
      <Layout>
        <div className="min-h-screen bg-navy flex flex-col items-center justify-center p-6 text-center">
          <FiShield className="w-16 h-16 text-navy-800 mb-4" />
          <h1 className="text-2xl font-bold text-text-primary mb-2">Profile Not Found</h1>
          <p className="text-text-muted">This trust profile does not exist or has been deactivated.</p>
        </div>
      </Layout>
    );
  }

  // Tier Styling Logic
  const tierColors = {
    NONE: 'text-text-muted bg-surface-raised border-surface-raised',
    SILVER: 'text-slate-300 bg-slate-800 border-slate-700',
    GOLD: 'text-trustGold bg-trustGold/10 border-trustGold/30 shadow-[0_0_15px_rgba(245,166,35,0.1)]',
    APEX: 'text-brand-400 bg-brand-900/30 border-brand-500/50 shadow-[0_0_20px_rgba(45,212,191,0.2)]',
  };

  return (
    <Layout>
      <div className="min-h-screen bg-navy text-text-primary p-4 md:p-10 font-body">
        <Head>
          <title>{data.display_name} | Verified Trust Profile</title>
          <meta name="description" content={`View ${data.display_name}'s verified credentials, employment history, and skills on CoreSetu.`} />
        </Head>

        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
          
          {/* Profile Header & Trust Score */}
          <div className="bg-surface-raised rounded-3xl p-8 border border-navy-800 flex flex-col md:flex-row items-center md:items-start justify-between gap-8 shadow-2xl relative overflow-hidden">
            
            {data.trust_tier === 'APEX' && (
              <div className="absolute inset-0 bg-gradient-to-r from-brand-500/10 to-transparent pointer-events-none"></div>
            )}

            <div className="flex-1 text-center md:text-left z-10">
              <h1 className="text-3xl md:text-4xl font-heading font-bold mb-2">{data.display_name}</h1>
              <p className="text-text-muted flex items-center justify-center md:justify-start gap-2 text-sm uppercase tracking-widest font-bold">
                <FiShield className="text-brand-500" /> CoreSetu Verified Candidate
              </p>

              <div className="mt-8 flex flex-wrap justify-center md:justify-start gap-4">
                {data.last_verified_at && (
                  <div className="px-4 py-2 bg-navy rounded-full border border-navy-800 text-xs text-text-muted flex items-center gap-2">
                    <FiClock /> Last Verified: {new Date(data.last_verified_at).toLocaleDateString()}
                  </div>
                )}
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : `https://coresetu.in/profile/${username}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#0A66C2] hover:bg-[#004182] rounded-full text-xs text-white font-bold flex items-center gap-2 transition-colors"
                >
                  <FiLinkedin /> Share on LinkedIn
                </a>
              </div>
            </div>

            <div className={`shrink-0 w-48 h-48 rounded-full border-4 flex flex-col items-center justify-center z-10 ${tierColors[data.trust_tier]}`}>
              <div className="text-5xl font-black font-heading tracking-tighter">{data.trust_score}</div>
              <div className="text-sm font-bold tracking-widest mt-1">{data.trust_tier} TIER</div>
            </div>
          </div>

          {/* Verification Signals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Identity & Experience */}
            <div className="space-y-6">
              <div className="bg-surface-raised p-6 rounded-2xl border border-navy-800">
                <div className="flex items-center gap-3 mb-4">
                  <FiCheckCircle className="w-6 h-6 text-brand-500" />
                  <h3 className="text-xl font-bold font-heading">Identity Status</h3>
                </div>
                <div className="flex items-center justify-between p-4 bg-navy rounded-xl border border-navy-800">
                  <span className="text-text-muted">Aadhaar & Liveness</span>
                  {data.aadhaar_verified ? (
                    <span className="px-3 py-1 bg-green-500/10 text-green-400 text-xs font-bold uppercase rounded-full border border-green-500/20">Verified</span>
                  ) : (
                    <span className="px-3 py-1 bg-red-500/10 text-red-400 text-xs font-bold uppercase rounded-full border border-red-500/20">Unverified</span>
                  )}
                </div>
              </div>

              <div className="bg-surface-raised p-6 rounded-2xl border border-navy-800">
                <div className="flex items-center gap-3 mb-4">
                  <FiBriefcase className="w-6 h-6 text-electric-500" />
                  <h3 className="text-xl font-bold font-heading">Verified Experience</h3>
                </div>
                <div className="p-6 bg-navy rounded-xl border border-navy-800 text-center">
                  <div className="text-4xl font-black text-text-primary mb-1">{data.total_verified_experience_years} <span className="text-xl text-text-muted font-normal">Years</span></div>
                  <div className="text-xs text-text-muted uppercase tracking-widest">Backed by EPFO Records</div>
                </div>
              </div>
            </div>

            {/* Skills Validation */}
            <div className="bg-surface-raised p-6 rounded-2xl border border-navy-800">
              <div className="flex items-center gap-3 mb-6">
                <FiAward className="w-6 h-6 text-trustGold" />
                <h3 className="text-xl font-bold font-heading">Validated Skills</h3>
              </div>
              
              {data.skills_verified.length === 0 ? (
                <div className="text-center p-8 border border-dashed border-navy-700 rounded-xl text-text-muted">
                  No verified skills on record.
                </div>
              ) : (
                <div className="space-y-4">
                  {data.skills_verified.map((skill, index) => (
                    <div key={index} className="p-4 bg-navy rounded-xl border border-navy-800 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-text-primary text-lg">{skill.skill_name}</div>
                        <div className="text-xs text-text-muted uppercase mt-1 tracking-widest">{skill.test_type.replace('_', ' ')}</div>
                      </div>
                      <div className="w-12 h-12 rounded-full border-2 border-trustGold/50 flex items-center justify-center text-trustGold font-bold shadow-[0_0_10px_rgba(245,166,35,0.1)]">
                        {skill.score}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </Layout>
  );
}
