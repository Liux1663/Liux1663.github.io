/* PulseData Labs — Zero-Dependency Founding Merchant Modal (Eliminates Desktop mailto: Drop-off) */
(function () {
  const FOUNDER_EMAIL = "support@vulnpulse.asia";
  const BACKUP_CC = "liux1663a@gmail.com";

  function injectModal() {
    if (document.getElementById("pdlFoundingModal")) return;
    const style = document.createElement("style");
    style.textContent = `
      #pdlFoundingModal {
        position: fixed; inset: 0; z-index: 9999; display: none;
        align-items: center; justify-content: center; padding: 16px;
        background: rgba(5, 9, 20, 0.78); backdrop-filter: blur(6px);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      }
      #pdlFoundingModal.open { display: flex; }
      .pdl-m-box {
        width: 100%; max-width: 510px; background: #0f172a; color: #f1f5f9;
        border: 1px solid #334155; border-radius: 16px; padding: 24px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55); position: relative;
      }
      .pdl-m-close {
        position: absolute; top: 14px; right: 16px; background: transparent; border: none;
        color: #94a3b8; font-size: 22px; cursor: pointer; line-height: 1;
      }
      .pdl-m-close:hover { color: #fff; }
      .pdl-m-pill {
        display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
        background: rgba(16, 185, 129, 0.16); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4);
      }
      .pdl-m-box h3 { margin: 10px 0 6px; font-size: 19px; color: #fff; }
      .pdl-m-sub { margin: 0 0 14px; font-size: 13px; color: #94a3b8; line-height: 1.5; }
      .pdl-m-lbl { display: block; font-size: 12px; font-weight: 600; color: #cbd5e1; margin: 11px 0 5px; }
      .pdl-m-in, .pdl-m-sel {
        width: 100%; padding: 9px 12px; border-radius: 9px; border: 1px solid #334155;
        background: #060a14; color: #f8fafc; font-size: 13.5px; box-sizing: border-box;
      }
      .pdl-m-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 16px; }
      @media (max-width: 500px) { .pdl-m-btns { grid-template-columns: 1fr; } }
      .pdl-m-btn {
        display: flex; align-items: center; justify-content: center; gap: 6px;
        padding: 10px 12px; border-radius: 9px; font-size: 13px; font-weight: 700;
        cursor: pointer; border: 1px solid #334155; background: #1e293b; color: #f1f5f9;
        text-decoration: none !important; text-align: center;
      }
      .pdl-m-btn:hover { border-color: #38bdf8; color: #fff; }
      .pdl-m-btn-pri { background: linear-gradient(135deg, #10b981, #0ea5e9); color: #04131c !important; border: none; }
      .pdl-m-toast { margin-top: 10px; font-size: 12.5px; color: #34d399; min-height: 18px; text-align: center; font-weight: 600; }
      @media print { #pdlFoundingModal { display: none !important; } }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement("div");
    wrap.id = "pdlFoundingModal";
    wrap.innerHTML = `
      <div class="pdl-m-box" role="dialog" aria-modal="true">
        <button type="button" class="pdl-m-close" onclick="window.closePdlModal()" aria-label="Close">&times;</button>
        <span class="pdl-m-pill">90 Days Free Pro · Zero Commission · Early Shopify Stores</span>
        <h3>Claim Founding Merchant 90-Day Free Access</h3>
        <p class="pdl-m-sub">Enter your Shopify domain below and send in 1 click via Gmail Web, Outlook Web, or copy — our engineering team activates your 90-day Pro pass within 12 hours.</p>

        <label class="pdl-m-lbl" for="pdlAppSel">Select Shopify App</label>
        <select id="pdlAppSel" class="pdl-m-sel">
          <option value="PulseGuard Chargeback Evidence ($29/mo -> 90 Days Free)">🛡️ PulseGuard Chargeback Evidence ($29/mo → 90 Days Free)</option>
          <option value="LLMPulse: AI Search & llms.txt GEO ($19/mo -> 90 Days Free)">⚡ LLMPulse: AI Search & llms.txt GEO ($19/mo → 90 Days Free)</option>
          <option value="ReelPulse: 9:16 AI Product Reels ($29/mo -> 90 Days Free)">🎬 ReelPulse: 9:16 AI Product Reels ($29/mo → 90 Days Free)</option>
          <option value="All 3 PulseData Labs Shopify Apps (90-Day Founding Bundle)">🧰 All 3 PulseData Labs Shopify Apps (90-Day Founding Bundle)</option>
        </select>

        <label class="pdl-m-lbl" for="pdlStoreIn">Your Shopify Store URL</label>
        <input id="pdlStoreIn" class="pdl-m-in" type="text" placeholder="e.g. yourbrand.com or yourbrand.myshopify.com" />

        <label class="pdl-m-lbl" for="pdlNoteIn">Approx. Monthly Orders / Disputes or Note (Optional)</label>
        <input id="pdlNoteIn" class="pdl-m-in" type="text" placeholder="e.g. ~400 orders/mo, switching from 25% fee app" />

        <div class="pdl-m-btns">
          <button type="button" class="pdl-m-btn pdl-m-btn-pri" onclick="window.pdlSend('gmail')">✉️ Send in Gmail Web</button>
          <button type="button" class="pdl-m-btn" onclick="window.pdlSend('outlook')">📨 Outlook / M365 Web</button>
          <button type="button" class="pdl-m-btn" onclick="window.pdlSend('copy')">📋 Copy Request &amp; Email</button>
          <button type="button" class="pdl-m-btn" onclick="window.pdlSend('mailto')">💻 Default Mail App</button>
        </div>
        <div id="pdlToast" class="pdl-m-toast">Direct engineering desk: support@vulnpulse.asia</div>
      </div>
    `;
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap) window.closePdlModal();
    });
    document.body.appendChild(wrap);
  }

  function buildPayload() {
    const app = (document.getElementById("pdlAppSel") || {}).value || "PulseData Labs Founding Access";
    const store = ((document.getElementById("pdlStoreIn") || {}).value || "").trim() || "[Enter your Shopify URL]";
    const note = ((document.getElementById("pdlNoteIn") || {}).value || "").trim() || "Early Founding Merchant Trial";
    const subject = "Founding Merchant 90-Day Free Pro Request — " + store;
    const body = [
      "Hi PulseData Labs Engineering Team,",
      "",
      "I tested your free Shopify merchant toolkit and would like to activate 90-day free Founding Pro access:",
      "",
      "- App Selected: " + app,
      "- Shopify Store URL: " + store,
      "- Notes: " + note,
      "",
      "Thanks!"
    ].join("\n");
    return { subject, body };
  }

  window.openPdlModal = function (defaultKeyword) {
    injectModal();
    const sel = document.getElementById("pdlAppSel");
    if (sel && defaultKeyword) {
      const kw = String(defaultKeyword).toLowerCase();
      if (kw.indexOf("llm") !== -1) sel.selectedIndex = 1;
      else if (kw.indexOf("reel") !== -1) sel.selectedIndex = 2;
      else if (kw.indexOf("all") !== -1 || kw.indexOf("shopify%20founding") !== -1) sel.selectedIndex = 3;
      else sel.selectedIndex = 0;
    }
    document.getElementById("pdlFoundingModal").classList.add("open");
    setTimeout(() => {
      const inp = document.getElementById("pdlStoreIn");
      if (inp) inp.focus();
    }, 60);
  };

  window.closePdlModal = function () {
    const m = document.getElementById("pdlFoundingModal");
    if (m) m.classList.remove("open");
  };

  window.pdlSend = function (mode) {
    const { subject, body } = buildPayload();
    const toast = document.getElementById("pdlToast");
    if (mode === "gmail") {
      const u = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(FOUNDER_EMAIL) +
        "&cc=" + encodeURIComponent(BACKUP_CC) +
        "&su=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      window.open(u, "_blank", "noopener");
      toast.textContent = "✓ Opened Gmail Web compose tab! Hit Send there to lock in your 90-day pass.";
    } else if (mode === "outlook") {
      const u = "https://outlook.office.com/mail/deeplink/compose?to=" + encodeURIComponent(FOUNDER_EMAIL) +
        "&cc=" + encodeURIComponent(BACKUP_CC) +
        "&subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      window.open(u, "_blank", "noopener");
      toast.textContent = "✓ Opened Outlook Web compose tab!";
    } else if (mode === "copy") {
      const full = "To: " + FOUNDER_EMAIL + "\nSubject: " + subject + "\n\n" + body;
      navigator.clipboard.writeText(full).then(() => {
        toast.textContent = "✓ Copied email (" + FOUNDER_EMAIL + ") + pre-filled request to clipboard!";
      });
    } else {
      window.location.href = "mailto:" + FOUNDER_EMAIL + "?cc=" + encodeURIComponent(BACKUP_CC) +
        "&subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      toast.textContent = "✓ Triggered default mail app (or use Gmail Web / Copy above if nothing opened).";
    }
  };

  document.addEventListener("click", function (e) {
    const a = e.target.closest && e.target.closest("a[href^='mailto:'], [data-founding-app]");
    if (!a) return;
    e.preventDefault();
    const hint = a.getAttribute("data-founding-app") || a.getAttribute("href") || document.title;
    window.openPdlModal(hint);
  });
})();
