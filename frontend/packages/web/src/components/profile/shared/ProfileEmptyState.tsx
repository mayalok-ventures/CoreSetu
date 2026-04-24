import React from 'react';

type EmptyStateType = 'endorsements' | 'portfolio' | 'jobs' | 'courses' | 'outcomes';

interface ProfileEmptyStateProps {
  type: EmptyStateType;
  isOwn: boolean;
}

const emptyStateContent: Record<EmptyStateType, { own: string; public: string }> = {
  endorsements: {
    own: 'No endorsements yet. Request one from a recruiter who interviewed you.',
    public: 'No endorsements to display yet.',
  },
  portfolio: {
    own: 'No portfolio items yet. Add your best work to strengthen your hiring signal.',
    public: 'No portfolio items to display yet.',
  },
  jobs: {
    own: 'No active job posts. Post your first opening to start receiving applications.',
    public: 'No active job openings at this time.',
  },
  courses: {
    own: 'No courses published yet. Create your first course to start building your learner community.',
    public: 'No courses available yet.',
  },
  outcomes: {
    own: 'Outcome data will appear as students complete courses and get hired.',
    public: 'Outcome data will appear as students complete courses and get hired.',
  },
};

const ProfileEmptyState: React.FC<ProfileEmptyStateProps> = ({ type, isOwn }) => {
  const content = emptyStateContent[type];

  return (
    <div className="py-16 text-center border-2 border-dashed border-white/5 rounded-3xl">
      <p className="text-text-muted text-sm max-w-md mx-auto">
        {isOwn ? content.own : content.public}
      </p>
    </div>
  );
};

export default ProfileEmptyState;
