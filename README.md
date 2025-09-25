# HSU Chatbot Demo (TypeScript, Express, RAG + Gemini)

Demo chatbot tư vấn tuyển sinh Đại học Hoa Sen sử dụng TypeScript cho cả backend và frontend, kiến trúc tối giản (không dùng framework FE lớn), áp dụng RAG với LangChain + Google Gemini và ingest context từ các file Markdown trong `docs/`.

## Tính năng
- Giao diện chat đơn giản, thân thiện (HTML/CSS/TS thuần).
- Streaming SSE từ server.
- RAG: nạp dữ liệu từ `docs/`, splitting theo Markdown, embedding `text-embedding-004`, truy hồi MMR + LLM rerank.
- Trả lời tiếng Việt với phong cách giáo viên tư vấn (thân thiện, gần gũi), hiển thị Markdown đẹp (bullet/nhấn mạnh).
- Nguồn tham khảo hiển thị riêng bên dưới mỗi câu trả lời.
- Hỗ trợ gộp 1 tin nhắn hoặc tách thông minh 2 tin (lead + chi tiết), có thể cấu hình qua `.env`.

## Cấu trúc thư mục
```
.
├─ client/              # TypeScript client
│  └─ main.ts
├─ public/              # Tài nguyên tĩnh (serve trực tiếp)
│  ├─ index.html
│  └─ styles.css
├─ server/              # Backend Express + RAG
│  ├─ server.ts
│  └─ rag/
│     ├─ loader.ts
│     └─ pipeline.ts
├─ docs/                # Dữ liệu nguồn cho RAG (Markdown)
└─ md_temp/             # Tài liệu kế hoạch
```

## Yêu cầu
- Node.js 20+
- Google API Key (Gemini)

## Cấu hình môi trường
Tạo file `.env` ở thư mục gốc (có sẵn `.env.example` để tham khảo):
```
GOOGLE_API_KEY=your_key_here

# Server
PORT=3000

# Models
RAG_CHAT_MODEL=gemini-1.5-pro
RAG_CHAT_MODEL_FAST=gemini-1.5-flash
RAG_EMBEDDING_MODEL=text-embedding-004

# Generation params
RAG_TEMPERATURE=0.2
RAG_MAX_OUTPUT_TOKENS=1024

# Retrieval params
RAG_TOP_K=8
RAG_FETCH_K=40

# Data
RAG_DOCS_PATH=./docs

# Reply composition
# 1 = luôn gộp 1 tin; 0 = cho phép tách thông minh khi câu trả lời dài
RAG_FORCE_SINGLE=1
RAG_MAX_MESSAGES=2
RAG_SPLIT_MODE=smart
```

## Cài đặt & chạy
```
# 1) Cài deps (đã cài khi scaffold, nếu cần chạy lại)
npm install

# 2) Build client (bundle main.ts -> public/main.js)
npm run build

# 3) Chạy server (dev hot reload)
npm run dev
# hoặc chạy trực tiếp
npm start
```
Mở trình duyệt: `http://localhost:3000`

## API
- `GET /api/health` → `{ status: 'ok' }`
- `POST /api/chat` → SSE stream; body:
```
{
  "messages": [ { "role": "user", "content": "Học phí CNTT?" } ]
}
```
- `POST /api/reindex` → rebuild lại vector store từ `docs/` (dev)

## Ghi chú kỹ thuật
- Vector Store: in-memory (phục vụ demo). Có thể nâng cấp LanceDB/SQLite/Chroma.
- Splitting: Markdown-aware (ưu tiên theo heading), sau đó embedding bằng `text-embedding-004`.
- Retrieval: MMR (`k=8`, `fetchK=40`) + LLM rerank top-12 → top-4.
- Bảo mật: khóa API chỉ dùng phía server; client không gọi Gemini trực tiếp.
- Nếu không có `GOOGLE_API_KEY`, endpoint `/api/chat` sẽ trả thông báo hướng dẫn cấu hình.

## Kế hoạch & tài liệu
Xem `md_temp/plan_demo_chatbot_hoasen.md` và các file trong `docs/`.

## License
Demo nội bộ phục vụ minh hoạ kỹ thuật.
