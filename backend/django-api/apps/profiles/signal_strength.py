def calculate_signal_strength(candidate_profile) -> dict:
    score = 0
    breakdown = {}
    
    # Identity verification (20 pts)
    # Using User's verification field if available
    verification = candidate_profile.user.verification or {}
    if verification.get('digilocker') or verification.get('identity_verified'):
        score += 20
        breakdown['identity_verified'] = True
    else:
        breakdown['identity_verified'] = False
        
    # Photo + banner (5 pts)
    if candidate_profile.user.avatar:
        score += 3
    if candidate_profile.user.banner_image:
        score += 2
    breakdown['photos_added'] = bool(candidate_profile.user.avatar)
    
    # Headline + bio + target role (10 pts)
    if candidate_profile.user.headline:
        score += 4
    if candidate_profile.user.bio:
        score += 3
    if candidate_profile.target_role:
        score += 3
    breakdown['bio_complete'] = bool(candidate_profile.user.headline and candidate_profile.user.bio)
    
    # Education (10 pts)
    edu_count = candidate_profile.education.count()
    if edu_count > 0:
        score += 5
    if candidate_profile.education.filter(is_college_verified=True).exists():
        score += 5
    breakdown['education_added'] = edu_count > 0
    
    # Skills (20 pts)
    verified_skills = candidate_profile.skills.exclude(verification_status='claimed').count()
    score += min(verified_skills * 2, 20)
    breakdown['verified_skills_count'] = verified_skills
    
    # Courses completed (15 pts) - Assuming existence of CourseEnrollment or using User.certificates
    # Placeholder for cross-app check:
    # completed = CourseEnrollment.objects.filter(user=candidate_profile.user, is_completed=True).count()
    completed = len(candidate_profile.user.certificates) if candidate_profile.user.certificates else 0
    score += min(completed * 3, 15)
    breakdown['courses_completed'] = completed
    
    # Resume uploaded (10 pts)
    if candidate_profile.user.resume_url:
        score += 10
    breakdown['resume_uploaded'] = bool(candidate_profile.user.resume_url)
    
    # Experience (5 pts)
    if candidate_profile.experiences.exists():
        score += 5
    breakdown['experience_added'] = candidate_profile.experiences.exists()
    
    # Portfolio (5 pts)
    if candidate_profile.portfolio.exists():
        score += 5
    breakdown['portfolio_added'] = candidate_profile.portfolio.exists()
    
    return {
        'signal_strength_percent': min(score, 100),
        'signal_strength_breakdown': breakdown
    }
