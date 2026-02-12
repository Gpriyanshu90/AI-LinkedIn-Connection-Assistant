document.addEventListener("DOMContentLoaded", function () {
    var saveBtn = document.getElementById("saveProfile");
    var compareBtn = document.getElementById("compareProfile");
    var toggleBtn = document.getElementById("toggleExtension");
    var resetBtn = document.getElementById("resetProfile");

    var status = document.getElementById("status");
    var userIdInput = document.getElementById("userId");
    var savedIdDisplay = document.getElementById("savedId");

    // Load saved ID
    chrome.storage.local.get("userId", function (data) {
        if (data.userId) {
            userIdInput.value = data.userId;
            savedIdDisplay.innerText = "Saved ID: " + data.userId;
        }
    });

    // Load extension active/inactive state
    chrome.storage.local.get("enabled", function (data) {
        updateToggleUI(data.enabled === true);
    });

    // 🔴🟢 Toggle Extension
    toggleBtn.addEventListener("click", function () {
        chrome.storage.local.get("enabled", function (data) {
            const newState = !data.enabled;
            chrome.storage.local.set({ enabled: newState }, function () {
                updateToggleUI(newState);
            });
        });
    });

    // Save My Profile
    saveBtn.addEventListener("click", async function () {
        status.innerText = "⏳ Saving profile...";
        status.style.color = "blue";

        const tabs = await chrome.tabs.query({
            active: true,
            currentWindow: true
        });

        chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: function () {
                return document.body.innerText;
            }
        }, function (results) {
            if (!results || !results[0] || !results[0].result) {
                status.innerText = "❌ Failed to read profile";
                status.style.color = "red";
                return;
            }

            var userId = userIdInput.value.trim();
            if (!userId) {
                status.innerText = "❌ Please enter your LinkedIn ID";
                status.style.color = "red";
                return;
            }

            chrome.storage.local.set({
                baseProfile: results[0].result,
                userId: userId
            }, function () {
                status.innerText = "✅ Profile saved! ID: " + userId;
                status.style.color = "green";
                savedIdDisplay.innerText = "Saved ID: " + userId;
                setTimeout(() => { status.innerText = ""; }, 3000);
            });
        });
    });

    // Enable AI Auto Messages
    compareBtn.addEventListener("click", function () {
        chrome.storage.local.get("enabled", function (data) {
            if (!data.enabled) {
                status.innerText = "❌ Extension is INACTIVE";
                status.style.color = "red";
                return;
            }

            var userId = userIdInput.value.trim();
            if (!userId) {
                status.innerText = "❌ Please save your profile first!";
                status.style.color = "red";
                return;
            }

            chrome.storage.local.set({ aiEnabled: true }, function () {
                status.innerText = "✅ AI Auto-Message ENABLED!";
                status.style.color = "green";
                setTimeout(() => { status.innerText = ""; }, 3000);
            });
        });
    });

    // 🔁 RESET LOGIC (NEW)
    resetBtn.addEventListener("click", function () {
        chrome.storage.local.remove(
            ["userId", "baseProfile", "aiEnabled"],
            function () {
                userIdInput.value = "";
                savedIdDisplay.innerText = "";
                status.innerText = "🔁 Reset done. Enter new LinkedIn ID.";
                status.style.color = "orange";
            }
        );
    });

    // 🔄 Toggle UI updater
    function updateToggleUI(isEnabled) {
        if (isEnabled) {
            toggleBtn.innerText = "🟢 Extension Active";
            toggleBtn.classList.remove("inactive");
            toggleBtn.classList.add("active");
        } else {
            toggleBtn.innerText = "🔴 Extension Inactive";
            toggleBtn.classList.remove("active");
            toggleBtn.classList.add("inactive");
        }
    }
});
