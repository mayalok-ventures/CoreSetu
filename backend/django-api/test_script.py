import os
import sys
import django

# Setup django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'coresetu.settings')

django.setup()

from django.contrib.auth import get_user_model
from apps.verification.models import CandidateProfile, EmploymentVerification, SkillVerification, TestType
from apps.verification.services.trust_score_service import TrustScoreService
from datetime import datetime, timedelta, timezone
from rest_framework.test import APIClient
import json

User = get_user_model()

def run_tests():
    print("--- Test 1: Models Import ---")
    try:
        from candidates.models import CandidateProfile as CP, EmploymentVerification as EV, SkillVerification as SV
        print("Models OK (candidates.models)")
    except ImportError as e:
        print(f"Test 1 Failed: {e}")
        try:
            from apps.verification.models import CandidateProfile as CP, EmploymentVerification as EV, SkillVerification as SV
            print("Models actually located in apps.verification.models")
        except ImportError as e2:
            print(f"Fallback import also failed: {e2}")

    print("\n--- Test 2: Trust score calculation test ---")
    # Clean up old test data
    User.objects.filter(email='test_score@example.com').delete()
    
    user = User.objects.create(email='test_score@example.com', username='test_score')
    candidate = CandidateProfile.objects.create(
        user=user, 
        aadhaar_verified=True, 
        face_liveness_passed=True
    )
    
    now = datetime.now(tz=timezone.utc)
    EmploymentVerification.objects.create(
        candidate=candidate,
        uan_number="123456789012",
        employer_name="Test Corp",
        start_date=(now - timedelta(days=3*365)).date(),
        end_date=now.date(),
        epfo_verified=True,
        verified_at=now
    )
    
    SkillVerification.objects.create(
        candidate=candidate,
        skill_name="Python",
        test_type=TestType.CODING,
        score=80,
        passed=True,
        taken_at=now
    )
    
    res = TrustScoreService().calculate_score(candidate.id)
    print(f"Score: {res['total_score']}, Tier: {res['tier']}")
    
    print("\n--- Test 3: Score decay test ---")
    # 35 days ago
    past_date = now - timedelta(days=35)
    
    SkillVerification.objects.create(
        candidate=candidate,
        skill_name="Sales",
        test_type=TestType.AI_SIMULATION,
        score=90,
        passed=True,
        taken_at=past_date
    )
    
    ev = EmploymentVerification.objects.get(candidate=candidate)
    ev.verified_at = past_date
    ev.save()
    
    res = TrustScoreService().calculate_score(candidate.id)
    print(f"Base score before decay: {res['total_score']}")
    
    decay_res = TrustScoreService().apply_decay(candidate.id)
    print(f"Decay applied: {decay_res['decay_applied']}, New Score: {decay_res['new_score']}, Reason: {decay_res['reason']}")
    
    print("\n--- API Tests Setup ---")
    client = APIClient()
    client.force_authenticate(user=user)

    print("\n--- Test 4: API endpoint test (Aadhaar validation) ---")
    resp4 = client.post('/api/verify/aadhaar/initiate/', data=json.dumps({"aadhaar": "123"}), content_type="application/json")
    print(f"Status Code: {resp4.status_code}")
    print(f"Response: {resp4.content.decode()}")

    print("\n--- Test 5: Rate limit test (Aadhaar) ---")
    # Hit it 4 times
    for i in range(1, 5):
        resp = client.post('/api/verify/aadhaar/initiate/', data=json.dumps({"aadhaar": "123456789012"}), content_type="application/json")
        print(f"Attempt {i}: Status {resp.status_code}")

    print("\n--- Test 6: Public profile privacy test ---")
    # Profile should exist now for "test_score"
    user.profile_type = 'candidate'
    user.save()
    resp6 = client.get(f'/api/profile/{user.username}/')
    print(f"Status Code: {resp6.status_code}")
    if resp6.status_code == 200:
        data6 = resp6.json()
        keys = list(data6.keys())
        print(f"Keys in response: {keys}")
        if 'aadhaar_number' in keys or 'uan_number' in keys or 'raw_epfo_response' in keys:
            print("FAIL: Private data exposed in public profile")
        else:
            print("PASS: Private data not exposed")

    print("\n--- Test 8: EPFO async test ---")
    resp8 = client.post('/api/verify/employment/', data=json.dumps({"uan_number": "123456789012"}), content_type="application/json")
    print(f"POST Status Code: {resp8.status_code}")
    if resp8.status_code == 200:
        task_id = resp8.json().get("task_id")
        print(f"Task ID: {task_id}")
        resp8b = client.get(f'/api/verify/employment/status/?task_id={task_id}')
        print(f"GET Status Code: {resp8b.status_code}")
        print(f"GET Response: {resp8b.content.decode()}")

if __name__ == '__main__':
    run_tests()
