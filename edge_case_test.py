#!/usr/bin/env python3
"""
FitGenius Backend API Edge Case Tests
Tests error handling and edge cases
"""

import requests
import json
import sys

BACKEND_URL = "https://worldly-android.preview.emergentagent.com/api"

def log_test(test_name, status, details=""):
    """Log test results"""
    status_symbol = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"{status_symbol} {test_name}: {status}")
    if details:
        print(f"   Details: {details}")
    print()

class EdgeCaseTester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })

    def test_invalid_user_profile(self):
        """Test profile retrieval with non-existent user"""
        try:
            response = self.session.get(f"{BACKEND_URL}/profile/nonexistent_user")
            if response.status_code == 404:
                log_test("Non-existent Profile", "PASS", "Correctly returns 404 for missing profile")
                return True
            else:
                log_test("Non-existent Profile", "FAIL", f"Expected 404, got {response.status_code}")
                return False
        except Exception as e:
            log_test("Non-existent Profile", "FAIL", f"Exception: {str(e)}")
            return False

    def test_invalid_workout_deletion(self):
        """Test workout deletion with non-existent ID"""
        try:
            response = self.session.delete(f"{BACKEND_URL}/workouts/nonexistent_workout_id")
            if response.status_code == 404:
                log_test("Non-existent Workout Deletion", "PASS", "Correctly returns 404 for missing workout")
                return True
            else:
                log_test("Non-existent Workout Deletion", "FAIL", f"Expected 404, got {response.status_code}")
                return False
        except Exception as e:
            log_test("Non-existent Workout Deletion", "FAIL", f"Exception: {str(e)}")
            return False

    def test_malformed_requests(self):
        """Test API with malformed JSON"""
        try:
            # Test malformed profile creation
            response = self.session.post(f"{BACKEND_URL}/profile", data="invalid json")
            if response.status_code in [400, 422]:
                log_test("Malformed Profile Request", "PASS", f"Correctly rejects malformed JSON with {response.status_code}")
            else:
                log_test("Malformed Profile Request", "FAIL", f"Expected 400/422, got {response.status_code}")
                return False

            # Test missing required fields
            response = self.session.post(f"{BACKEND_URL}/profile", json={"user_id": "test"})
            if response.status_code in [400, 422]:
                log_test("Missing Required Fields", "PASS", f"Correctly rejects incomplete data with {response.status_code}")
                return True
            else:
                log_test("Missing Required Fields", "FAIL", f"Expected 400/422, got {response.status_code}")
                return False
        except Exception as e:
            log_test("Malformed Requests", "FAIL", f"Exception: {str(e)}")
            return False

    def test_large_base64_image(self):
        """Test progress entry with large base64 image"""
        try:
            # Create a larger base64 string (simulating a real image)
            large_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" * 100
            
            progress_data = {
                "user_id": "test_user_large_image",
                "weight": 75.0,
                "photo": large_base64,
                "notes": "Testing large image upload"
            }
            
            response = self.session.post(f"{BACKEND_URL}/progress", json=progress_data)
            if response.status_code == 200:
                log_test("Large Base64 Image", "PASS", "Successfully handled large base64 image")
                return True
            else:
                log_test("Large Base64 Image", "FAIL", f"Status: {response.status_code}")
                return False
        except Exception as e:
            log_test("Large Base64 Image", "FAIL", f"Exception: {str(e)}")
            return False

    def test_ai_without_emergent_key(self):
        """Test AI recommendations behavior"""
        try:
            ai_request = {
                "user_id": "test_user",
                "fitness_goal": "muscle_gain",
                "activity_level": "active"
            }
            
            response = self.session.post(f"{BACKEND_URL}/ai/recommendations", json=ai_request)
            # Should work since EMERGENT_LLM_KEY is configured
            if response.status_code == 200:
                log_test("AI Recommendations with Key", "PASS", "AI service working correctly")
                return True
            else:
                log_test("AI Recommendations with Key", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
                return False
        except Exception as e:
            log_test("AI Recommendations", "FAIL", f"Exception: {str(e)}")
            return False

    def run_edge_case_tests(self):
        """Run all edge case tests"""
        print("🔍 Starting FitGenius Backend Edge Case Tests")
        print("=" * 50)
        
        tests = [
            self.test_invalid_user_profile,
            self.test_invalid_workout_deletion,
            self.test_malformed_requests,
            self.test_large_base64_image,
            self.test_ai_without_emergent_key
        ]
        
        passed = 0
        total = len(tests)
        
        for test in tests:
            if test():
                passed += 1
        
        print("=" * 50)
        print("📊 EDGE CASE TEST SUMMARY")
        print("=" * 50)
        print(f"Overall: {passed}/{total} edge case tests passed")
        
        if passed == total:
            print("🎉 All edge case tests passed! API error handling is robust.")
            return True
        else:
            print(f"⚠️  {total - passed} edge case test(s) failed.")
            return False

if __name__ == "__main__":
    tester = EdgeCaseTester()
    success = tester.run_edge_case_tests()
    sys.exit(0 if success else 1)