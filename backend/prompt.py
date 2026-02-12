def build_prompt(base_profile, target_profile, common_skills):

    target_name = target_profile.get("first_name", "there")

    if common_skills:
        skill_text = ", ".join(common_skills)

        return f"""
You are writing a professional LinkedIn direct message.

STRICT RULES:
- Only mention the shared skills provided below.
- Do NOT assume any other similarities.
- Do NOT invent technologies.
- Keep tone friendly and collaborative.

Shared Skills:
{skill_text}

Write a LinkedIn message starting with:
Hi {target_name},

Mention the shared skills naturally.
"""

    else:
        return f"""
You are writing a professional LinkedIn networking message.

STRICT RULES:
- Do NOT assume any shared technical skills.
- Do NOT mention any specific technology.
- Keep it general, friendly, and professional.

Start with:
Hi {target_name},

Write a short collaboration message.
"""
