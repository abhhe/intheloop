import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app
from app.services.seed_service import seed_demo_catalog


@pytest.fixture(scope="module")
def client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    test_engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    seed_db = TestingSessionLocal()
    try:
        seed_demo_catalog(seed_db)
    finally:
        seed_db.close()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    test_engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_health_check(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_register_and_duplicate_email(client: TestClient):
    payload = {
        "full_name": "Aarav Sharma",
        "email": "aarav@college.edu",
        "password": "StrongPassword123!",
    }
    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["user"]["email"] == "aarav@college.edu"
    assert data["user"]["onboarding_completed"] is False

    # Duplicate email
    dup = client.post("/api/v1/auth/register", json=payload)
    assert dup.status_code == 409


def test_invalid_registration_validation(client: TestClient):
    res = client.post(
        "/api/v1/auth/register",
        json={"full_name": "A", "email": "not-an-email", "password": "short"},
    )
    assert res.status_code == 422


def test_login_valid_and_invalid_credentials(client: TestClient):
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "WrongPassword"},
    )
    assert bad.status_code == 401

    good = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "StrongPassword123!"},
    )
    assert good.status_code == 200
    assert "access_token" in good.json()


def test_protected_routes_require_auth(client: TestClient):
    assert client.get("/api/v1/profile/me").status_code == 401
    assert client.get("/api/v1/dashboard/summary").status_code == 401
    assert (
        client.get(
            "/api/v1/profile/me", headers={"Authorization": "Bearer invalid.token.here"}
        ).status_code
        == 401
    )


def test_onboarding_profile_update_and_persistence(client: TestClient):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "StrongPassword123!"},
    )
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    onboarding_payload = {
        "full_name": "Aarav Sharma",
        "college_name": "IIT Hyderabad",
        "degree": "B.Tech",
        "branch": "Computer Science & Engineering",
        "academic_year": 2,
        "skills": [
            {"name": "Python", "category": "Language", "proficiency": "Intermediate", "proficiency_level": 3},
            {"name": "C", "category": "Language", "proficiency": "Intermediate", "proficiency_level": 3},
        ],
        "career_interests": ["AI/ML", "Backend Systems"],
        "preferred_roles": ["AI/ML Engineer", "Software Engineer"],
        "learning_goal": "Master DSA and build 2 end-to-end ML projects",
        "timeline_months": 6,
    }
    res = client.post("/api/v1/profile/onboarding", json=onboarding_payload, headers=headers)
    assert res.status_code == 200
    body = res.json()
    assert body["onboarding_completed"] is True
    assert body["education"][0]["college_name"] == "IIT Hyderabad"
    assert len(body["skills"]) == 2
    assert body["profile"]["readiness_score"] > 0

    # Update profile
    upd = client.put(
        "/api/v1/profile/me",
        json={"github_username": "aarav-dev", "bio": "2nd year CSE student exploring AI/ML."},
        headers=headers,
    )
    assert upd.status_code == 200
    assert upd.json()["profile"]["github_username"] == "aarav-dev"

    # Dashboard summary reflects persisted DB state
    dash = client.get("/api/v1/dashboard/summary", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["stats"]["skills_count"] == 2
    assert len(dash.json()["recent_activity"]) >= 2


def test_user_isolation(client: TestClient):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Priya Nair",
            "email": "priya@college.edu",
            "password": "AnotherPassword123!",
        },
    )
    assert reg.status_code == 201
    priya_headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}
    priya_profile = client.get("/api/v1/profile/me", headers=priya_headers).json()
    assert priya_profile["email"] == "priya@college.edu"
    assert len(priya_profile["skills"]) == 0


def test_forgot_reset_password_and_logout(client: TestClient):
    forgot = client.post("/api/v1/auth/forgot-password", json={"email": "aarav@college.edu"})
    assert forgot.status_code == 200
    dev_token = forgot.json().get("dev_reset_token")
    assert dev_token is not None

    bad_reset = client.post(
        "/api/v1/auth/reset-password",
        json={"token": "invalid-reset-token-value", "new_password": "NewPassword123!"},
    )
    assert bad_reset.status_code == 400

    good_reset = client.post(
        "/api/v1/auth/reset-password",
        json={"token": dev_token, "new_password": "NewPassword123!"},
    )
    assert good_reset.status_code == 200

    # Login with new password and logout
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    out = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert out.status_code == 200


