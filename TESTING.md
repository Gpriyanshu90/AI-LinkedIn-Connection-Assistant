
# 🚀 EXTENSION SETUP & TEST GUIDE

## ✅ System Status: READY

### Backend
- Flask API: http://127.0.0.1:5000
- AI Model: Groq Mixtral-8x7b (Free tier)
- Status: ✅ Ready to run

### Extension Files
✅ popup.html - Settings UI
✅ popup.js - Profile save & AI enable
✅ content.js - LinkedIn message interceptor
✅ background.js - Backend communication
✅ manifest.json - Permissions configured

---

## 🔧 TESTING STEPS

### Step 1: Start Backend Server
```bash
cd backend
python app.py
```
Wait for: `Running on http://127.0.0.1:5000`

### Step 2: Load Extension in Chrome

1. Open Chrome
2. Go to: **chrome://extensions/**
3. Turn ON **Developer mode** (top right)
4. Click **Load unpacked**
5. Select: `extension/` folder
6. Extension appears in toolbar ✅

### Step 3: Configure Extension

1. Click extension icon in toolbar
2. Enter your LinkedIn ID: e.g., `your-linkedin-id`
3. Click **💾 Save My Profile** 
   - Must be on YOUR LinkedIn profile
   - Status will show: ✅ Profile saved! ID: your-linkedin-id
4. Click **⚡ Enable AI Auto-Messages**
   - Status will show: ✅ AI Auto-Message ENABLED!

### Step 4: Test Auto-Message

1. Go to ANY LinkedIn profile
2. Click **Message** button
3. Wait 2-3 seconds...
4. Notification appears: "⏳ Generating AI message..."
5. AI generates message automatically
6. Message types into message box ✅
7. Click **Send** to post!

---

## 🔴 TROUBLESHOOTING

### Extension not loading?
```
❌ Error: "Cannot load extension"
✅ Fix: 
  - Make sure manifest.json is valid JSON
  - All JS files should be in extension/ folder
  - Reload: chrome://extensions/ → Refresh icon
```

### Message not auto-generating?
```
❌ No notification appears after Message click
✅ Checks:
  1. Backend running? python app.py
  2. Check DevTools: F12 → Console (for errors)
  3. Did you click "Enable AI Auto-Messages"?
  4. Check if Message box appears on that profile
```

### Backend API error?
```
❌ "Backend error: Failed to fetch"
✅ Fixes:
  1. Backend server running on 127.0.0.1:5000?
  2. GROQ_API_KEY in .env file?
  3. API key valid? (Get from console.groq.com)
  4. Check backend logs: python app.py
```

### Profile not saving?
```
❌ "Failed to read profile"
✅ Fixes:
  1. Make sure you're on a LinkedIn page
  2. Try: Reload page → Save again
  3. Check if LinkedIn layout changed
```

---

## 🎯 EXPECTED WORKFLOW

```
Your Profile (LinkedIn)
    ↓
Click: 💾 Save My Profile
    ↓
Enter ID: "your-linkedin-id"
    ↓
Check: ✅ Profile saved!
    ↓
Click: ⚡ Enable AI Auto-Messages
    ↓
Check: ✅ AI Auto-Message ENABLED!
    ↓
Go to: Other user's profile
    ↓
Click: Message button
    ↓
Wait: ⏳ Generating AI message...
    ↓
Auto-Types: AI-generated message
    ↓
Click: Send ✅
```

---

## 📊 TESTING CHECKLIST

- [ ] Backend starts without errors
- [ ] Extension loads in Chrome
- [ ] Can enter LinkedIn ID in popup
- [ ] Can save profile (see green ✅)
- [ ] Can enable AI mode (see green ✅)
- [ ] Message button intercepted (notification shows)
- [ ] AI message appears in message box
- [ ] Can send the message

---

## 🆘 DEBUG TIPS

### Check Backend Logs
```powershell
cd backend
python app.py
# Watch for errors in output
```

### Check Extension Logs
```
chrome://extensions/
Click: AI LinkedIn Assistant → Details → Errors
Or: F12 on popup.html → Console tab
```

### Check Content Script Logs
```
LinkedIn page → F12 → Console
Look for: "✅ Content script loaded successfully"
And: "⏳ Generating AI message..." when clicking Message
```

### Test Backend API Directly
```powershell
$body = @{
    base_profile = "Test profile 1"
    target_profile = "Test profile 2"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://127.0.0.1:5000/generate-message" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

---

## 🎓 HOW IT WORKS INTERNALLY

```
LinkedIn Profile Page Opens
    ↓
content.js loads (Manifest: content_scripts)
    ↓
User clicks "Message" button
    ↓
content.js detects click (event listener)
    ↓
Gets base_profile from chrome.storage.local
    ↓
Gets target_profile from document.body.innerText
    ↓
Sends to background.js via chrome.runtime.sendMessage()
    ↓
background.js makes POST to Flask API
    ↓
Flask receives profiles, sends to Groq AI
    ↓
AI generates message based on prompt.py
    ↓
Message returned to background.js
    ↓
background.js sends back to content.js
    ↓
content.js types message into message box
    ↓
User sees message & clicks Send ✅
```

---

## ⚡ QUICK TEST (No Manual Entry)

To skip manual setup and auto-test:

```javascript
// In DevTools Console on Extension popup:
chrome.storage.local.set({
    baseProfile: "Sample profile text",
    userId: "test-id",
    aiEnabled: true
}, () => {
    console.log("✅ Test data saved!");
});
```

---

## 📝 NOTES

- Messages are 100% AI-generated (no hardcoded templates)
- Takes 2-3 seconds for API response
- Free Groq API: 30 requests/minute limit
- Extension only works on linkedin.com
- Backend must run locally on 127.0.0.1:5000

---

**STATUS: ✅ READY TO TEST**

Start backend, load extension, follow steps 3-4 above!
