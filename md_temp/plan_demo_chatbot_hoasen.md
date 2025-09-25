# Kế hoạch triển khai Demo Chatbot Tuyển sinh HSU (TypeScript, RAG + LLM)

**Mục tiêu**: Xây dựng bản demo chatbot tư vấn tuyển sinh cho Đại học Hoa Sen (HSU) dựa trên bộ tài liệu trong `docs/`, với giao diện đơn giản, thân thiện; sử dụng TypeScript cho cả FE và BE; áp dụng RAG + LLM-first; ingest context định dạng Markdown; cấu hình model dùng Google API Key theo `.env`.

## 1) Phạm vi và tiêu chí thành công

- **Phạm vi**: Demo web chatbot chạy local/dev, ingest các file Markdown trong `docs/`, trả lời bằng tiếng Việt, có trích dẫn nguồn (file + đoạn) và render Markdown.
- **Tiêu chí**:
  - Giao diện chat tối giản, responsive, hỗ trợ streaming.
  - RAG từ `docs/chatbot_faqs.md`, `docs/dai_hoc_hoa_sen_context.md`, `docs/chatbot_project_summary.md` (ưu tiên 2 file context + FAQs).
  - Câu trả lời có trích dẫn nguồn rõ ràng; không bịa thông tin; có fallback khi thiếu dữ liệu.
  - Cấu hình model qua `.env` dùng Google API Key; toàn bộ gọi LLM/Embeddings chạy server-side.

## 2) Kiến trúc giải pháp (đơn giản, không dùng framework lớn)

- **FE (TypeScript, không framework)**: HTML/CSS/TS thuần, bundle bằng `esbuild`.
  - File: `public/index.html`, `public/styles.css`, `client/main.ts` → build ra `public/main.js`.
  - Render Markdown bằng `marked` (hoặc `micromark`), highlight optional.
  - Streaming SSE từ API (`/api/chat`).

- **BE (TypeScript, Express)**: `express` phục vụ file tĩnh và API.
  - `/api/chat`: Nhận lịch sử hội thoại, gọi chuỗi RAG, stream kết quả + citations qua SSE.
  - `/api/reindex` (dev-only): Rebuild chỉ mục từ `docs/`.
  - `/api/health`.

- **Cấu trúc thư mục**:
  - `server/` (ts): `server.ts`, `rag/loader.ts`, `rag/pipeline.ts`.
  - `client/` (ts): `main.ts`, `ui.ts`.
  - `public/`: `index.html`, `styles.css`, `main.js` (build output).
  - `docs/`: nguồn dữ liệu RAG (hiện có).
  - `scripts/`: `build.js` (esbuild), `dev` script.

- **RAG Pipeline (LangChainJS + Google)**:
  - Loader: `MarkdownTextLoader` đọc các file trong `./docs`.
  - Splitter: `RecursiveCharacterTextSplitter` (chunk 800-1000 chars, overlap 150-200).
  - Embeddings: `GoogleGenerativeAIEmbeddings` (model: `text-embedding-004`).
  - Vector Store: `MemoryVectorStore` (demo, in-memory). Tùy chọn nâng cấp: LanceDB/SQLite hoặc Chroma.
  - Retriever: k=6, `searchType: "mmr"`, `fetchK: 20`.
  - Rerank: LLM-based scoring (map-rerank) trên top 10 để chọn top 4.
  - Prompt: system + instructions (Vietnamese; style theo BA; chống ảo tưởng; trích dẫn nguồn).
  - Answer: Markdown + block "Nguồn tham khảo" hiển thị file + tiêu đề mục.

- **LLM**: `ChatGoogleGenerativeAI` với `gemini-1.5-pro` (mặc định) và `gemini-1.5-flash` (nhanh). Temp 0.2-0.3, topP 0.9.

- **Nhớ hội thoại (Conversational RAG)**:
  - Giữ context 5-10 turns gần nhất (summary + recent window).
  - Query Rewriting: optional RAG-Fusion (tạo 2-3 truy vấn biến thể) khi câu hỏi mơ hồ.

## 3) Cấu hình môi trường (.env)

Lưu ý: Tên biến có thể điều chỉnh để khớp file `.env` đính kèm. Đề xuất mặc định:

```bash
# Bắt buộc
GOOGLE_API_KEY=...

# Model
RAG_CHAT_MODEL=gemini-1.5-pro
RAG_CHAT_MODEL_FAST=gemini-1.5-flash
RAG_EMBEDDING_MODEL=text-embedding-004

# Tinh chỉnh
RAG_TEMPERATURE=0.2
RAG_MAX_OUTPUT_TOKENS=1024
RAG_TOP_K=6
RAG_FETCH_K=20

# Tài liệu nguồn
RAG_DOCS_PATH=./docs
```