def test_discover_roadmap_learn_opportunities_and_isolation(client: TestClient):
    # Login as Aarav (onboarded with Python, C, AI/ML)
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    assert login_a.status_code == 200
    headers_a = {"Authorization": f"Bearer {login_a.json()['access_token']}"}

    # Login as Priya (separate student)
    login_b = client.post(
        "/api/v1/auth/login",
        json={"email": "priya@college.edu", "password": "AnotherPassword123!"},
    )
    assert login_b.status_code == 200
    headers_b = {"Authorization": f"Bearer {login_b.json()['access_token']}"}

    # 1. Discover analysis
    disc = client.get("/api/v1/discover/analysis", headers=headers_a)
    assert disc.status_code == 200
    disc_data = disc.json()
    assert "Python" in disc_data["student_skills"]
    assert len(disc_data["roles"]) >= 4

    # 2. Roadmap creation, milestone toggle, custom milestone, and cross-user isolation
    rm = client.post(
        "/api/v1/roadmap",
        json={
            "title": "AI/ML Prep Roadmap",
            "target_role": "AI/ML Engineer",
            "seed_from_skill_gaps": True,
        },
        headers=headers_a,
    )
    assert rm.status_code == 201
    rm_data = rm.json()
    assert rm_data["total_count"] >= 2
    first_ms_id = rm_data["milestones"][0]["id"]

    # Priya cannot modify or delete Aarav's milestone
    assert (
        client.patch(
            f"/api/v1/roadmap/milestones/{first_ms_id}",
            json={"status": "completed"},
            headers=headers_b,
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/roadmap/milestones/{first_ms_id}", headers=headers_b
        ).status_code
        == 404
    )

    # Aarav completes the milestone
    upd_ms = client.patch(
        f"/api/v1/roadmap/milestones/{first_ms_id}",
        json={"status": "completed"},
        headers=headers_a,
    )
    assert upd_ms.status_code == 200
    assert upd_ms.json()["status"] == "completed"

    # 3. Learn & Upskill: seeded resources + personal progress + isolation
    resources = client.get("/api/v1/learn/resources?track=DSA", headers=headers_a)
    assert resources.status_code == 200

    prog = client.post(
        "/api/v1/learn/progress",
        json={
            "topic": "DSA: Trees & Graphs",
            "track": "DSA",
            "status": "in_progress",
            "progress_pct": 40,
        },
        headers=headers_a,
    )
    assert prog.status_code == 201
    prog_id = prog.json()["id"]

    assert (
        client.patch(
            f"/api/v1/learn/progress/{prog_id}",
            json={"status": "completed"},
            headers=headers_b,
        ).status_code
        == 404
    )

    prog_done = client.patch(
        f"/api/v1/learn/progress/{prog_id}",
        json={"status": "completed"},
        headers=headers_a,
    )
    assert prog_done.status_code == 200
    assert prog_done.json()["progress_pct"] == 100

    # 4. Opportunities: list seeded catalog and persist saved/applied status
    opps = client.get("/api/v1/opportunities", headers=headers_a)
    assert opps.status_code == 200
    opp_list = opps.json()
    if opp_list:
        opp_id = opp_list[0]["id"]
        save_opp = client.put(
            f"/api/v1/opportunities/{opp_id}/status",
            json={"status": "saved"},
            headers=headers_a,
        )
        assert save_opp.status_code == 200
        assert save_opp.json()["status"] == "saved"

    # 5. Dashboard summary reflects roadmap & opportunity counts
    dash = client.get("/api/v1/dashboard/summary", headers=headers_a)
    assert dash.status_code == 200
    assert dash.json()["stats"]["roadmap_completed"] == 1
    assert dash.json()["stats"]["roadmap_total"] >= 2


