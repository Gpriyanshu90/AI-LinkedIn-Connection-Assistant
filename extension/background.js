// background.js
chrome.runtime.onInstalled.addListener(() => {
  console.log("LinkedIn Extension installed successfully");
});

// Sign in to Firebase with received custom token (direct API call)
async function signInWithReceivedCustomToken(customToken) {
    try {
        const payload = {
            token: customToken,
            returnSecureToken: true
        };
        console.log("Signing in with custom token via direct API call.");
        const response = await fetch(firebaseURL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Firebase API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
        }

        const data = await response.json();

        if (!data.idToken) {
            throw new Error('ID Token not found in response');
        }

        // Save idToken, refreshToken and expiresIn
        saveTokenData({
            idToken: data.idToken,
            refreshToken: data.refreshToken,
            expiresIn: data.expiresIn || '3600'
        });

        console.log("Firebase ID Token generated successfully via direct API call.");
        return data.idToken;
    } catch (error) {
        console.error('Error signing in with custom token via API:', error);
        throw error;
    }
}

// Helper: save token pieces in storage
function saveTokenData({ idToken, refreshToken, expiresIn }) {
    const expiresAt = Date.now() + (parseInt(expiresIn, 10) * 1000); // ms
    chrome.storage.local.set({
        idToken: idToken,
        refreshToken: refreshToken,
        // expiresIn: expiresIn,
        expiresAt: expiresAt
    }, () => {
        console.log('Auth data saved. expiresAt:', new Date(expiresAt).toISOString());
    });
}

// Helper: save auth pieces in storage
function saveAuthData({ isLoggedIn, userProfile, extensionState, token }) {
    // const expiresAt = Date.now() + (parseInt(expiresIn, 10) * 1000); // ms
    chrome.storage.local.set({
        isLoggedIn: isLoggedIn,
        userProfile: userProfile,
        extensionState: extensionState,
        idToken: token
        // expiresAt: expiresAt
    }, () => {
        const date_now = Date.now();
        console.log('Auth data saved at:', (new date_now).toISOString());
    });
}

