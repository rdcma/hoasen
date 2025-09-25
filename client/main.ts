const form = document.getElementById('chat-form') as HTMLFormElement;
const input = document.getElementById('chat-input') as HTMLTextAreaElement;
const messagesEl = document.getElementById('messages') as HTMLDivElement;
let assistantBuffer = '';

function appendUser(text: string) {
  const div = document.createElement('div');
  div.className = 'msg user';
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function appendAssistantChunk(text: string) {
  // handle break token early
  if (text.includes('[[MSG_BREAK]]')) {
    renderPendingAsMarkdown();
    finalizeAssistant();
    assistantBuffer = '';
    return;
  }
  // If server accidentally sends JSON blobs, keep them in a debug panel instead
  const trimmed = text.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    showDebug(trimmed);
    return;
  } else {
    if (trimmed.length === 0) return; // avoid empty message
    let div = messagesEl.querySelector('.msg.assistant.pending') as HTMLDivElement | null;
    if (!div) {
      div = document.createElement('div');
      div.className = 'msg assistant pending';
      div.textContent = '';
      messagesEl.appendChild(div);
    }
    // Buffer chunks to avoid mid-word/markdown breaks during streaming
    assistantBuffer += text;
    // Render progressively in plain text to avoid flicker
    div.textContent = assistantBuffer;
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function finalizeAssistant() {
  const div = messagesEl.querySelector('.msg.assistant.pending') as HTMLDivElement | null;
  if (div) div.classList.remove('pending');
}

function renderPendingAsMarkdown() {
  const div = messagesEl.querySelector('.msg.assistant.pending') as HTMLDivElement | null;
  if (!div) return;
  try {
    // @ts-ignore
    if (window.marked) {
      let md = assistantBuffer || div.textContent || '';
      // final cleanups on FE before markdown
      md = md.replace(/\s*\*\s+/g, '\n- ');
      md = md.replace(/([:\.\)])\s*-\s+/g, '$1\n- ');
      // Normalize bullet title italics → bold
      md = md.replace(/\n-\s*\*([^*]+)\*\s*:\s*-\s*/g, '\n- **$1**: ');
      md = md.replace(/\n-\s*\*([^*]+)\*\s*:/g, '\n- **$1**:');
      md = md.replace(/\n{3,}/g, '\n\n');
      // @ts-ignore
      const html = window.marked.parse(md, { mangle: false, headerIds: false });
      div.innerHTML = html;
    }
  } catch {}
}

async function sendMessage() {
  const text = input.value.trim();
  if (!text) return;
  appendUser(text);
  input.value = '';
  // reset buffer for new assistant response to avoid concatenating previous answer
  assistantBuffer = '';

  const body = JSON.stringify({ messages: [{ role: 'user', content: text }] });
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body
  });

  const reader = res.body?.getReader();
  const decoder = new TextDecoder();
  if (!reader) return;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    for (const raw of chunk.split('\n\n')) {
      if (!raw.startsWith('data: ')) continue;
      const line = raw.slice(6);
      // handle control tokens
      if (line.startsWith('[[CITATIONS_JSON:')) {
        const json = line.replace('[[CITATIONS_JSON:', '').replace(']]', '');
        try {
          const cites = JSON.parse(json);
          renderCitations(cites);
        } catch {}
        continue;
      }
      appendAssistantChunk(line);
    }
  }
  // flush last bubble as markdown before finalize
  renderPendingAsMarkdown();
  finalizeAssistant();
  // clear buffer after finishing one assistant message
  assistantBuffer = '';
}

function renderCitations(cites: Array<{ source: string }>) {
  // attach citations under the last assistant message
  const last = messagesEl.querySelector('.msg.assistant:last-of-type') as HTMLDivElement | null;
  if (!last) return;
  const wrap = document.createElement('div');
  wrap.className = 'citations';
  const ul = document.createElement('ul');
  for (const c of cites || []) {
    const li = document.createElement('li');
    li.textContent = c.source;
    ul.appendChild(li);
  }
  wrap.appendChild(ul);
  last.appendChild(wrap);
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  sendMessage();
});

input?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    form?.requestSubmit();
  }
});

// Minimal debug console under chat
function showDebug(payload: string) {
  let dbg = document.getElementById('debug') as HTMLPreElement | null;
  if (!dbg) {
    dbg = document.createElement('pre');
    dbg.id = 'debug';
    dbg.style.marginTop = '8px';
    dbg.style.fontSize = '12px';
    dbg.style.background = '#fafafa';
    dbg.style.border = '1px solid #eee';
    dbg.style.padding = '6px';
    messagesEl.parentElement?.appendChild(dbg);
  }
  try {
    const obj = JSON.parse(payload);
    dbg.textContent = JSON.stringify(obj, null, 2).slice(0, 2000);
  } catch {
    dbg.textContent = payload.slice(0, 2000);
  }
}