def test_task1_auth_guards_persistence_and_full_crud(client: TestClient):
    # 1. Unauthenticated requests to all Task 1 endpoints must return 401
    assert client.get("/api/v1/discover/analysis").status_code == 401
    assert client.get("/api/v1/roadmap").status_code == 401
    assert client.post("/api/v1/roadmap", json={"title": "X", "target_role": "Y"}).status_code == 401
    assert client.get("/api/v1/learn/resources").status_code == 401
    assert client.get("/api/v1/learn/progress").status_code == 401
    assert client.get("/api/v1/opportunities").status_code == 401

    # 2. Login as Aarav, add custom milestone, verify idempotent resource tracking, mark opportunity applied
    login_a1 = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    assert login_a1.status_code == 200
    headers_a1 = {"Authorization": f"Bearer {login_a1.json()['access_token']}"}

    roadmaps = client.get("/api/v1/roadmap", headers=headers_a1).json()
    assert len(roadmaps) >= 1
    rm_id = roadmaps[0]["id"]

    added_ms = client.post(
        f"/api/v1/roadmap/{rm_id}/milestones",
        json={"title": "Implement Binary Search Trees", "phase_type": "weekly"},
        headers=headers_a1,
    )
    assert added_ms.status_code == 201
    added_ms_id = added_ms.json()["id"]

    # Idempotent resource tracking check
    resources = client.get("/api/v1/learn/resources", headers=headers_a1).json()
    if resources:
        res_id = resources[0]["id"]
        first_track = client.post(
            "/api/v1/learn/progress",
            json={"resource_id": res_id, "topic": resources[0]["title"], "track": resources[0]["track"], "status": "in_progress", "progress_pct": 20},
            headers=headers_a1,
        )
        second_track = client.post(
            "/api/v1/learn/progress",
            json={"resource_id": res_id, "topic": resources[0]["title"], "track": resources[0]["track"], "status": "in_progress", "progress_pct": 20},
            headers=headers_a1,
        )
        assert first_track.status_code == 201
        assert second_track.status_code == 201
        assert first_track.json()["id"] == second_track.json()["id"]

    # Opportunity isolation: Priya should NOT see Aarav's saved status
    login_b = client.post(
        "/api/v1/auth/login",
        json={"email": "priya@college.edu", "password": "AnotherPassword123!"},
    )
    headers_b = {"Authorization": f"Bearer {login_b.json()['access_token']}"}
    opps_b = client.get("/api/v1/opportunities", headers=headers_b).json()
    assert all(o["application_status"] is None for o in opps_b)

    # Logout Aarav and login again -> verify roadmap, learning progress, and opportunity status persist
    assert client.post("/api/v1/auth/logout", headers=headers_a1).status_code == 200

    login_a2 = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    assert login_a2.status_code == 200
    headers_a2 = {"Authorization": f"Bearer {login_a2.json()['access_token']}"}

    persisted_roadmaps = client.get("/api/v1/roadmap", headers=headers_a2).json()
    milestone_ids = [m["id"] for m in persisted_roadmaps[0]["milestones"]]
    assert added_ms_id in milestone_ids

    persisted_progress = client.get("/api/v1/learn/progress", headers=headers_a2).json()
    assert len(persisted_progress) >= 1

    # Delete custom milestone & verify removal
    assert client.delete(f"/api/v1/roadmap/milestones/{added_ms_id}", headers=headers_a2).status_code == 204
    after_delete = client.get("/api/v1/roadmap", headers=headers_a2).json()
    assert added_ms_id not in [m["id"] for m in after_delete[0]["milestones"]]