## 4) Luồng xử lý end-to-end

1. FE gửi `POST /api/chat` với `{ messages, options }`.
2. Server chuẩn hóa query, thực hiện Query Rewriting (nếu cần).
3. Retriever lấy k=6 chunks từ Vector Store (MMR), sau đó LLM rerank -> chọn top 4.
4. Xây dựng prompt (system + context + hướng dẫn trích dẫn + style) -> gọi `gemini` streaming.
5. Stream token về FE; cuối message gửi metadata citations (file, heading, score).
6. FE render Markdown + danh sách nguồn; gợi ý câu hỏi tiếp theo.

## 5) Thiết kế Prompt (chuẩn hoá theo BA và context HSU)

- System (tóm tắt):
  - Bạn là Trợ lý ảo tuyển sinh của Đại học Hoa Sen. Trả lời bằng tiếng Việt chuẩn, thân thiện, súc tích, dùng bullet khi phù hợp.
  - Chỉ sử dụng thông tin từ context cung cấp. Nếu thiếu dữ liệu, nói rõ "hiện chưa có thông tin" và gợi ý liên hệ Hotline/email HSU.
  - Luôn trích dẫn nguồn theo định dạng: `[Nguồn: <tên_file>.md, mục <heading>]`.
  - Ưu tiên thông tin từ `dai_hoc_hoa_sen_context.md` và `chatbot_faqs.md`.

- Template trả lời:
  - Mở đầu chào thân thiện; nội dung chính dạng bullet; kết thúc bằng câu hỏi mở.
  - Khối "Nguồn tham khảo" cuối câu trả lời.

## 6) Giao diện FE (đơn giản, tinh gọn, không framework)

- Layout 1 cột, header ngắn (logo HSU + tiêu đề), main chat box, footer nhỏ.
- Thành phần HTML cơ bản:
  - `#messages`: danh sách bong bóng trái/phải, render Markdown bằng `marked`.
  - `#chat-input` + nút Gửi; Enter gửi, Shift+Enter xuống dòng.
  - `#model-select` (tuỳ chọn): Pro/Flash.
  - Mỗi câu trả lời có khu vực citations ở dưới.
- UX:
  - Loading/typing indicator đơn giản.
  - Tự động focus input sau khi gửi.
  - Tối ưu cho mobile bằng CSS thuần.

## 7) Dữ liệu nguồn và ingest

- Nạp các file:
  - `docs/dai_hoc_hoa_sen_context.md`
  - `docs/chatbot_faqs.md`
  - `docs/chatbot_project_summary.md`
- Bộ chia nhỏ:
  - `chunkSize = 1000`, `chunkOverlap = 200`.
  - Lưu metadata: `source`, `heading` (h1-h3 gần nhất), `chunkIndex`.
- Reindex: chạy tự động lúc server khởi động, hoặc gọi `/api/reindex` trong dev.

## 8) API hợp đồng

- `POST /api/chat`
  - Request: `{ messages: Array<{ role: 'user'|'assistant'|'system', content: string }>, options?: { model?: string, temperature?: number } }`
  - Response: SSE stream text + cuối stream block JSON `{ citations: Array<{ source: string, heading?: string, score?: number }> }`.

- `POST /api/reindex` (dev)
  - Rebuild vector store từ `RAG_DOCS_PATH`.

- `GET /api/health`
  - `{ status: 'ok' }`.

## 9) Pseudocode chính (BE)

