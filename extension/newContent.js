console.log("priyanshu LinkedIn extension loaded");
let lastUrl = location.href;
let timmer = null;

// SPA Click Detection
function spaClickCheck() {

  document.addEventListener(
    "click",
    () => {
      console.log("priyanshu Click detected");
      clearTimeout(timmer);
      timmer = setTimeout(() => checkUrlChange("click"), 500);
    },
    true // capture phase (optional but fine)
  );
}

spaClickCheck();


// Wait for Profile DOM and Inject UI
function waitForProfileAndInject(retries = 5) {
  console.log("priyanshu waiting for profile DOM...");

  const isProfilePage = location.pathname.startsWith("/in/");
  const profileHeader = document.querySelector("h1");

  if (isProfilePage && profileHeader) {
    console.log("priyanshu Profile DOM ready. Injecting UI...");
    injectUI();
    return;
  }

  if (!isProfilePage) {
    console.log("priyanshu Not a profile page, skipping UI injection.");
    return;
  }

  if (retries > 0) {
    setTimeout(() => waitForProfileAndInject(retries - 1), 500);
  } else {
    console.warn("priyanshu Profile DOM not found after retries. Aborting UI injection.");
  }
}

// URL Change Detection
function checkUrlChange(source = "unknown") {

  lastUrl = location.href;
  console.log(`priyanshu URL changed via ${source}:`, location.href, "from lastUrl:", lastUrl);

  if (location.pathname.startsWith("/in/")) {
    if (!isUIInjected()) {
    waitForProfileAndInject();
    } else {
      console.log("priyanshu UI already injected on profile page.");
    }
  } else {
    if (isUIInjected()){
        removeInjectedUI();
        console.log("priyanshu Removed injected UI as not on profile page.");
    } else {
        console.log("priyanshu Not on profile page and UI not injected, nothing to remove.");
    }
  }
}

// // DOM-based detection
// new MutationObserver(() => {
//   checkUrlChange("mutation");
// }).observe(document.body, { subtree: true, childList: true });

// UI (generate message) button Removal
function removeInjectedUI() {
  document.getElementById("li-log-btn")?.remove();
  document.getElementById("li-chatbot")?.remove();
}

// Check if UI is already injected
function isUIInjected() {
  return Boolean(
    document.getElementById("li-log-btn") ||
    document.getElementById("li-chatbot")
  );
}

// UI Injection
function injectUI() {
    if (isUIInjected()) {
        console.log("priyanshu UI already injected, skipping");
        return;
    }
    console.log("priyanshu Injecting UI now");

    if (document.getElementById("li-master-container")) return;

    // 1. Create Master Container (Holds both button and chatbox)
    const container = document.createElement("div");
    container.id = "li-master-container";
    container.style.cssText = `
        position: fixed;
        top: 120px;
        right: 20px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0px;
    `;

    // 2. Create the Button
    const btn = document.createElement("button");
    btn.id = "li-log-btn";
    btn.innerHTML = `Generate message <span style="margin-left:5px;">✨</span>`;

    // Initial "Eye-catchy" style
    const initialStyle = `
        padding: 6px 12px;
        background: rgba(60, 60, 60, 0.8);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        color: white;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 50px;
        cursor: pointer;
        font-size: 13px;
        font-weight: bold;
        box-shadow: 0 8px 20px rgba(0,0,0,0.3);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        white-space: nowrap;
        margin-bottom: 10px;
    `;
    btn.style.cssText = initialStyle;

    btn.addEventListener("click", () => {
        // Morph button to "Small / Generate Again" mode
        btn.innerHTML = `Generate again ✨`;
        btn.style.padding = "5px 13px";
        btn.style.fontSize = "10px";
        btn.style.marginBottom = "-20px"; // Overlap slightly with chatbox
        btn.style.marginRight = "10px";
        btn.style.zIndex = "10001"; // Keep it above chatbox shadow
        
        // -----------------------------------------
        // only opens chat and scrapes profile abort scrape if url is not profile
        if (!location.pathname.startsWith("/in/")) {
        console.log("priyanshu priyanshu Not a LinkedIn profile page. Aborting scrape.");
        toggleChatBot(container, "⚠️ Not a profile page!");
        return;
        }
        (async () => {

  if (!location.pathname.startsWith("/in/")) {
    toggleChatBot(container, "⚠️ Not a profile page!");
    return;
  }

  const targetProfile = await scrapeProfile();
  await generateAIMessage(targetProfile);

})();

        
    });

    container.appendChild(btn);
    document.body.appendChild(container);

    // // Make the container draggable via the button initially
    // makeDraggable(container, btn);
}