def test_task2_build_showcase_and_professional_identity(client: TestClient):
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    assert login_a.status_code == 200
    headers_a = {"Authorization": f"Bearer {login_a.json()['access_token']}"}

    login_b = client.post(
        "/api/v1/auth/login",
        json={"email": "priya@college.edu", "password": "AnotherPassword123!"},
    )
    assert login_b.status_code == 200
    headers_b = {"Authorization": f"Bearer {login_b.json()['access_token']}"}

    # 1. Project recommendations
    recs = client.get("/api/v1/projects/recommendations", headers=headers_a)
    assert recs.status_code == 200
    assert len(recs.json()) >= 3

    # 2. Invalid GitHub URL rejected (422)
    bad_proj = client.post(
        "/api/v1/projects",
        json={
            "title": "Bad Repo Project",
            "difficulty": "Beginner",
            "technologies": ["Python"],
            "github_url": "https://example.com/not-github",
            "status": "planned",
            "is_public": True,
        },
        headers=headers_a,
    )
    assert bad_proj.status_code == 422

    # 3. Create valid project, edit to completed, verify portfolio visibility & cross-user isolation
    proj = client.post(
        "/api/v1/projects",
        json={
            "title": "Python Expense Analyzer",
            "description": "Analyzes monthly student expenses.",
            "difficulty": "Beginner",
            "technologies": ["Python", "Pandas"],
            "github_url": "https://github.com/aarav-dev/expense-analyzer",
            "status": "in_progress",
            "start_date": "2026-10-01",
            "is_public": True,
        },
        headers=headers_a,
    )
    assert proj.status_code == 201
    proj_id = proj.json()["id"]

    # Priya cannot edit or delete Aarav's project
    assert (
        client.patch(
            f"/api/v1/projects/{proj_id}", json={"status": "completed"}, headers=headers_b
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/projects/{proj_id}", headers=headers_b).status_code == 404

    # Not in public portfolio yet while in_progress
    pub_before = client.get("/api/v1/projects?public_only=true", headers=headers_a).json()
    assert proj_id not in [p["id"] for p in pub_before]

    # Mark completed -> appears in public portfolio
    upd_proj = client.patch(
        f"/api/v1/projects/{proj_id}",
        json={"status": "completed", "completion_date": "2026-11-15"},
        headers=headers_a,
    )
    assert upd_proj.status_code == 200
    pub_after = client.get("/api/v1/projects?public_only=true", headers=headers_a).json()
    assert proj_id in [p["id"] for p in pub_after]

    # 4. Resume upload validation, download, analysis, isolation, and delete
    bad_ext = client.post(
        "/api/v1/identity/resumes/upload",
        files={"file": ("malware.exe", b"binary", "application/octet-stream")},
        data={"title": "Bad File"},
        headers=headers_a,
    )
    assert bad_ext.status_code == 400

    resume_text = b"Education: B.Tech CSE\nSkills: Python, C, SQL\nProjects: Built Expense Analyzer on github.com/aarav-dev"
    up = client.post(
        "/api/v1/identity/resumes/upload",
        files={"file": ("aarav_resume.txt", resume_text, "text/plain")},
        data={"title": "Aarav Resume 2026"},
        headers=headers_a,
    )
    assert up.status_code == 201
    resume_id = up.json()["id"]

    # Download works for owner, 404 for another student
    dl_a = client.get(f"/api/v1/identity/resumes/{resume_id}/download", headers=headers_a)
    assert dl_a.status_code == 200
    assert b"B.Tech CSE" in dl_a.content
    assert client.get(f"/api/v1/identity/resumes/{resume_id}/download", headers=headers_b).status_code == 404

    # Analyze resume & verify persistence
    analysis = client.post(f"/api/v1/identity/resumes/{resume_id}/analyze", headers=headers_a)
    assert analysis.status_code == 200
    a_data = analysis.json()
    assert a_data["detected_sections"]["education"] is True
    assert a_data["detected_sections"]["skills"] is True
    assert "Python" in a_data["matched_role_skills"]

    resumes_list = client.get("/api/v1/identity/resumes", headers=headers_a).json()
    assert resumes_list[0]["latest_analysis"] is not None

    # Delete resume & project cleanup
    assert client.delete(f"/api/v1/identity/resumes/{resume_id}", headers=headers_a).status_code == 204
    assert client.delete(f"/api/v1/projects/{proj_id}", headers=headers_a).status_code == 204

    # 5. LinkedIn URL validation & update
    bad_li = client.put(
        "/api/v1/identity/linkedin",
        json={"linkedin_url": "https://twitter.com/not-linkedin"},
        headers=headers_a,
    )
    assert bad_li.status_code == 422

    good_li = client.put(
        "/api/v1/identity/linkedin",
        json={
            "linkedin_url": "https://linkedin.com/in/aarav-sharma-cse",
            "headline": "2nd Year CSE • Python & AI/ML",
        },
        headers=headers_a,
    )
    assert good_li.status_code == 200
    assert good_li.json()["linkedin_url"] == "https://linkedin.com/in/aarav-sharma-cse"


def test_task3_internships_jobs_matching_tracking_and_interview_prep(client: TestClient):
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    assert login_a.status_code == 200
    headers_a = {"Authorization": f"Bearer {login_a.json()['access_token']}"}

    login_b = client.post(
        "/api/v1/auth/login",
        json={"email": "priya@college.edu", "password": "AnotherPassword123!"},
    )
    assert login_b.status_code == 200
    headers_b = {"Authorization": f"Bearer {login_b.json()['access_token']}"}

    # 1. List, search, and filter jobs/internships
    all_jobs = client.get("/api/v1/jobs", headers=headers_a)
    assert all_jobs.status_code == 200
    jobs_data = all_jobs.json()
    assert len(jobs_data) >= 2
    assert all("match_score" in j and "match_explanation" in j for j in jobs_data)

    # Filter by work_mode=Remote
    remote_jobs = client.get("/api/v1/jobs?work_mode=Remote", headers=headers_a).json()
    assert all(j["work_mode"].lower() == "remote" for j in remote_jobs)

    # Empty search result
    empty_res = client.get("/api/v1/jobs?q=nonexistentrole999", headers=headers_a)
    assert empty_res.status_code == 200
    assert empty_res.json() == []

    # 2. Invalid external URL rejected on manual application
    bad_app = client.post(
        "/api/v1/jobs/applications",
        json={
            "custom_company": "Acme Corp",
            "custom_role": "Backend Intern",
            "external_url": "ftp://invalid-scheme",
            "status": "applied",
        },
        headers=headers_a,
    )
    assert bad_app.status_code == 422

    # 3. Create manual application, update status/notes, verify isolation, and delete
    manual_app = client.post(
        "/api/v1/jobs/applications",
        json={
            "custom_company": "Google",
            "custom_role": "STEP Intern",
            "custom_location": "Bengaluru",
            "external_url": "https://careers.google.com/",
            "status": "applied",
            "applied_at": "2026-11-20",
            "follow_up_date": "2026-12-05",
            "notes": "Submitted resume.",
        },
        headers=headers_a,
    )
    assert manual_app.status_code == 201
    app_id = manual_app.json()["id"]

    # Priya cannot update or delete Aarav's application
    assert (
        client.patch(
            f"/api/v1/jobs/applications/{app_id}",
            json={"status": "interview"},
            headers=headers_b,
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/jobs/applications/{app_id}", headers=headers_b).status_code == 404

    # Aarav updates status to assessment -> interview
    upd_app = client.patch(
        f"/api/v1/jobs/applications/{app_id}",
        json={"status": "assessment", "notes": "OA link received."},
        headers=headers_a,
    )
    assert upd_app.status_code == 200
    assert upd_app.json()["status"] == "assessment"

    # 4. Interview prep grounded in role & student's skills
    first_job_id = jobs_data[0]["id"]
    prep = client.post(f"/api/v1/jobs/{first_job_id}/interview-prep", headers=headers_a)
    assert prep.status_code == 200
    prep_json = prep.json()
    assert len(prep_json["questions"]) >= 3
    assert "Python" in prep_json["grounded_skills"]

    # Cleanup manual application
    assert client.delete(f"/api/v1/jobs/applications/{app_id}", headers=headers_a).status_code == 204


def test_task4_ai_career_agent_and_personalization(client: TestClient):
    # 1. Auth required
    assert client.get("/api/v1/agent/overview").status_code == 401
    assert client.get("/api/v1/agent/history").status_code == 401
    assert client.post("/api/v1/agent/chat", json={"message": "Hello"}).status_code == 401

    # Login Aarav (onboarded) and Priya (not onboarded)
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    headers_a = {"Authorization": f"Bearer {login_a.json()['access_token']}"}

    login_b = client.post(
        "/api/v1/auth/login",
        json={"email": "priya@college.edu", "password": "AnotherPassword123!"},
    )
    headers_b = {"Authorization": f"Bearer {login_b.json()['access_token']}"}

    # 2. Personalized Next Best Action differs between student profiles
    ov_a = client.get("/api/v1/agent/overview", headers=headers_a).json()
    ov_b = client.get("/api/v1/agent/overview", headers=headers_b).json()
    assert ov_b["next_best_action"]["module_name"] == "Onboarding"
    assert ov_a["next_best_action"]["module_name"] != "Onboarding"
    assert ov_a["next_best_action"]["href"].startswith("/dashboard/")

    # 3. Invalid prompt validation
    assert client.post("/api/v1/agent/chat", json={"message": "a"}, headers=headers_a).status_code == 422
    assert client.post("/api/v1/agent/chat", json={"message": "x" * 1600}, headers=headers_a).status_code == 422

    # 4. Questions covering all 8 modules & fallback behavior
    prompts = [
        ("Which career path suits my current skills?", "/dashboard/discover"),
        ("What should I learn next?", "/dashboard/learn"),
        ("What should I complete this week?", "/dashboard/roadmap"),
        ("Which projects should I build?", "/dashboard/build"),
        ("Which hackathons or events should I check?", "/dashboard/opportunities"),
        ("How can I improve my resume?", "/dashboard/identity"),
        ("Which internships match my profile?", "/dashboard/jobs"),
    ]
    for question, expected_href in prompts:
        res = client.post("/api/v1/agent/chat", json={"message": question}, headers=headers_a)
        assert res.status_code == 200
        body = res.json()
        assert body["source_mode"] in {"gemini_ai", "deterministic_fallback"}
        assert len(body["reply"]) > 20
        assert any(act["href"] == expected_href for act in body["recommended_actions"])

    # 5. History persistence & cross-user isolation
    hist_a = client.get("/api/v1/agent/history", headers=headers_a).json()
    hist_b = client.get("/api/v1/agent/history", headers=headers_b).json()
    assert len(hist_a) == len(prompts) * 2
    assert len(hist_b) == 0

    # Clear Aarav's history
    assert client.delete("/api/v1/agent/history", headers=headers_a).status_code == 204
    assert client.get("/api/v1/agent/history", headers=headers_a).json() == []


def test_task5_complete_10_step_student_journey(client: TestClient):
    # 1. Register & log in
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Kiran Verma",
            "email": "kiran@college.edu",
            "password": "JourneyPassword123!",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 2. Complete student onboarding
    onb = client.post(
        "/api/v1/profile/onboarding",
        json={
            "full_name": "Kiran Verma",
            "college_name": "BITS Pilani",
            "degree": "B.E.",
            "branch": "CSE",
            "academic_year": 2,
            "skills": [
                {"name": "Python", "category": "Language", "proficiency": "Intermediate", "proficiency_level": 3},
                {"name": "C", "category": "Language", "proficiency": "Intermediate", "proficiency_level": 3},
            ],
            "career_interests": ["AI / Machine Learning"],
            "preferred_roles": ["AI/ML Engineer"],
            "learning_goal": "Learn NumPy/Pandas and build an ML project",
            "timeline_months": 6,
        },
        headers=headers,
    )
    assert onb.status_code == 200
    assert onb.json()["onboarding_completed"] is True

    # 3. Discover suitable career paths
    disc = client.get("/api/v1/discover/analysis", headers=headers)
    assert disc.status_code == 200
    assert disc.json()["roles"][0]["role"] == "AI/ML Engineer"

    # 4. View and update career roadmap
    rm = client.post(
        "/api/v1/roadmap",
        json={"title": "AI/ML Roadmap", "target_role": "AI/ML Engineer", "seed_from_skill_gaps": True},
        headers=headers,
    )
    assert rm.status_code == 201
    ms_id = rm.json()["milestones"][0]["id"]
    assert client.patch(f"/api/v1/roadmap/milestones/{ms_id}", json={"status": "completed"}, headers=headers).status_code == 200

    # 5. Access learning resources & track progress
    res_list = client.get("/api/v1/learn/resources", headers=headers).json()
    assert len(res_list) >= 1
    assert client.post(
        "/api/v1/learn/progress",
        json={"resource_id": res_list[0]["id"], "topic": res_list[0]["title"], "track": res_list[0]["track"], "status": "in_progress", "progress_pct": 50},
        headers=headers,
    ).status_code == 201

    # 6. Create and manage projects
    proj = client.post(
        "/api/v1/projects",
        json={"title": "ML Classifier", "difficulty": "Beginner", "technologies": ["Python", "Scikit-learn"], "status": "completed", "is_public": True},
        headers=headers,
    )
    assert proj.status_code == 201

    # 7. Update resume & professional identity
    up_res = client.post(
        "/api/v1/identity/resumes/upload",
        files={"file": ("kiran.txt", b"Education: B.E. CSE\nSkills: Python, C\nProjects: ML Classifier", "text/plain")},
        data={"title": "Kiran Resume"},
        headers=headers,
    )
    assert up_res.status_code == 201
    assert client.post(f"/api/v1/identity/resumes/{up_res.json()['id']}/analyze", headers=headers).status_code == 200
    assert client.put("/api/v1/identity/linkedin", json={"linkedin_url": "https://linkedin.com/in/kiran-verma"}, headers=headers).status_code == 200

    # 8 & 9. Discover/filter opportunities, save & track applications
    jobs = client.get("/api/v1/jobs?work_mode=Remote", headers=headers).json()
    assert len(jobs) >= 1
    assert client.post(
        "/api/v1/jobs/applications",
        json={"opportunity_id": jobs[0]["id"], "status": "applied", "notes": "Applied for summer term"},
        headers=headers,
    ).status_code == 201

    # 10. Use AI Career Agent & verify persistence after logout/login
    chat = client.post("/api/v1/agent/chat", json={"message": "What should I learn next?"}, headers=headers)
    assert chat.status_code == 200

    assert client.post("/api/v1/auth/logout", headers=headers).status_code == 200
    relogin = client.post("/api/v1/auth/login", json={"email": "kiran@college.edu", "password": "JourneyPassword123!"})
    assert relogin.status_code == 200
    re_headers = {"Authorization": f"Bearer {relogin.json()['access_token']}"}

    dash = client.get("/api/v1/dashboard/summary", headers=re_headers).json()
    assert dash["stats"]["roadmap_completed"] == 1
    assert dash["stats"]["projects_count"] == 1
    assert dash["stats"]["saved_opportunities_count"] == 1
    assert len(client.get("/api/v1/agent/history", headers=re_headers).json()) == 2


def test_security_hardening_magic_bytes_prod_secret_rate_limit_and_health(client: TestClient):
    from pydantic import ValidationError
    from app.core.config import DEV_JWT_PLACEHOLDER, Settings
    from app.core.rate_limit import SlidingWindowRateLimiter

    # 1. Production JWT placeholder rejected
    with pytest.raises(ValidationError):
        Settings(ENVIRONMENT="production", JWT_SECRET_KEY=DEV_JWT_PLACEHOLDER, _env_file=None)

    # 2. Rate limiter enforces 429 after max requests
    limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=60, scope="test")
    class DummyClient:
        host = "10.0.0.1"
    class DummyReq:
        client = DummyClient()
    limiter(DummyReq())
    limiter(DummyReq())
    from fastapi import HTTPException
    with pytest.raises(HTTPException) as exc_info:
        limiter(DummyReq())
    assert exc_info.value.status_code == 429

    # 3. Spoofed PDF & binary text upload rejected
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "NewPassword123!"},
    )
    headers_a = {"Authorization": f"Bearer {login_a.json()['access_token']}"}

    spoofed_pdf = client.post(
        "/api/v1/identity/resumes/upload",
        files={"file": ("spoofed.pdf", b"not-a-real-pdf-header", "application/pdf")},
        data={"title": "Fake PDF"},
        headers=headers_a,
    )
    assert spoofed_pdf.status_code == 400

    binary_txt = client.post(
        "/api/v1/identity/resumes/upload",
        files={"file": ("binary.txt", b"hello\x00world", "text/plain")},
        data={"title": "Binary Text"},
        headers=headers_a,
    )
    assert binary_txt.status_code == 400

    # 4. Opportunities search filter
    opp_search = client.get("/api/v1/opportunities?q=nonexistent_opp_xyz", headers=headers_a)
    assert opp_search.status_code == 200
    assert opp_search.json() == []
