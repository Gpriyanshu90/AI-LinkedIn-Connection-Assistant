document.addEventListener("DOMContentLoaded", function () {

    const saveBtn = document.getElementById("saveProfile");
    const compareBtn = document.getElementById("compareProfile");
    const toggleBtn = document.getElementById("toggleExtension");
    const resetBtn = document.getElementById("resetProfile");

    const status = document.getElementById("status");
    const userIdInput = document.getElementById("userId");
    const savedIdDisplay = document.getElementById("savedId");

    // ===============================
    // LOAD SAVED DATA
    // ===============================
    chrome.storage.local.get(["userId", "enabled"], function (data) {

        if (data.userId) {
            userIdInput.value = data.userId;
            savedIdDisplay.innerText = "Saved ID: " + data.userId;
        }

        toggleBtn.checked = data.enabled === true;
    });

    // ===============================
    // TOGGLE SWITCH
    // ===============================
    toggleBtn.addEventListener("change", function () {

        chrome.storage.local.get("baseProfile", function (data) {

            if (!data.baseProfile && toggleBtn.checked) {
                toggleBtn.checked = false;
                status.innerText = "❌ Please save your profile first!";
                status.style.color = "red";
                return;
            }

            const newState = toggleBtn.checked;

            chrome.storage.local.set({ enabled: newState }, function () {

                if (newState) {
                    status.innerText = "🟢 Extension is ACTIVE";
                    status.style.color = "green";
                } else {
                    status.innerText = "🔴 Extension is INACTIVE";
                    status.style.color = "red";
                }

                setTimeout(() => { status.innerText = ""; }, 3000);
            });
        });
    });

    // ===============================
    // SAVE PROFILE (UPDATED)
    // ===============================
    saveBtn.addEventListener("click", function () {

        const profileUrl = userIdInput.value.trim();

        if (!profileUrl || !profileUrl.includes("linkedin.com/in/")) {
            status.innerText = "❌ Please enter valid LinkedIn profile URL";
            status.style.color = "red";
            return;
        }

        status.innerText = "⏳ Opening profile...";
        status.style.color = "blue";

        chrome.tabs.create({ url: profileUrl, active: false }, function (tab) {

            chrome.tabs.onUpdated.addListener(function listener(tabId, info) {

                if (tabId === tab.id && info.status === "complete") {

                    chrome.tabs.onUpdated.removeListener(listener);

                    status.innerText = "⏳ Scraping profile...";
                    status.style.color = "blue";

                    chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        func: function () {

                            function getText(selector) {
                                return document.querySelector(selector)?.innerText?.trim() || "";
                            }

                            function getAboutSection() {
                                const sections = document.querySelectorAll("section");

                                for (let section of sections) {
                                    const heading = section.querySelector("h2");
                                    if (heading && heading.innerText.toLowerCase().includes("about")) {
                                        return section.innerText.replace(/about/i, "").trim();
                                    }
                                }
                                return "";
                            }

                            return {
                                name: getText("h1"),
                                headline: getText(".text-body-medium"),
                                location: getText(".text-body-small"),
                                about: getAboutSection()
                            };
                        }
                    }, function (results) {

                        if (!results || !results[0] || !results[0].result) {
                            status.innerText = "❌ Failed to scrape profile";
                            status.style.color = "red";
                            return;
                        }

                        chrome.storage.local.set({
                            baseProfile: results[0].result,
                            userId: profileUrl
                        }, function () {

                            status.innerText = "✅ Profile Saved!";
                            status.style.color = "green";
                            savedIdDisplay.innerText = "Saved ID: " + profileUrl;

                            chrome.tabs.remove(tab.id);

                            setTimeout(() => { status.innerText = ""; }, 3000);
                        });
                    });
                }
            });
        });
    });

    // ===============================
    // ENABLE AI AUTO MESSAGE
    // ===============================
    compareBtn.addEventListener("click", function () {

        chrome.storage.local.get(["enabled", "baseProfile"], function (data) {

            if (!data.enabled) {
                status.innerText = "❌ Extension is INACTIVE";
                status.style.color = "red";
                return;
            }

            if (!data.baseProfile) {
                status.innerText = "❌ Please save your profile first!";
                status.style.color = "red";
                return;
            }

            chrome.storage.local.set({ aiEnabled: true }, function () {
                status.innerText = "🤖 AI Auto-Message Enabled!";
                status.style.color = "green";
                setTimeout(() => { status.innerText = ""; }, 3000);
            });
        });
    });

    // ===============================
    // RESET
    // ===============================
    resetBtn.addEventListener("click", function () {

        chrome.storage.local.remove(
            ["userId", "baseProfile", "aiEnabled", "enabled"],
            function () {

                userIdInput.value = "";
                savedIdDisplay.innerText = "";
                toggleBtn.checked = false;

                status.innerText = "🔁 Reset done. Enter new LinkedIn URL.";
                status.style.color = "orange";

                setTimeout(() => { status.innerText = ""; }, 3000);
            }
        );
    });

});