// Toggle Chat Bot
function toggleChatBot(parentContainer, text = "🤖 <strong>Yeah! Got It</strong>") {
  let chat = document.getElementById("li-chatbot");

  if (!chat) {
    chat = document.createElement("div");
    chat.id = "li-chatbot";
    chat.style.cssText = `
      width: 280px;
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-radius: 16px;
      border: 1px solid rgba(255, 255, 255, 0.3);
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
      font-family: -apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: slideIn 0.3s ease-out;
    `;

    chat.innerHTML = `
      <div id="li-chat-header" style="background: rgba(0,0,0,0.05); padding: 25px 15px 10px 15px; font-size: 13px; font-weight: 700; color: #444; cursor: move; display: flex; justify-content: space-between; align-items: center;">
        <span>AI ASSISTANT</span>
        <span id="li-chat-close" style="cursor:pointer; font-size: 16px;">✕</span>
      </div>
      <div id="li-chat-body" style="padding: 15px; max-height: 300px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
      </div>
    `;

    // Add animation
    const styleSheet = document.createElement("style");
    styleSheet.innerText = `
      @keyframes slideIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `;
    document.head.appendChild(styleSheet);

    parentContainer.appendChild(chat);

    // Update draggable to use the header once chat is open
    makeDraggable(parentContainer, document.getElementById("li-chat-header"));

    document.getElementById("li-chat-close").onclick = () => {
        chat.remove();
        // Reset button style if chat closed
        const btn = document.getElementById("li-log-btn");
        btn.innerHTML = `Generate message ✨`;
        btn.style.padding = "12px 24px";
        btn.style.fontSize = "15px";
        btn.style.marginBottom = "10px";
        btn.style.marginRight = "0px";
    };
  }

  // Add the message
  const chatBody = document.getElementById("li-chat-body");
  const msg = document.createElement("div");
  msg.style.cssText = `
    background: #0a66c2;
    color: white;
    padding: 10px 14px;
    border-radius: 12px 12px 0 12px;
    font-size: 13px;
    align-self: flex-end;
    box-shadow: 0 2px 5px rgba(0,0,0,0.1);
  `;
  msg.innerHTML = text;
  chatBody.appendChild(msg);
  chatBody.scrollTop = chatBody.scrollHeight;
}

// Make an element draggable via a handle
function makeDraggable(element, handle) {
  let isDragging = false;
  let offsetX, offsetY;

  handle.onmousedown = (e) => {
    isDragging = true;
    const rect = element.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    
    element.style.bottom = "auto";
    element.style.right = "auto";
    document.body.style.userSelect = "none";
  };

  document.onmousemove = (e) => {
    if (!isDragging) return;
    element.style.left = `${e.clientX - offsetX}px`;
    element.style.top = `${e.clientY - offsetY}px`;
  };

  document.onmouseup = () => {
    isDragging = false;
    document.body.style.userSelect = "auto";
  };
}

