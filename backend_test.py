#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class FlexiPoseAPITester:
    def __init__(self, base_url="https://flexipose-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()  # Use session to handle cookies automatically
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
            
        if self.session_token:
            test_headers['Authorization'] = f'Bearer {self.session_token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, cookies={'session_token': self.session_token} if self.session_token else None)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, cookies={'session_token': self.session_token} if self.session_token else None)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, cookies={'session_token': self.session_token} if self.session_token else None)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, cookies={'session_token': self.session_token} if self.session_token else None)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    'test': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'endpoint': endpoint
                })

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'error': str(e),
                'endpoint': endpoint
            })
            return False, {}

    def test_user_registration(self, email, password, name, role):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "api/auth/register",
            200,
            data={
                "email": email,
                "password": password,
                "name": name,
                "role": role
            }
        )
        if success and 'user_id' in response:
            self.user_data = response
            print(f"   Registered user: {response.get('name')} ({response.get('role')})")
            return True
        return False

    def test_user_login(self, email, password):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "api/auth/login",
            200,
            data={
                "email": email,
                "password": password
            }
        )
        if success and 'user_id' in response:
            self.user_data = response
            print(f"   Logged in user: {response.get('name')} ({response.get('role')})")
            return True
        return False

    def test_auth_me(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "api/auth/me",
            200
        )
        return success

    def test_create_yoga_routine(self):
        """Test creating a yoga routine"""
        routine_data = {
            "title": "Test Morning Flow",
            "description": "A gentle morning yoga routine",
            "difficulty": "beginner",
            "estimated_duration": 20,
            "poses": [
                {
                    "name": "Mountain Pose",
                    "instructions": "Stand tall with feet hip-width apart",
                    "duration_seconds": 30,
                    "order": 0
                },
                {
                    "name": "Forward Fold",
                    "instructions": "Fold forward from the hips",
                    "duration_seconds": 45,
                    "order": 1
                }
            ],
            "is_draft": False
        }
        
        success, response = self.run_test(
            "Create Yoga Routine",
            "POST",
            "api/routines/yoga",
            201,
            data=routine_data
        )
        if success and 'routine_id' in response:
            print(f"   Created routine: {response.get('title')}")
            return response.get('routine_id')
        return None

    def test_list_yoga_routines(self):
        """Test listing yoga routines"""
        success, response = self.run_test(
            "List Yoga Routines",
            "GET",
            "api/routines/yoga",
            200
        )
        if success:
            print(f"   Found {len(response)} yoga routines")
        return success

    def test_create_breathing_routine(self):
        """Test creating a breathing routine"""
        routine_data = {
            "title": "Box Breathing",
            "description": "Calming box breathing exercise",
            "total_duration": 10,
            "exercises": [
                {
                    "name": "4-4-4-4 Breathing",
                    "instructions": "Breathe in a square pattern",
                    "inhale_seconds": 4,
                    "hold_seconds": 4,
                    "exhale_seconds": 4,
                    "pause_seconds": 4,
                    "cycles": 5,
                    "order": 0
                }
            ],
            "is_draft": False
        }
        
        success, response = self.run_test(
            "Create Breathing Routine",
            "POST",
            "api/routines/breathing",
            201,
            data=routine_data
        )
        if success and 'routine_id' in response:
            print(f"   Created routine: {response.get('title')}")
            return response.get('routine_id')
        return None

    def test_list_breathing_routines(self):
        """Test listing breathing routines"""
        success, response = self.run_test(
            "List Breathing Routines",
            "GET",
            "api/routines/breathing",
            200
        )
        if success:
            print(f"   Found {len(response)} breathing routines")
        return success

    def test_get_profile(self):
        """Test getting user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "api/profile",
            200
        )
        if success:
            print(f"   Profile for: {response.get('name')} ({response.get('role')})")
        return success

    def test_list_students(self):
        """Test listing students (teacher only)"""
        success, response = self.run_test(
            "List Students",
            "GET",
            "api/students",
            200
        )
        if success:
            print(f"   Found {len(response)} students")
        return success

    def test_list_assignments(self):
        """Test listing assignments"""
        success, response = self.run_test(
            "List Assignments",
            "GET",
            "api/assignments",
            200
        )
        if success:
            print(f"   Found {len(response)} assignments")
        return success

    def test_list_connections(self):
        """Test listing connections"""
        success, response = self.run_test(
            "List Connections",
            "GET",
            "api/connections",
            200
        )
        if success:
            print(f"   Found {len(response)} connections")
        return success

    def test_admin_analytics(self):
        """Test admin analytics (admin only)"""
        success, response = self.run_test(
            "Admin Analytics",
            "GET",
            "api/admin/analytics",
            200
        )
        if success:
            print(f"   Total users: {response.get('total_users', 0)}")
            print(f"   Teachers: {response.get('teachers', 0)}")
            print(f"   Students: {response.get('students', 0)}")
        return success

    def test_logout(self):
        """Test user logout"""
        success, response = self.run_test(
            "User Logout",
            "POST",
            "api/auth/logout",
            200
        )
        if success:
            self.session_token = None
            self.user_data = None
        return success

def main():
    print("🧘 FlexiPose API Testing Suite")
    print("=" * 50)
    
    tester = FlexiPoseAPITester()
    
    # Test data
    timestamp = datetime.now().strftime('%H%M%S')
    teacher_email = f"teacher_{timestamp}@test.com"
    student_email = f"student_{timestamp}@test.com"
    password = "TestPass123!"
    
    print(f"\n📧 Test emails: {teacher_email}, {student_email}")
    
    # Test 1: Teacher Registration and Login
    print(f"\n{'='*20} TEACHER TESTS {'='*20}")
    
    if not tester.test_user_registration(teacher_email, password, "Test Teacher", "teacher"):
        print("❌ Teacher registration failed, stopping tests")
        return 1
    
    # Test teacher endpoints
    tester.test_auth_me()
    tester.test_get_profile()
    
    # Test routine creation
    yoga_routine_id = tester.test_create_yoga_routine()
    breathing_routine_id = tester.test_create_breathing_routine()
    
    # Test routine listing
    tester.test_list_yoga_routines()
    tester.test_list_breathing_routines()
    
    # Test teacher-specific endpoints
    tester.test_list_students()
    tester.test_list_assignments()
    tester.test_list_connections()
    
    # Logout teacher
    tester.test_logout()
    
    # Test 2: Student Registration and Login
    print(f"\n{'='*20} STUDENT TESTS {'='*20}")
    
    if not tester.test_user_registration(student_email, password, "Test Student", "student"):
        print("❌ Student registration failed")
    else:
        # Test student endpoints
        tester.test_auth_me()
        tester.test_get_profile()
        tester.test_list_assignments()
        tester.test_list_connections()
        
        # Logout student
        tester.test_logout()
    
    # Test 3: Login Flow
    print(f"\n{'='*20} LOGIN TESTS {'='*20}")
    
    # Test teacher login
    if tester.test_user_login(teacher_email, password):
        tester.test_auth_me()
        tester.test_logout()
    
    # Test student login
    if tester.test_user_login(student_email, password):
        tester.test_auth_me()
        tester.test_logout()
    
    # Test 4: Error Cases
    print(f"\n{'='*20} ERROR HANDLING TESTS {'='*20}")
    
    # Test invalid login
    tester.run_test("Invalid Login", "POST", "api/auth/login", 401, 
                   data={"email": "invalid@test.com", "password": "wrong"})
    
    # Test unauthorized access
    tester.run_test("Unauthorized Access", "GET", "api/routines/yoga", 401)
    
    # Print results
    print(f"\n{'='*20} TEST RESULTS {'='*20}")
    print(f"📊 Tests passed: {tester.tests_passed}/{tester.tests_run}")
    
    if tester.failed_tests:
        print(f"\n❌ Failed tests:")
        for failure in tester.failed_tests:
            error_msg = failure.get('error', f"Expected {failure.get('expected')}, got {failure.get('actual')}")
            print(f"   - {failure['test']}: {error_msg}")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"\n✅ Success rate: {success_rate:.1f}%")
    
    return 0 if success_rate >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())