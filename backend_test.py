#!/usr/bin/env python3
"""
FitGenius Backend API Test Suite
Tests all backend endpoints comprehensively
"""

import requests
import json
import base64
from datetime import datetime
import sys
import os

# Get backend URL from frontend .env
BACKEND_URL = "https://worldly-android.preview.emergentagent.com/api"
USER_ID = "demo_user"

def log_test(test_name, status, details=""):
    """Log test results"""
    status_symbol = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"{status_symbol} {test_name}: {status}")
    if details:
        print(f"   Details: {details}")
    print()

def create_sample_base64_image():
    """Create a small base64 encoded image for testing"""
    # Simple 1x1 pixel PNG in base64
    return "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="

class FitGeniusAPITester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self.test_results = {
            "profile_management": False,
            "workout_logging": False,
            "progress_tracking": False,
            "statistics": False,
            "ai_recommendations": False,
            "exercise_library": False
        }
        
    def test_api_health(self):
        """Test if API is accessible"""
        try:
            response = self.session.get(f"{BACKEND_URL}/")
            if response.status_code == 200:
                log_test("API Health Check", "PASS", f"API is accessible: {response.json()}")
                return True
            else:
                log_test("API Health Check", "FAIL", f"Status: {response.status_code}")
                return False
        except Exception as e:
            log_test("API Health Check", "FAIL", f"Connection error: {str(e)}")
            return False

    def test_profile_management(self):
        """Test profile creation and retrieval"""
        try:
            # Test profile creation
            profile_data = {
                "user_id": USER_ID,
                "name": "John Fitness",
                "age": 28,
                "height": 175.5,
                "current_weight": 75.0,
                "goal_weight": 70.0,
                "fitness_goal": "weight_loss",
                "activity_level": "moderate"
            }
            
            response = self.session.post(f"{BACKEND_URL}/profile", json=profile_data)
            if response.status_code != 200:
                log_test("Profile Creation", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
                return False
                
            created_profile = response.json()
            log_test("Profile Creation", "PASS", f"Profile created for {created_profile['name']}")
            
            # Test profile retrieval
            response = self.session.get(f"{BACKEND_URL}/profile/{USER_ID}")
            if response.status_code != 200:
                log_test("Profile Retrieval", "FAIL", f"Status: {response.status_code}")
                return False
                
            retrieved_profile = response.json()
            if retrieved_profile['user_id'] == USER_ID and retrieved_profile['name'] == "John Fitness":
                log_test("Profile Retrieval", "PASS", f"Retrieved profile for {retrieved_profile['name']}")
                self.test_results["profile_management"] = True
                return True
            else:
                log_test("Profile Retrieval", "FAIL", "Profile data mismatch")
                return False
                
        except Exception as e:
            log_test("Profile Management", "FAIL", f"Exception: {str(e)}")
            return False

    def test_workout_logging(self):
        """Test workout creation, retrieval, and deletion"""
        try:
            # Test workout creation
            workout_data = {
                "user_id": USER_ID,
                "workout_type": "strength",
                "exercises": [
                    {
                        "name": "Bench Press",
                        "sets": 3,
                        "reps": 10,
                        "weight": 60.0,
                        "notes": "Good form"
                    },
                    {
                        "name": "Squats",
                        "sets": 3,
                        "reps": 12,
                        "weight": 80.0
                    }
                ],
                "duration": 45,
                "calories_burned": 300,
                "notes": "Great workout session"
            }
            
            response = self.session.post(f"{BACKEND_URL}/workouts", json=workout_data)
            if response.status_code != 200:
                log_test("Workout Creation", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
                return False
                
            created_workout = response.json()
            workout_id = created_workout['id']
            log_test("Workout Creation", "PASS", f"Workout created with {len(created_workout['exercises'])} exercises")
            
            # Test workout retrieval
            response = self.session.get(f"{BACKEND_URL}/workouts/{USER_ID}")
            if response.status_code != 200:
                log_test("Workout Retrieval", "FAIL", f"Status: {response.status_code}")
                return False
                
            workouts = response.json()
            if len(workouts) > 0 and workouts[0]['user_id'] == USER_ID:
                log_test("Workout Retrieval", "PASS", f"Retrieved {len(workouts)} workouts")
            else:
                log_test("Workout Retrieval", "FAIL", "No workouts found or data mismatch")
                return False
            
            # Test workout deletion
            response = self.session.delete(f"{BACKEND_URL}/workouts/{workout_id}")
            if response.status_code != 200:
                log_test("Workout Deletion", "FAIL", f"Status: {response.status_code}")
                return False
                
            log_test("Workout Deletion", "PASS", "Workout deleted successfully")
            self.test_results["workout_logging"] = True
            return True
            
        except Exception as e:
            log_test("Workout Logging", "FAIL", f"Exception: {str(e)}")
            return False

    def test_progress_tracking(self):
        """Test progress entry creation and retrieval with photos"""
        try:
            # Test progress entry with photo
            progress_data = {
                "user_id": USER_ID,
                "weight": 74.5,
                "photo": create_sample_base64_image(),
                "chest": 95.0,
                "waist": 85.0,
                "hips": 90.0,
                "arms": 35.0,
                "thighs": 55.0,
                "notes": "Feeling stronger this week"
            }
            
            response = self.session.post(f"{BACKEND_URL}/progress", json=progress_data)
            if response.status_code != 200:
                log_test("Progress Entry with Photo", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
                return False
                
            created_entry = response.json()
            log_test("Progress Entry with Photo", "PASS", f"Progress entry created with weight {created_entry['weight']}kg")
            
            # Test progress entry without photo
            progress_data_no_photo = {
                "user_id": USER_ID,
                "weight": 74.2,
                "chest": 94.5,
                "waist": 84.5,
                "notes": "No photo this time"
            }
            
            response = self.session.post(f"{BACKEND_URL}/progress", json=progress_data_no_photo)
            if response.status_code != 200:
                log_test("Progress Entry without Photo", "FAIL", f"Status: {response.status_code}")
                return False
                
            log_test("Progress Entry without Photo", "PASS", "Progress entry created without photo")
            
            # Test progress retrieval
            response = self.session.get(f"{BACKEND_URL}/progress/{USER_ID}")
            if response.status_code != 200:
                log_test("Progress Retrieval", "FAIL", f"Status: {response.status_code}")
                return False
                
            progress_entries = response.json()
            if len(progress_entries) >= 2:
                photo_entries = [p for p in progress_entries if p.get('photo')]
                log_test("Progress Retrieval", "PASS", f"Retrieved {len(progress_entries)} entries, {len(photo_entries)} with photos")
                self.test_results["progress_tracking"] = True
                return True
            else:
                log_test("Progress Retrieval", "FAIL", "Insufficient progress entries found")
                return False
                
        except Exception as e:
            log_test("Progress Tracking", "FAIL", f"Exception: {str(e)}")
            return False

    def test_statistics(self):
        """Test user statistics retrieval"""
        try:
            response = self.session.get(f"{BACKEND_URL}/stats/{USER_ID}")
            if response.status_code != 200:
                log_test("Statistics Retrieval", "FAIL", f"Status: {response.status_code}")
                return False
                
            stats = response.json()
            required_fields = ['total_workouts', 'total_duration_minutes', 'total_calories_burned', 
                             'progress_photos', 'weight_change', 'recent_workouts']
            
            missing_fields = [field for field in required_fields if field not in stats]
            if missing_fields:
                log_test("Statistics Retrieval", "FAIL", f"Missing fields: {missing_fields}")
                return False
                
            log_test("Statistics Retrieval", "PASS", 
                    f"Stats: {stats['total_workouts']} workouts, {stats['progress_photos']} photos, {stats['weight_change']}kg change")
            self.test_results["statistics"] = True
            return True
            
        except Exception as e:
            log_test("Statistics", "FAIL", f"Exception: {str(e)}")
            return False

    def test_ai_recommendations(self):
        """Test AI workout recommendations"""
        try:
            ai_request = {
                "user_id": USER_ID,
                "fitness_goal": "weight_loss",
                "activity_level": "moderate",
                "current_workout_history": "Recent strength training and cardio sessions"
            }
            
            response = self.session.post(f"{BACKEND_URL}/ai/recommendations", json=ai_request)
            if response.status_code != 200:
                log_test("AI Recommendations", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
                return False
                
            recommendation = response.json()
            if 'recommendation' in recommendation and recommendation['recommendation']:
                log_test("AI Recommendations", "PASS", f"Received AI recommendation: {len(recommendation['recommendation'])} characters")
                self.test_results["ai_recommendations"] = True
                return True
            else:
                log_test("AI Recommendations", "FAIL", "Empty or invalid recommendation response")
                return False
                
        except Exception as e:
            log_test("AI Recommendations", "FAIL", f"Exception: {str(e)}")
            return False

    def test_exercise_library(self):
        """Test exercise library retrieval"""
        try:
            response = self.session.get(f"{BACKEND_URL}/exercises")
            if response.status_code != 200:
                log_test("Exercise Library", "FAIL", f"Status: {response.status_code}")
                return False
                
            library = response.json()
            if 'exercises' in library and len(library['exercises']) > 0:
                exercises = library['exercises']
                categories = set(ex.get('category') for ex in exercises)
                log_test("Exercise Library", "PASS", f"Retrieved {len(exercises)} exercises across {len(categories)} categories")
                self.test_results["exercise_library"] = True
                return True
            else:
                log_test("Exercise Library", "FAIL", "No exercises found in library")
                return False
                
        except Exception as e:
            log_test("Exercise Library", "FAIL", f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting FitGenius Backend API Tests")
        print("=" * 50)
        
        # Check API health first
        if not self.test_api_health():
            print("❌ API is not accessible. Stopping tests.")
            return False
        
        # Run all tests
        print("📋 Running comprehensive API tests...")
        print()
        
        self.test_profile_management()
        self.test_workout_logging()
        self.test_progress_tracking()
        self.test_statistics()
        self.test_ai_recommendations()
        self.test_exercise_library()
        
        # Summary
        print("=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        
        passed = sum(1 for result in self.test_results.values() if result)
        total = len(self.test_results)
        
        for test_name, result in self.test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"{status} {test_name.replace('_', ' ').title()}")
        
        print()
        print(f"Overall: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All tests passed! Backend API is working correctly.")
            return True
        else:
            print(f"⚠️  {total - passed} test(s) failed. Check the details above.")
            return False

if __name__ == "__main__":
    tester = FitGeniusAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)