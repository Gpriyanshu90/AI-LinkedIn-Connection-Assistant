// ==================================================
// LinkedIn AI Message Generator – CLEAN VERSION
// ==================================================

console.log("✅ LinkedIn AI Content Script Loaded");

// --------------------------------------------------
// Utils
// --------------------------------------------------
const wait = ms => new Promise(r => setTimeout(r, ms));

function isProfilePage() {
  return location.pathname.startsWith("/in/");
}

// --------------------------------------------------
// SCRAPER (Single Source of Truth)
// --------------------------------------------------
async function scrapeProfile() {
  const data = {};

  // Force lazy sections load
  for (let i = 0; i < 4; i++) {
    window.scrollTo(0, document.body.scrollHeight);
    await wait(700);
  }

  data.name = document.querySelector("h1")?.innerText?.trim() || null;
  data.headline = document.querySelector(".text-body-medium")?.innerText?.trim() || null;
  data.profileUrl = location.href;
  data.profileId = location.pathname.split("/")[2];
  data.timestamp = new Date().toISOString();

  document.querySelectorAll("section").forEach(sec => {
    const title = sec.querySelector("h2")?.innerText || "";

    if (title.includes("About")) {
      const aboutText =
        sec.querySelector("span.visually-hidden")?.innerText ||
        sec.querySelector("span[aria-hidden='true']")?.innerText;
      data.about = aboutText?.trim() || null;
    }

    if (title.includes("Experience")) {
      data.experience = [...sec.querySelectorAll("li")]
        .map(li => ({
          role: li.querySelector("span[aria-hidden='true']")?.innerText?.trim()
        }))
        .filter(e => e.role);
    }

    if (title.includes("Skills")) {
      data.skills = [...sec.querySelectorAll("span[aria-hidden='true']")]
        .map(s => s.innerText.trim())
        .filter(Boolean);
    }
  });

  return data;
}

// --------------------------------------------------
// BASE PROFILE SAVE
// --------------------------------------------------
async function saveBaseProfile() {
  const baseData = await scrapeProfile();

  chrome.storage.local.set({ baseProfile: baseData }, () => {
    console.log("🟢 BASE PROFILE SAVED:");
    console.log(baseData);
  });
}

// --------------------------------------------------
// TARGET PROFILE HANDLE
// --------------------------------------------------
async function handleTargetProfile() {
  const targetData = await scrapeProfile();

  chrome.storage.local.get("baseProfile", data => {

    if (!data.baseProfile) {
      console.warn("❌ Base profile not saved yet");
      return;
    }

    console.log("🟢 BASE PROFILE:");
    console.log(data.baseProfile);

    console.log("🔵 TARGET PROFILE:");
    console.log(targetData);

    // Send structured data to background
    chrome.runtime.sendMessage({
      action: "generate_message",
      baseProfile: data.baseProfile,
      targetProfile: targetData
    });

  });
}

// --------------------------------------------------
// UI INJECTION
// --------------------------------------------------
function injectUI() {

  if (!isProfilePage()) return;
  if (document.getElementById("li-ai-btn")) return;

  const btn = document.createElement("button");
  btn.id = "li-ai-btn";
  btn.innerText = "Save / Generate ✨";

  btn.style.cssText = `
    position:fixed;
    top:120px;
    right:20px;
    padding:10px 18px;
    border-radius:20px;
    background:#0a66c2;
    color:white;
    border:none;
    cursor:pointer;
    z-index:99999;
    font-weight:bold;
  `;

  btn.onclick = async () => {

    if (!isProfilePage()) {
      console.log("❌ Not a profile page");
      return;
    }

    const currentProfileId = location.pathname.split("/")[2];

    chrome.storage.local.get("baseProfile", async data => {

      // If base not saved → save it
      if (!data.baseProfile) {
        await saveBaseProfile();
        return;
      }

      // If current profile = base → update base
      if (data.baseProfile.profileId === currentProfileId) {
        await saveBaseProfile();
      } else {
        await handleTargetProfile();
      }

    });

  };

  document.body.appendChild(btn);
  console.log("✅ UI Injected");
}

// --------------------------------------------------
// SPA Watcher
// --------------------------------------------------
let lastUrl = location.href;

new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;

    if (isProfilePage()) {
      injectUI();
    } else {
      document.getElementById("li-ai-btn")?.remove();
    }
  }
}).observe(document.body, { childList: true, subtree: true });

// Initial load
if (isProfilePage()) injectUI();
