/**
 * TextFix — popup.js
 * Wires up the UI: paste-to-auto-fix, manual fix button, copy, clear.
 */

const inputEl   = document.getElementById("input");
const outputEl  = document.getElementById("output");
const fixBtn    = document.getElementById("fixBtn");
const clearBtn  = document.getElementById("clearBtn");
const copyBtn   = document.getElementById("copyBtn");
const statusEl  = document.getElementById("status");
const statusTxt = document.getElementById("statusText");

/* ── Helpers ─────────────────────────────────────────────────── */

function setStatus(type, message) {
  statusEl.className = "status " + type;
  statusTxt.textContent = message;
}

function showOutput(corrected, original) {
  outputEl.value = corrected;
  outputEl.classList.add("has-content");
  copyBtn.classList.add("visible");

  if (corrected === original.trim()) {
    setStatus("idle", "No changes needed");
  } else {
    const inputWords  = original.trim().split(/\s+/).length;
    const fixCount    = countDifferences(original, corrected);
    setStatus("ok", `Fixed · ${inputWords} word${inputWords !== 1 ? "s" : ""}`);
  }
}

/**
 * Very rough count of character-level differences between two strings.
 * Used only for the status line — not for display.
 */
function countDifferences(a, b) {
  let diff = 0;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) diff++;
  }
  return diff;
}

/* ── Auto-fix on paste ───────────────────────────────────────── */
inputEl.addEventListener("paste", (e) => {
  // Let the browser complete the paste first, then read the value.
  setTimeout(() => {
    const raw = inputEl.value;
    if (raw.trim()) {
      const corrected = correctText(raw);
      showOutput(corrected, raw);
    }
  }, 0);
});

/* ── Manual fix button ───────────────────────────────────────── */
fixBtn.addEventListener("click", () => {
  const raw = inputEl.value;
  if (!raw.trim()) {
    setStatus("idle", "Nothing to fix");
    return;
  }
  const corrected = correctText(raw);
  showOutput(corrected, raw);
});

/* ── Clear button ─────────────────────────────────────────────── */
clearBtn.addEventListener("click", () => {
  inputEl.value  = "";
  outputEl.value = "";
  outputEl.classList.remove("has-content");
  copyBtn.classList.remove("visible");
  setStatus("idle", "Ready");
  inputEl.focus();
});

/* ── Copy button ─────────────────────────────────────────────── */
copyBtn.addEventListener("click", async () => {
  const text = outputEl.value;
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    const original = copyBtn.textContent;
    copyBtn.textContent = "✓ Copied";
    setTimeout(() => { copyBtn.innerHTML = "⧉ Copy"; }, 1800);
  } catch {
    // Fallback for environments where clipboard API is restricted
    outputEl.select();
    document.execCommand("copy");
  }
});

/* ── Keyboard shortcut: Ctrl/Cmd + Enter to fix ─────────────── */
inputEl.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    fixBtn.click();
  }
});
