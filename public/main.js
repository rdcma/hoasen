"use strict";
(() => {
  // client/main.ts
  var form = document.getElementById("chat-form");
  var input = document.getElementById("chat-input");
  var messagesEl = document.getElementById("messages");
  var assistantBuffer = "";
  function appendUser(text) {
    const div = document.createElement("div");
    div.className = "msg user";
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function appendAssistantChunk(text) {
    if (text.includes("[[MSG_BREAK]]")) {
      renderPendingAsMarkdown();
      finalizeAssistant();
      assistantBuffer = "";
      return;
    }
    const trimmed = text.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}") || trimmed.startsWith("[") && trimmed.endsWith("]")) {
      showDebug(trimmed);
      return;
    } else {
      if (trimmed.length === 0) return;
      let div = messagesEl.querySelector(".msg.assistant.pending");
      if (!div) {
        div = document.createElement("div");
        div.className = "msg assistant pending";
        div.textContent = "";
        messagesEl.appendChild(div);
      }
      assistantBuffer += text;
      div.textContent = assistantBuffer;
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function finalizeAssistant() {
    const div = messagesEl.querySelector(".msg.assistant.pending");
    if (div) div.classList.remove("pending");
  }
  function renderPendingAsMarkdown() {
    const div = messagesEl.querySelector(".msg.assistant.pending");
    if (!div) return;
    try {
      if (window.marked) {
        let md = assistantBuffer || div.textContent || "";
        md = md.replace(/\s*\*\s+/g, "\n- ");
        md = md.replace(/([:\.\)])\s*-\s+/g, "$1\n- ");
        md = md.replace(/\n-\s*\*([^*]+)\*\s*:\s*-\s*/g, "\n- **$1**: ");
        md = md.replace(/\n-\s*\*([^*]+)\*\s*:/g, "\n- **$1**:");
        md = md.replace(/\n{3,}/g, "\n\n");
        const html = window.marked.parse(md, { mangle: false, headerIds: false });
        div.innerHTML = html;
      }
    } catch {
    }
  }
  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;
    appendUser(text);
    input.value = "";
    assistantBuffer = "";
    const body = JSON.stringify({ messages: [{ role: "user", content: text }] });
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body
    });
    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    if (!reader) return;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      for (const raw of chunk.split("\n\n")) {
        if (!raw.startsWith("data: ")) continue;
        const line = raw.slice(6);
        if (line.startsWith("[[CITATIONS_JSON:")) {
          const json = line.replace("[[CITATIONS_JSON:", "").replace("]]", "");
          try {
            const cites = JSON.parse(json);
            renderCitations(cites);
          } catch {
          }
          continue;
        }
        appendAssistantChunk(line);
      }
    }
    renderPendingAsMarkdown();
    finalizeAssistant();
    assistantBuffer = "";
  }
  function renderCitations(cites) {
    const last = messagesEl.querySelector(".msg.assistant:last-of-type");
    if (!last) return;
    const wrap = document.createElement("div");
    wrap.className = "citations";
    const ul = document.createElement("ul");
    for (const c of cites || []) {
      const li = document.createElement("li");
      li.textContent = c.source;
      ul.appendChild(li);
    }
    wrap.appendChild(ul);
    last.appendChild(wrap);
  }
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    sendMessage();
  });
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      form?.requestSubmit();
    }
  });
  function showDebug(payload) {
    let dbg = document.getElementById("debug");
    if (!dbg) {
      dbg = document.createElement("pre");
      dbg.id = "debug";
      dbg.style.marginTop = "8px";
      dbg.style.fontSize = "12px";
      dbg.style.background = "#fafafa";
      dbg.style.border = "1px solid #eee";
      dbg.style.padding = "6px";
      messagesEl.parentElement?.appendChild(dbg);
    }
    try {
      const obj = JSON.parse(payload);
      dbg.textContent = JSON.stringify(obj, null, 2).slice(0, 2e3);
    } catch {
      dbg.textContent = payload.slice(0, 2e3);
    }
  }
})();
//# sourceMappingURL=main.js.map
