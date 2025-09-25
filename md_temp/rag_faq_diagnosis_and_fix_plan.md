# RAG FAQ Diagnosis & Fix Plan (HSU Chatbot)

Mục tiêu: Giải thích vì sao câu hỏi “học lực khá vào HSU được không?” chưa được trả lời đúng từ `docs/chatbot_faqs.md`, và kế hoạch khắc phục để khai thác FAQs hiệu quả.

## Hiện trạng kỹ thuật (rút gọn)
- Loader: đọc Markdown thô rồi chunk bằng `RecursiveCharacterTextSplitter` (`chunkSize=1000`, `overlap=200`). Không trích heading/metadata.
- Vector store: `MemoryVectorStore` + `GoogleGenerativeAIEmbeddings` (`text-embedding-004`).
- Retriever: `asRetriever({ k=6 })` (mặc định, không MMR/hybrid).
- Rerank: chưa có (LLM không chấm điểm lại).
- Prompt: tổng hợp tất cả chunk trả về thành một context lớn, ràng buộc “chỉ dùng context, thiếu dữ liệu thì nói chưa có”. Không boost ưu tiên `chatbot_faqs.md`.

## Vì sao FAQs chưa phát huy hiệu quả
1) Retrieval chưa đủ “nhạy” với ngôn ngữ tự nhiên của người dùng
   - Câu người dùng: “em chỉ học lực khá có ứng tuyển được ko?”
   - Câu FAQ: “Học lực khá vào HSU được không?”
   - Với retriever mặc định (cosine trên embeddings) và k=6, kết quả dễ bị pha loãng bởi các chunk khác (BA script, project summary). Không có LLM rerank/MMR để kéo đúng chunk lên trên.

2) Chunking Markdown không giữ cấu trúc câu hỏi–trả lời
   - Loader hiện tại chỉ đọc plain text, không tách theo heading. Chunk có thể chứa cả phần trước/sau, làm giảm độ “tập trung” của tín hiệu cụm từ “học lực khá”.

3) Prompt “quá thận trọng” dẫn đến fallback sớm
   - Khi không nhìn thấy con số “điểm”, mô hình có xu hướng coi là “thiếu chi tiết” và phát sinh câu trả lời kiểu: “chưa có thông tin chi tiết”.
   - FAQs đã khẳng định “Có, có nhiều phương thức xét” nhưng không có con số → cần hướng dẫn prompt hiểu đây là “đủ để trả lời khẳng định”.

4) Không ưu tiên nguồn `chatbot_faqs.md`
   - Kỳ vọng: câu hỏi phổ biến nên lấy từ FAQs ngắn gọn trước.
   - Thực tế: không có boost điểm theo nguồn, nên các chunk chung chung có thể được LLM tham chiếu thay vì FAQs.

## Kế hoạch khắc phục (ưu tiên theo tác động)
1) Cải thiện truy hồi (retrieval)
   - Bật MMR và tăng recall:
     - `asRetriever({ k: 8, searchType: 'mmr', fetchK: 40 })`.
   - Thêm query-expansion nhẹ (RAG-Fusion mini) cho các từ khoá: "học lực khá", "đủ điều kiện", "xét học bạ", "ĐGNL", "phỏng vấn".
   - Hybrid retrieval (tùy chọn): kết hợp BM25 + embeddings bằng `EnsembleRetriever` để bắt tốt cụm từ chính xác "học lực khá".

2) Rerank bằng LLM (map-rerank)
   - Cho top 12 ứng viên qua LLM chấm liên quan → chọn top 4. Tăng tỷ lệ chọn đúng chunk FAQs.

3) Markdown-aware splitting
   - Dùng `MarkdownTextSplitter` (hoặc tách theo heading H2/H3) để đảm bảo mỗi chunk gắn liền Q&A.
   - Ghi metadata: `source`, `heading`, `section` để hiển thị citation rõ ràng và hỗ trợ rerank.

4) Ưu tiên nguồn FAQs
   - Boost điểm cho file/path `chatbot_faqs.md` (+0.1~0.2 vào score) trong lúc hợp nhất kết quả.
   - Khi câu hỏi trùng tiêu đề trong FAQs ngắn (exact/near-exact match) → trả lời trực tiếp từ FAQs trước, rồi mới fallback sang context khác.

5) Điều chỉnh prompt
   - Thêm quy tắc: “Nếu context nêu rõ ‘có nhiều phương thức xét’ mà không có con số cụ thể, vẫn trả lời KHẲNG ĐỊNH ‘Có thể xét tuyển’ và liệt kê 3 phương thức (học bạ/ĐGNL/phỏng vấn), trích dẫn nguồn.”
   - Chỉ dùng fallback “chưa có thông tin chi tiết” khi không có chunk nào liên quan.

6) Dọn dữ liệu (nếu cần)
   - Giữ phần “FAQs ngắn gọn” làm ưu tiên; phần “FAQs dài” giữ vai trò tham khảo; tránh trùng lặp gây loãng.

## Công việc đề xuất (Implementation tasks) & trạng thái
- Retriever & Rerank
  - [x] Sửa `ensureStore().asRetriever({ k: 8, searchType: 'mmr', fetchK: 40 })`.
  - [x] Thêm hàm `expandQueries(q)` tạo 2–3 biến thể rồi hợp nhất kết quả.
  - [x] Thêm LLM rerank: chấm điểm top 12 → chọn top 4.
- Loader & Splitter
  - [x] Thay `RecursiveCharacterTextSplitter` bằng `MarkdownTextSplitter` để giữ khối Q&A.
  - [ ] Gắn metadata chi tiết `heading`, `lineRange` (chưa làm; hiện mới có `source`).
- Scoring ưu tiên FAQs
  - [x] Boost ưu tiên khi `source` chứa `chatbot_faqs.md` trong hợp nhất kết quả.
  - [ ] Rule khớp tiêu đề gần giống → direct answer (chưa làm).
- Prompt
  - [x] Cập nhật system prompt: khẳng định khi context nêu “nhiều phương thức xét”, chỉ fallback khi thật sự không có đoạn liên quan.
- Kiểm thử
  - [x] Thử nghiệm “học lực khá/điểm không cao/xét học bạ/ĐGNL/phỏng vấn” thủ công; đã reindex sau thay đổi.
  - [ ] Bổ sung bộ test tự động và logging hit-rate retriever.

## Vì sao hiện tại chưa dùng FAQs hiệu quả?
- Truy hồi mặc định + thiếu rerank khiến chunk FAQs không luôn lọt top.
- Chunking Markdown không bảo toàn Q&A nên tín hiệu yếu hơn.
- Prompt yêu cầu “thiếu dữ liệu thì nói chưa có” đẩy mô hình về fallback khi không thấy con số, dù FAQs đã đủ để trả lời “Có”.
- Không có ưu tiên nguồn FAQs nên các phần mô tả tổng quan lấn át.

## Kết luận
Tổ hợp cải tiến nhỏ (MMR + Markdown-aware splitting + rerank + ưu tiên FAQs + sửa prompt) sẽ giúp bot trích đúng câu trả lời “Có, HSU có nhiều phương thức xét: học bạ/ĐGNL/phỏng vấn” và trích dẫn `chatbot_faqs.md`, không còn rơi vào fallback “chưa có thông tin chi tiết”.
