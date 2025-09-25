import { RecursiveCharacterTextSplitter, MarkdownTextSplitter } from 'langchain/text_splitter';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { loadMarkdownDocs } from './loader';

export type ChatMessage = {
  role: 'user' | 'assistant' | 'system';
  content: string;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

let store: MemoryVectorStore | null = null;

export async function rebuildStore() {
  const dir = process.env.RAG_DOCS_PATH || './docs';
  const docs = loadMarkdownDocs(dir);
  // Prefer Markdown-aware split to preserve Q&A blocks
  const mdSplitter = new MarkdownTextSplitter({ chunkSize: 1200, chunkOverlap: 150 });
  const splitDocs = await mdSplitter.splitDocuments(docs);
  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: requireEnv('GOOGLE_API_KEY'),
    model: process.env.RAG_EMBEDDING_MODEL || 'text-embedding-004'
  });
  store = await MemoryVectorStore.fromDocuments(splitDocs, embeddings);
  return store;
}

export async function ensureStore(): Promise<MemoryVectorStore> {
  if (!store) await rebuildStore();
  return store!;
}

export async function* answerQuestionStream(messages: ChatMessage[]) {
  if (!process.env.GOOGLE_API_KEY) {
    yield 'Chưa cấu hình GOOGLE_API_KEY trong .env.\n';
    yield 'Vui lòng thêm GOOGLE_API_KEY và khởi động lại server.';
    return;
  }
  const userMessages = messages.filter((m) => m.role === 'user');
  const last = userMessages[userMessages.length - 1]?.content ?? '';
  const retriever = (await ensureStore()).asRetriever({
    k: Number(process.env.RAG_TOP_K ?? 8),
    // @ts-ignore searchType supported by LangChain retriever
    searchType: 'mmr',
    // @ts-ignore fetchK supported by MemoryVectorStore
    fetchK: Number(process.env.RAG_FETCH_K ?? 40)
  });

  // Query expansion (simple heuristics)
  function expandQueries(q: string): string[] {
    const variants = [q];
    const lower = q.toLowerCase();
    if (lower.includes('học lực khá')) {
      variants.push('điểm không cao có xét tuyển được không');
      variants.push('xét học bạ, ĐGNL, phỏng vấn vào HSU');
    }
    return Array.from(new Set(variants));
  }

  const queries = expandQueries(last);
  const merged: Map<string, any> = new Map();
  for (const q of queries) {
    const partial = await retriever.getRelevantDocuments(q);
    for (const d of partial) {
      const key = `${d.metadata?.source || 'unknown'}::${(d.pageContent || '').slice(0, 64)}`;
      if (!merged.has(key)) merged.set(key, d);
    }
  }
  let docs = Array.from(merged.values()) as Array<{ pageContent: string; metadata: Record<string, any> }>;
  // Boost FAQs to the top slightly
  docs.sort((a, b) => {
    const af = String(a.metadata?.source || '').includes('chatbot_faqs.md') ? 1 : 0;
    const bf = String(b.metadata?.source || '').includes('chatbot_faqs.md') ? 1 : 0;
    return bf - af;
  });

  const llm = new ChatGoogleGenerativeAI({
    apiKey: requireEnv('GOOGLE_API_KEY'),
    model: process.env.RAG_CHAT_MODEL || 'gemini-1.5-pro',
    temperature: Number(process.env.RAG_TEMPERATURE ?? 0.2),
    maxOutputTokens: Number(process.env.RAG_MAX_OUTPUT_TOKENS ?? 1024)
  });

  // LLM re-rank top 12 → chọn top 4
  async function llmRerankTop(dlist: typeof docs, query: string, topN = 4) {
    const top = dlist.slice(0, 12);
    const scored: Array<{ doc: (typeof docs)[number]; score: number }> = [];
    for (const d of top) {
      const prompt = `Chấm mức liên quan (0-100) giữa truy vấn và đoạn trích.\nTruy vấn: ${query}\nĐoạn trích:\n${d.pageContent.slice(0, 1200)}\n\nChỉ trả một số duy nhất.`;
      try {
        const r = await llm.invoke(prompt as any);
        const txt = (r as any)?.content || (r as any)?.text || '';
        const num = Number(String(Array.isArray(txt) ? txt.map((c: any) => c?.text ?? '').join('') : txt).match(/\d+/)?.[0] ?? '0');
        scored.push({ doc: d, score: isNaN(num) ? 0 : num });
      } catch {
        scored.push({ doc: d, score: 0 });
      }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topN).map((s) => s.doc);
  }

  const reranked = await llmRerankTop(docs, last, 4);
  const contextText = reranked.map((d, i) => `[[DOC ${i+1} | ${d.metadata?.source}]]\n${d.pageContent}`).join('\n\n---\n\n');

  const system = 'Bạn là giáo viên/chuyên viên tư vấn tuyển sinh của Đại học Hoa Sen. Văn phong Việt hoá, ấm áp, gần gũi, nói ngắn gọn như đang trò chuyện với học sinh/phụ huynh: mở đầu thân thiện, trả lời rõ ràng, dùng gạch đầu dòng khi liệt kê, kết thúc bằng lời gợi ý hỗ trợ tiếp theo.\n\nNguyên tắc:\n- Chỉ dùng thông tin từ Context.\n- Nếu Context nêu rõ có NHIỀU PHƯƠNG THỨC xét tuyển (ví dụ: học bạ/ĐGNL/phỏng vấn) thì KHẲNG ĐỊNH khả năng xét tuyển và liệt kê 2–3 cách phù hợp.\n- Chỉ nói "hiện mình chưa có đủ thông tin chi tiết" khi thật sự không có đoạn liên quan.\n- Đừng chèn phần [Nguồn] vào nội dung; hệ thống sẽ hiển thị nguồn ở khu vực riêng.';
  const input = `${system}\n\nContext:\n${contextText}\n\nCâu hỏi: ${last}`;

  // Simple non-streaming call; extract plain text only
  const resp = await llm.invoke(input);
  let text = '';
  const anyResp: unknown = resp as unknown;
  if (typeof (resp as any) === 'string') {
    text = resp as unknown as string;
  } else if (typeof (resp as any)?.content === 'string') {
    text = (resp as any).content as string;
  } else if (Array.isArray((resp as any)?.content)) {
    text = ((resp as any).content as Array<{ text?: string }>).map((c) => c?.text ?? '').join('');
  } else if (typeof (resp as any)?.text === 'string') {
    text = (resp as any).text as string;
  } else {
    text = '[ERR] Không thể trích văn bản từ phản hồi LLM.';
  }
  // ---------- Reply composition (single vs smart-split) ----------
  function normalize(t: string): string {
    return t.replace(/\s+\n+/g, ' ').replace(/\n+/g, '\n').replace(/\s{2,}/g, ' ').trim();
  }

  function splitBySentence(t: string): string[] {
    return t
      .split(/(?<=[\.!\?…。！？])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  function composeSingleMessage(t: string): string {
    let s = normalize(t);
    // Fix duplicated greetings like "Chào em!... Chào bạn!"
    s = s.replace(/(Chào\s+(em|con|bạn|cô\/chú)![^\n]*?)\s*Chào\s+(em|con|bạn|cô\/chú)!/gi, '$1');
    // Convert stray " * " bullets to markdown list with newlines
    s = s.replace(/\s*\*\s+/g, '\n- ');
    // Ensure list starts on a new line after colon/period/parenthesis
    s = s.replace(/([:\.\)])\s*-\s+/g, '$1\n- ');
    // If there are consecutive dashes without newline (e.g., ";- "), force newline
    s = s.replace(/([^\n])\s+-\s+(?=[A-Za-zÀ-ỹ0-9])/g, '$1\n- ');
    // Transform pattern like "*Tiêu đề*:- Nội dung" -> "- **Tiêu đề**: Nội dung"
    s = s.replace(/\n-\s*\*([^*]+)\*\s*:\s*-\s*/g, '\n- **$1**: ');
    // If bullets accidentally keep italics like "-*Tiêu đề*: " -> normalize to bold
    s = s.replace(/\n-\s*\*([^*]+)\*\s*:/g, '\n- **$1**:');
    // Cleanup leftover single asterisks around Vietnamese words inside bullets
    s = s.replace(/\n-\s*\*\s*/g, '\n- ');
    // Collapse multiple blank lines
    s = s.replace(/\n{3,}/g, '\n\n');
    return s;
  }

  function composeSmartSplit(t: string): [string, string] {
    const n = normalize(t);
    const sentences = splitBySentence(n);
    // build lead with first 2-3 sentences to be self-contained
    let lead = sentences.slice(0, 2).join(' ');
    const MIN_LEAD_CHARS = 120;
    if (lead.length < MIN_LEAD_CHARS && sentences.length > 2) {
      lead = sentences.slice(0, 3).join(' ');
    }
    const rest = n.slice(lead.length).trim();
    const details = rest.length > 0 ? rest : '';
    return [lead, details];
  }

  const forceSingle = String(process.env.RAG_FORCE_SINGLE ?? '1') === '1';
  const maxMessages = Number(process.env.RAG_MAX_MESSAGES ?? 1);
  const splitMode = String(process.env.RAG_SPLIT_MODE || 'smart');
  const shouldTrySplit = !forceSingle && maxMessages >= 2 && (text.length >= 450 || /(\n[-*•]|;)/.test(text));

  if (shouldTrySplit && splitMode === 'smart') {
    const [lead, details] = composeSmartSplit(text);
    const segs = details ? [lead, details] : [lead];
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i]!;
      const segChunks = seg.match(/.{1,200}/g) || [seg];
      for (const c of segChunks) {
        yield c;
      }
      if (i < segs.length - 1) yield '[[MSG_BREAK]]';
    }
  } else {
    const single = composeSingleMessage(text);
    const chunks = single.match(/.{1,200}/g) || [single];
    for (const c of chunks) yield c;
  }
  // citations: send in a separate control token for FE to render under the bubble
  const cites = docs.slice(0, 4).map(d => ({ source: String(d.metadata?.source || '' ) }));
  yield `[[CITATIONS_JSON:${JSON.stringify(cites)}]]`;
}


