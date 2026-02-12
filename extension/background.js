// ==================================================
// Background Service Worker – LinkedIn AI Extension
// ==================================================

console.log("✅ Background service worker started");

// --------------------------------------------------
// CONFIG
// --------------------------------------------------
const BASE_API_URL = "http://127.0.0.1:5000";
const FIREBASE_TOKEN_API =
  "https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=YOUR_FIREBASE_API_KEY";

// --------------------------------------------------
// INSTALL EVENT
// --------------------------------------------------
chrome.runtime.onInstalled.addListener(() => {
  console.log("✅ Extension installed / updated");

  fetch(BASE_API_URL + "/health")
    .then(r => r.json())
    .then(d => console.log("✅ Backend OK:", d))
    .catch(() => console.warn("⚠️ Backend not running"));
});

// --------------------------------------------------
// MAIN MESSAGE ROUTER (ONLY ONE LISTENER)
// --------------------------------------------------
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log("📩 Action:", request.action);

  switch (request.action) {
    case "generate_message":
      handleGenerateMessage(request, sendResponse);
      return true;

    case "linkedin_login":
      handleLinkedInLogin(sendResponse);
      return true;

    case "getProfile":
      chrome.storage.local.get("userProfile", d =>
        sendResponse({ profile: d.userProfile || null })
      );
      return true;

    case "signOut":
      handleSignOut(sendResponse);
      return true;

    case "getAuthState":
      handleAuthState(sendResponse);
      return true;

    case "comment_click":
      handleCommentGeneration(request, sendResponse);
      return true;

    default:
      console.warn("Unknown action:", request.action);
  }
});

// --------------------------------------------------
// AI MESSAGE GENERATION
// --------------------------------------------------
async function handleGenerateMessage(req, sendResponse) {
  try {
    const res = await fetch(BASE_API_URL + "/generate-message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        base_profile: req.baseProfile || "",
        target_profile: req.targetProfile || ""
      })
    });

    if (!res.ok) throw new Error("AI backend error");

    const data = await res.json();
    sendResponse({ success: true, message: data.message || "" });

  } catch (err) {
    sendResponse({ success: false, error: err.message });
  }
}

// --------------------------------------------------
// LINKEDIN LOGIN
// --------------------------------------------------
function handleLinkedInLogin(sendResponse) {
  const clientId = "77gs17buz31htq";
  const redirectUri = chrome.identity.getRedirectURL();
  const state = Math.random().toString(36).slice(2);

  const authUrl =
    `https://www.linkedin.com/oauth/v2/authorization?` +
    `response_type=code&client_id=${clientId}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${state}&scope=openid%20profile%20email`;

  chrome.identity.launchWebAuthFlow(
    { url: authUrl, interactive: true },
    async redirectUrl => {
      if (!redirectUrl) {
        sendResponse({ success: false, error: "Login cancelled" });
        return;
      }

      const code = new URL(redirectUrl).searchParams.get("code");
      if (!code) {
        sendResponse({ success: false, error: "No auth code" });
        return;
      }

      try {
        const resp = await fetch(
          `${BASE_API_URL}/api/auth/linkedin/callback?code=${code}&redirectUri=${encodeURIComponent(redirectUri)}`
        );
        const data = await resp.json();

        const idToken = await signInWithFirebaseToken(data.customToken);

        chrome.storage.local.set({
          isLoggedIn: true,
          extensionState: "ON",
          userProfile: {
            profile_name: data.displayName,
            profile_email: data.email,
            profile_image: data.photoURL
          },
          idToken
        });

        sendResponse({ success: true, data: data.displayName });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    }
  );
}

// --------------------------------------------------
// FIREBASE AUTH
// --------------------------------------------------
async function signInWithFirebaseToken(customToken) {
  const res = await fetch(FIREBASE_TOKEN_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: customToken,
      returnSecureToken: true
    })
  });

  const data = await res.json();
  if (!data.idToken) throw new Error("Firebase auth failed");

  chrome.storage.local.set({
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + data.expiresIn * 1000
  });

  return data.idToken;
}

// --------------------------------------------------
// COMMENT GENERATION
// --------------------------------------------------
async function handleCommentGeneration(req, sendResponse) {
  try {
    const { idToken } = await chrome.storage.local.get("idToken");
    if (!idToken) throw new Error("Not authenticated");

    const res = await fetch(BASE_API_URL + "/api/comments/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`
      },
      body: JSON.stringify({
        description: req.postText,
        tone: "insightful",
        length: "concise"
      })
    });

    const data = await res.json();
    sendResponse({
      success: true,
      comment: data?.suggestions?.commentSuggestions?.[0] || ""
    });
  } catch (err) {
    sendResponse({ success: false, error: err.message });
  }
}

// --------------------------------------------------
// AUTH STATE
// --------------------------------------------------
function handleAuthState(sendResponse) {
  chrome.storage.local.get(
    ["isLoggedIn", "userProfile", "expiresAt", "extensionState"],
    d => {
      const valid =
        d.isLoggedIn &&
        d.userProfile &&
        d.expiresAt &&
        Date.now() < d.expiresAt;

      sendResponse({
        isLoggedIn: !!valid,
        profile: valid ? d.userProfile : null,
        extensionState: valid ? "ON" : "OFF"
      });
    }
  );
}

// --------------------------------------------------
// SIGN OUT
// --------------------------------------------------
function handleSignOut(sendResponse) {
  chrome.storage.local.clear(() => {
    sendResponse({ success: true });
  });
}