/* --- message listener --- */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

    // --- LinkedIn Login Action ---
    if (request.action === "linkedin_login") {
        console.log("Starting LinkedIn login flow...");
        const clientId = "77gs17buz31htq";
        const redirectUri = chrome.identity.getRedirectURL();
        const state = Math.random().toString(36).substring(2);
        const scope = "openid profile email";

        const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&scope=${encodeURIComponent(scope)}`;
        chrome.identity.launchWebAuthFlow({
            url: authUrl,
            interactive: true
        },
            async function (redirectedTo) {
                console.log("========= LinkedIn OAuth Response =========");

                if (chrome.runtime.lastError) {
                    console.error("Chrome runtime error:", chrome.runtime.lastError);
                    sendResponse({ success: false, error: "LinkedIn login failed: " + chrome.runtime.lastError.message });
                    return;
                }
                if (!redirectedTo) {
                    console.error("No redirect URL received");
                    sendResponse({ success: false, error: "LinkedIn login failed: No redirect URL received" });
                    return;
                }

                // Parse and log all URL parameters
                const urlParams = new URLSearchParams(redirectedTo.split('?')[1]);
                // console.log("\nURL Parameters:");
                // for (const [key, value] of urlParams.entries()) {
                //     console.log(`${key}: ${value}`);
                // }

                // Get the authorization code
                const code = urlParams.get('code');

                if (!code) {
                    console.error("No authorization code in redirect URL");
                    sendResponse({ success: false, error: "No authorization code returned from LinkedIn" });
                    return;
                }

                // For testing without backend:
                // console.log("Using mock data for testing...");
                // // Simulate API response with mock data
                // const mockResponse = {
                //     displayName: "John Doe",
                //     photoURL: NaN,
                //     email: "john.doe@example.com",
                //     expires_in: Date.now() + (3600 * 1000), // 1 hour from now
                //     id_token: "mock_id_token_123"
                // };

                // // Simulate a successful API response
                // Promise.resolve(mockResponse)

                fetch(`${baseUrl}/api/auth/linkedin/callback?code=${(code)}&redirectUri=${encodeURIComponent(redirectUri)}`, {
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json', 'accept': 'application/json' }
                })
                    .then(async resp => resp.json())
                    .then(async data => {
                        // console.log("Processing data from backend:", data);
                        if (!data.displayName) {
                            // console.error("No name in response data:", data);
                            sendResponse({ success: false, error: "No profile returned from backend." });
                            return;
                        }
                        console.log("LinkedIn profile received:", data.displayName);

                        const token = await signInWithReceivedCustomToken(data.customToken);

                        // Create a complete userProfile object
                        const userProfile = {
                            profile_name: data.displayName,
                            profile_image: data.photoURL,
                            profile_email: data.email
                            // idToken: data.id_token
                        };

                        saveAuthData({
                            isLoggedIn: true,
                            userProfile: userProfile,
                            extensionState: "ON",
                            idToken: token
                            // expiresIn: Math.floor((data.expires_in - Date.now()) / 1000) // in seconds
                        });

                        console.log("User profile saved to storage:", userProfile);
                        chrome.storage.local.set({ extensionState: "ON" }, () => {
                            console.log("Extension state set to ON after login.");
                        });
                        console.log("LinkedIn login flow completed successfully.");
                        sendResponse({ success: true, data: userProfile });
                    })
                    .catch(err => {
                        console.error("LinkedIn login flow error:", err);
                        sendResponse({ success: false, error: err.message });
                    });
            });
        return true;
    }

    // --- Get Profile Action ---
    if (request.action === "getProfile") {
        chrome.storage.local.get(['userProfile'], (result) => {
            // console.log("Profile fetched in background:", result.userProfile);
            sendResponse({ profile: result.userProfile || null });
        });
        return true;

    }

    // --- Sign Out Action ---
    if (request.action === "signOut") {
        chrome.storage.local.remove(['userProfile', 'idToken', 'refreshToken', 'subscriptionData'], () => {
            console.log("User signed out and data cleared.");
            sendResponse({ success: true });
        });
        chrome.storage.local.set({ isLoggedIn: false, extensionState: "OFF", expiresAt: NaN }, () => {
            console.log("isLoggedIn set to false and extensionState set to OFF.");
        });
        return true;
    }

    // --- Get Auth State Action ---
    if (request.action === "getAuthState") {
        chrome.storage.local.get(['userProfile', 'isLoggedIn', 'expiresAt', 'extensionState'], (data) => {
            // console.log("Fetched auth state from storage:", data);
            // Check if we have valid auth data and token hasn't expired
            const isValid = data.extensionState &&
                data.userProfile &&
                data.expiresAt &&
                data.isLoggedIn;

            if (!isValid && data.isLoggedIn) {
                // Token expired or invalid - clear auth state
                chrome.storage.local.set({
                    isLoggedIn: false,
                    userProfile: null,
                    extensionState: "OFF",
                    expiresAt: null,
                    idToken: null,
                    refreshToken: null
                }, () => {
                    console.log("Cleared invalid auth state");
                });
            }
            sendResponse({
                isLoggedIn: isValid,
                profile: isValid ? data.userProfile : null,
                extensionState: isValid ? data.extensionState : "OFF"
            });
        });
        return true;  // Keep message channel open for async response
    }

    // --- Comment Click Action ---
    if (request.action === "comment_click") {
        console.log("Comment click action received for api comment:", request);
        (async () => {
            try {
                const idToken = await getValidIdToken();
                console.log("Using ID token:", idToken);

                const { commentTone, commentLength } = await new Promise((resolve) =>
                    chrome.storage.local.get(['commentTone', 'commentLength'], resolve)
                );

                const apiPayload = {
                    description: request.postText,
                    tone: commentTone || 'insightful',
                    length: commentLength || 'concise'
                };
                // console.log("Sending API payload:", apiPayload);
                console.log("Calling API to generate comment...");

                const response = await fetch(baseUrl + '/api/comments/generate', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${idToken}`
                    },
                    body: JSON.stringify(apiPayload)
                });

                if (!response.ok) {
                    // Handle API errors gracefully
                    const errorText = await response.text();
                    // 🔎 Check error message
                    if (errorText.includes("Decoding Firebase ID token failed")) {
                        sendResponse({
                            success: false,
                            error: "Token expired. Please log in again."
                        });
                    
                    } else if (errorText.includes("Please upgrade to Pro.")) {
                        sendResponse({
                            success: false,
                            error: errorText
                        });
                        return
                    }
                    else {
                        sendResponse({
                            success: false,
                            error: "Service unavailable, please try again!."
                        });
                    }
                    return;
                }

                const apiResponse = await response.json();
                saveSubscriptionData({Data: apiResponse.subscription || {}}).catch(err => {
                    console.error("Failed to save subscription data:", err);
                });
                sendResponse({
                    success: true,
                    comment: apiResponse?.suggestions?.commentSuggestions?.[0] || "No comment generated."
                })
                return true;
            } catch (err) {
                console.error("Comment generation failed:", err);
                sendResponse({
                    success: false,
                    error: err.message || 'No comment generated. Please try again!'
                });
            }
        })();

        // Important: keep the channel alive
        return true;
    }

    // --- Get Extension State Action ---
    if (request.action === "extensionState") {
        chrome.storage.local.get(["extensionState", "subscriptionData"], (data) => {
            
            if (data.subscriptionData && data.subscriptionData.usageLeft == 0) {
                sendResponse({ extensionState: data.extensionState || "OFF", trialsLeft: data.subscriptionData.usageLeft });
                return true;
            }
            sendResponse({ extensionState: data.extensionState || "OFF" });
        });
        return true; // keep channel open for async sendResponse
    }
})