// Scrape LinkedIn Profile Data
async function scrapeProfile() {
  const data = {};

  const TARGET_SECTIONS = [
    "About",
    "Featured",
    "Activity",
    "Experience",
    "Education",
    "Skills",
    "Interests"
  ];

  // /* ---------- Force LinkedIn to load sections ---------- */
  // for (let i = 0; i < 5; i++) {
  //   window.scrollTo(0, document.body.scrollHeight);
  //   await new Promise(r => setTimeout(r, 800));
  // }

  /* ---------- Basic info ---------- */
  data.name = document.querySelector("h1")?.innerText?.trim() || null;
  data.headline =
    document.querySelector(".text-body-medium")?.innerText?.trim() || null;

  data.profileId = window.location.pathname.split("/")[2];
  data.profileUrl = window.location.href;
  data.timestamp = new Date().toISOString();

  /* ---------- Get ALL sections ---------- */
  const sections = document.querySelectorAll("section");
  console.log(" priyanshu Found sections:", sections.length);
  

  for (const section of sections) {

  const rawTitle = section.querySelector("h2")?.innerText;
  if (!rawTitle) continue;

  const title = rawTitle.replace(/\s+/g, " ").trim();

  // ==============================
  // 🔥 FORCE ABOUT DETECTION
  // ==============================
  if (title.toLowerCase().includes("about")) {

    const hiddenSpan = section.querySelector("span.visually-hidden");

    if (hiddenSpan) {
      data.about = hiddenSpan.innerText.trim();
    } else {
      data.about = section.innerText.replace(/about/i, "").trim();
    }
  }

  const matchedSection = TARGET_SECTIONS.find(s =>
    title.includes(s)
  );

  if (!matchedSection) continue;

  switch (matchedSection) {

    /* ========== FEATURED ========== */
    case "Featured": {

      section.scrollIntoView({ behavior: "instant", block: "center" });
      await new Promise(r => setTimeout(r, 800));

      const carousel = section.querySelector(".pvs-carousel");
      if (!carousel) {
        data.featured = [];
        break;
      }

      const items = carousel.querySelectorAll("li.artdeco-carousel__item");

      data.featured = [...items].map(item => {
        const textSpan = item.querySelector(
          'div[class*="inline-show-more-text"] span[dir="ltr"]'
        );

        return {
          type: item.querySelector(
            ".pvs-content__top-bar span[aria-hidden='true']"
          )?.innerText?.trim() || null,

          url: item.querySelector(
            "a[href*='/feed/update/']"
          )?.href || null,

          text: textSpan?.innerText?.trim() || null
        };
      }).filter(f => f.text);

      break;
    }

    /* ========== ACTIVITY ========== */
    case "Activity":
      data.activity = [
        ...section.querySelectorAll(
          'li.profile-creator-shared-feed-update__mini-container'
        )
      ].map(post => ({
        text:
          post.querySelector(
            'div[class*="inline-show-more-text"] span[dir="ltr"]'
          )?.innerText?.trim() || null,
        url: post.querySelector('a[href*="/feed/update/"]')?.href || null,
      }));
      break;

    /* ========== EXPERIENCE ========== */
    case "Experience":
      data.experience = [...section.querySelectorAll("li")]
        .map(item => ({
          role:
            item.querySelector('span[aria-hidden="true"]')
              ?.innerText?.trim() || null,
          company:
            item.querySelector('.t-black--light')
              ?.innerText?.trim() || null,
          duration:
            item.querySelector('.t-normal')
              ?.innerText?.trim() || null
        }))
        .filter(e => e.role);
      break;

    /* ========== EDUCATION ========== */
    case "Education":
      data.education = [...section.querySelectorAll("li")]
        .map(item => ({
          school:
            item.querySelector('span[aria-hidden="true"]')
              ?.innerText?.trim() || null,
          degree:
            item.querySelector('.t-black--light')
              ?.innerText?.trim() || null
        }))
        .filter(e => e.school);
      break;

    /* ========== SKILLS ========== */
    case "Skills":
      data.skills = [...section.querySelectorAll(
        'span[aria-hidden="true"]'
      )]
        .map(el => el.innerText.trim())
        .filter(Boolean);
      break;

    /* ========== INTERESTS ========== */
    case "Interests":
      data.interests = [...section.querySelectorAll(
        'span[aria-hidden="true"]'
      )]
        .map(el => el.innerText.trim())
        .filter(Boolean);
      break;
  }
}


  console.log("priyanshu ✅ SCRAPED PROFILE DATA:", data);

  // /* ---------- Persist ---------- */
  // chrome.storage.local.get({ profiles: [] }, result => {
  //   chrome.storage.local.set({
  //     profiles: [...result.profiles, data]
  //   });
  // });

  return data;
}
function insertIntoMessageBox(message) {

  const interval = setInterval(() => {

    const box = document.querySelector('[contenteditable="true"]');

    if (box) {
      box.focus();
      box.innerHTML = message;
      clearInterval(interval);
    }

  }, 800);
}


// ======================================
// AI MESSAGE GENERATION
// ======================================
async function generateAIMessage(targetProfile) {

  chrome.storage.local.get("baseProfile", async (data) => {

    if (!data.baseProfile) {
      toggleChatBot(
        document.getElementById("li-master-container"),
        "❌ Save base profile first from popup!"
      );
      return;
    }

    try {

      const response = await fetch("http://127.0.0.1:5000/generate-message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          base_profile: JSON.stringify(data.baseProfile),
          target_profile: JSON.stringify(targetProfile),
          target_name: targetProfile.name
        })
      });

      const result = await response.json();

      if (!result.success || !result.match) {
        toggleChatBot(
          document.getElementById("li-master-container"),
          "❌ No matching skills found."
        );
        return;
      }

      toggleChatBot(
        document.getElementById("li-master-container"),
        result.message
      );

      insertIntoMessageBox(result.message);

    } catch (error) {
      console.error("AI Error:", error);
      toggleChatBot(
        document.getElementById("li-master-container"),
        "🔥 AI generation failed."
      );
    }

  });
}



// Initial call to wait for profile and inject UI
waitForProfileAndInject();