```ts
// server/rag/loader.ts
export async function buildVectorStore() {
  const docs = await loadMarkdownDocs(process.env.RAG_DOCS_PATH!);
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });
  const splitDocs = await splitter.splitDocuments(docs);
  const embeddings = new GoogleGenerativeAIEmbeddings({ model: process.env.RAG_EMBEDDING_MODEL || 'text-embedding-004', apiKey: process.env.GOOGLE_API_KEY });
  const store = await MemoryVectorStore.fromDocuments(splitDocs, embeddings);
  return store;
}

// server/rag/pipeline.ts
export async function answerQuestion(messages) {
  const llm = new ChatGoogleGenerativeAI({
    modelName: process.env.RAG_CHAT_MODEL || 'gemini-1.5-pro',
    apiKey: process.env.GOOGLE_API_KEY,
    temperature: Number(process.env.RAG_TEMPERATURE ?? 0.2),
    maxOutputTokens: Number(process.env.RAG_MAX_OUTPUT_TOKENS ?? 1024)
  });

  const query = rewriteIfNeeded(messages);
  const retrieved = await store.asRetriever({ k: Number(process.env.RAG_TOP_K ?? 6), searchType: 'mmr', fetchK: Number(process.env.RAG_FETCH_K ?? 20) }).getRelevantDocuments(query);
  const reranked = await llmRerank(llm, query, retrieved, 4);
  const prompt = buildPrompt(messages, reranked);
  return streamGenerate(llm, prompt, { citations: toCitations(reranked) });
}

// server/server.ts (Express + SSE tối giản)
import express from 'express';
import cors from 'cors';
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

app.post('/api/chat', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  const { messages } = req.body;
  const stream = await answerQuestion(messages);
  for await (const chunk of stream) {
    res.write(`data: ${chunk}\n\n`);
  }
  res.end();
});

app.post('/api/reindex', async (_, res) => {
  await rebuildStore();
  res.json({ ok: true });
});

app.listen(process.env.PORT || 3000, () => console.log('Server started'));
```

## 10) Chống ảo tưởng và an toàn

- Chỉ trả lời dựa trên context; nếu thiếu, nói rõ và gợi ý liên hệ: Hotline `028 7300 7272`, Email `tuyensinh@hoasen.edu.vn`.
- Chặn yêu cầu ngoài phạm vi (tài trợ, thông tin nhạy cảm, chính sách nội bộ chưa công bố).
- Sanitize đầu vào; giới hạn độ dài input; rate limit API.

## 11) Kế hoạch triển khai theo mốc (không dùng Next.js)

- Ngày 1: Khởi tạo dự án TS thuần: `server/`, `client/`, `public/`; cấu hình esbuild; trang `index.html` + UI tối giản.
- Ngày 2: Tích hợp Google LLM (`@google/generative-ai`) qua LangChain; dựng endpoint `/api/health` và `/api/chat` (mock trả lời); client kết nối SSE.
- Ngày 3: Loader Markdown + Split + Embeddings + VectorStore (in-memory); nối RAG thực sự vào `/api/chat` + citations.
- Ngày 4: Rerank + Query Rewriting; polish UI (markdown render, model switch, mobile, typing indicator).
- Ngày 5: Kiểm thử theo bộ FAQs; tinh chỉnh prompt; log/telemetry; viết README.

## 12) Danh sách gói đề xuất

- Runtime: Node.js 20 LTS.
- BE: `express`, `cors`, `morgan`, `dotenv`.
- FE: không framework; `marked` để render Markdown; optional `highlight.js`.
- Build: `esbuild`, `tsx` (hoặc `ts-node-dev`) cho dev.
- AI/RAG: `langchain`, `@google/generative-ai`.
- Types: `@types/express`, `@types/node`.

## 12.1) Scripts đề xuất (npm)

```json
{
  "scripts": {
    "dev": "tsx watch server/server.ts",
    "build:client": "esbuild client/main.ts --bundle --sourcemap --outfile=public/main.js",
    "build": "npm run build:client",
    "start": "node dist/server.js" // nếu build server, hoặc chạy tsx server trực tiếp
  }
}
```

## 13) Kiểm thử chấp nhận (Acceptance)

- Nhập câu hỏi từ FAQs (ví dụ: học phí CNTT, điểm chuẩn 2024) -> nhận câu trả lời đúng, trích nguồn từ `dai_hoc_hoa_sen_context.md`.
- Câu hỏi mơ hồ ("Em học khá vào được không?") -> gợi ý phương thức xét tuyển, có nguồn.
- Câu hỏi ngoài phạm vi ("học bổng du học Canada?") -> từ chối lịch sự + hướng dẫn liên hệ.
- Tốc độ phản hồi < 3 giây với model `gemini-1.5-flash` trong local.

## 14) Hướng mở rộng sau demo

- Lưu trữ Vector Store bền vững (LanceDB/SQLite/Chroma), reindex incremental.
- Bộ nhớ hội thoại bền vững (Redis) + semantic memory.
- Kênh tích hợp: website HSU, Facebook Messenger, Zalo OA.
- Analytics: đánh giá truy vấn, đánh dấu câu trả lời tốt/xấu, vòng phản hồi cải tiến.
- Bảo mật: auth API key nội bộ, quota, audit logs.

---

Tài liệu nguồn chính dùng để RAG: `docs/dai_hoc_hoa_sen_context.md`, `docs/chatbot_faqs.md`, `docs/chatbot_project_summary.md`.


