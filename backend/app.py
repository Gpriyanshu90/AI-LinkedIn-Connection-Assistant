from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import os
from dotenv import load_dotenv

# =============================
# Load Environment
# =============================
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise RuntimeError("❌ GROQ_API_KEY not found in .env")

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

# =============================
# Flask Setup
# =============================
app = Flask(__name__)
CORS(app)


# =============================
# Helper: Trim Text
# =============================
def trim_text(text, max_chars=3000):
    if not text:
        return ""
    return text[:max_chars]


# =============================
# Skill Extraction
# =============================
def extract_skills(profile_text):
    if not profile_text:
        return []

    tech_keywords = [
        "c", "c++", "c#", "python", "java",
        ".net", "asp.net", ".net core",
        "mvc", "sql", "mysql", "sql server",
        "javascript", "react", "node",
        "sitefinity", "umbraco"
    ]

    profile_lower = profile_text.lower()
    found = []

    for skill in tech_keywords:
        if skill in profile_lower:
            found.append(skill)

    return list(set(found))


# =============================
# Find Common Skills
# =============================
def find_common_skills(base_profile, target_profile):
    base_skills = extract_skills(base_profile)
    target_skills = extract_skills(target_profile)

    common = list(set(base_skills) & set(target_skills))

    print("BASE SKILLS:", base_skills)
    print("TARGET SKILLS:", target_skills)
    print("COMMON SKILLS:", common)

    return common


# =============================
# Prompt Builder
# =============================
def build_prompt(common_skills, target_name="there"):

    skills_text = ", ".join(common_skills)

    return f"""
You are writing a professional LinkedIn direct message.

STRICT RULES:
- Only mention these shared skills: {skills_text}
- Do NOT assume any other similarity.
- Do NOT invent technologies.
- Keep tone friendly and collaborative.

Start with:
Hi {target_name},

Write the message naturally.
"""


# =============================
# Health Check
# =============================
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "message": "Backend running"
    })


# =============================
# Generate Message API
# =============================
@app.route("/generate-message", methods=["POST"])
def generate_message():
    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "No JSON data provided"}), 400

        base_profile = trim_text(data.get("base_profile"))
        target_profile = trim_text(data.get("target_profile"))
        target_name = data.get("target_name", "there")

        if not base_profile or not target_profile:
            return jsonify({"error": "Missing profile data"}), 400

        # =============================
        # REAL COMPARISON
        # =============================
        common_skills = find_common_skills(base_profile, target_profile)

        # 🚫 If no similarity → Stop here
        if not common_skills:
            return jsonify({
                "success": False,
                "match": False,
                "message": "Not Match",
                "common_skills": []
            })

        # =============================
        # Build Prompt
        # =============================
        prompt = build_prompt(common_skills, target_name)

        payload = {
            "model": "llama-3.1-8b-instant",
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.5,
            "max_tokens": 300
        }

        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        }

        response = requests.post(
            GROQ_URL,
            json=payload,
            headers=headers,
            timeout=30
        )

        if response.status_code != 200:
            print("❌ Groq Error:", response.text)
            return jsonify({"error": "Groq API error"}), 502

        response_data = response.json()
        ai_message = response_data["choices"][0]["message"]["content"].strip()

        return jsonify({
            "success": True,
            "match": True,
            "common_skills": common_skills,
            "message": ai_message
        })

    except Exception as e:
        print("🔥 SERVER ERROR:", str(e))
        return jsonify({
            "error": "Server error",
            "details": str(e)
        }), 500


# =============================
# Run Server
# =============================
if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
