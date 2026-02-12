#!/usr/bin/env python3
"""
Quick test script to verify the AI LinkedIn Assistant is working correctly
"""

import requests
import json

def test_backend():
    """Test if backend is running and API works"""
    print("\n🔍 Testing AI LinkedIn Assistant Backend...\n")
    
    # Test 1: Health check
    print("1️⃣ Testing health endpoint...")
    try:
        response = requests.get("http://127.0.0.1:5000/health", timeout=5)
        if response.status_code == 200:
            print("   ✅ Backend is running!")
            print(f"   Response: {response.json()}")
        else:
            print(f"   ❌ Health check failed: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("   ❌ Cannot connect to backend!")
        print("   💡 Make sure to run: python app.py")
        return False
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False
    
    # Test 2: Message generation
    print("\n2️⃣ Testing message generation...")
    
    test_payload = {
        "base_profile": "Software Engineer with 5 years Python experience, interested in AI/ML, based in San Francisco",
        "target_profile": "Data Scientist working on machine learning projects, Python expert, based in California"
    }
    
    try:
        response = requests.post(
            "http://127.0.0.1:5000/generate-message",
            json=test_payload,
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                print("   ✅ AI message generated successfully!")
                print(f"\n   Generated Message:\n   {data['message']}\n")
                return True
            else:
                print(f"   ❌ API error: {data.get('error')}")
                return False
        else:
            print(f"   ❌ HTTP Error {response.status_code}")
            print(f"   Response: {response.text}")
            return False
    
    except requests.exceptions.Timeout:
        print("   ❌ Request timeout (API took too long)")
        return False
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False

def main():
    print("=" * 60)
    print("🤖 AI LinkedIn Assistant - Quick Test")
    print("=" * 60)
    
    success = test_backend()
    
    if success:
        print("\n" + "=" * 60)
        print("✅ All systems operational! You're ready to go.")
        print("=" * 60)
        print("\nNext steps:")
        print("1. Load extension in Chrome (chrome://extensions/)")
        print("2. Go to your LinkedIn profile")
        print("3. Click extension → Save Profile")
        print("4. Go to another profile → Click Message")
        print("5. Watch AI generate a message! 🎉")
    else:
        print("\n" + "=" * 60)
        print("❌ Backend test failed. Check the errors above.")
        print("=" * 60)
        print("\nTroubleshooting:")
        print("1. Make sure backend is running: cd backend && python app.py")
        print("2. Check if port 5000 is available")
        print("3. Verify GROQ_API_KEY in .env file")
        print("4. Check internet connection (API calls needed)")

if __name__ == "__main__":
    main()
