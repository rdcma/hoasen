# Kế hoạch tối ưu tách tin nhắn (giọng giáo viên thân thiện)

Mục tiêu: Giảm cảm giác “cộc/ hụt” khi tách 2 tin nhắn; bảo đảm giọng nói tự nhiên như cô giáo tư vấn. Đồng thời cho phép gộp thành 1 tin khi phù hợp.

## 1) Phương án A – Gộp lại thành 1 tin (khuyến nghị mặc định)
- Khi câu trả lời ngắn–trung bình (< 450 ký tự hoặc < 90 từ), hiển thị 1 tin duy nhất với cấu trúc:
  1) Lời chào thân thiện (1 câu).
  2) Khẳng định/định hướng chính (1–2 câu ngắn).
  3) Liệt kê 2–3 gạch đầu dòng ngắn, in đậm tiêu đề mỗi mục.
  4) Câu gợi ý/CTA kết thúc (1 câu).
- Lợi ích: Nhịp tự nhiên, tránh bị “ngắt mạch” trong hội thoại, ít thao tác render.

Triển khai (server):
- Sau khi có `text` cuối từ LLM, chạy `composeSingleMessage(text, style='teacher')`:
  - Chuẩn hoá: cắt khoảng trắng, bỏ xuống dòng thừa.
  - Áp quy tắc giọng cô giáo: chào + khẳng định + bullets + CTA.
  - Tự động tạo bullets nếu phát hiện danh sách bằng dấu chấm phẩy/“;”.
- Stream: phát liên tục 1 bong bóng, không chèn `[[MSG_BREAK]]`.

Cấu hình:
- `RAG_MAX_MESSAGES=1` (mặc định mới).

## 2) Phương án B – Tách thông minh hơn (2 tin nhắn tự nhiên)
Dùng khi câu trả lời dài (≥ 450 ký tự) hoặc có nhiều ý cần triển khai.

Nguyên tắc tách:
- Tin 1 (tự chứa): chào + câu khẳng định rõ ràng + một câu dẫn vào phần chi tiết. Không chứa dấu “: *” mở đầu danh sách dang dở.
- Tin 2: liệt kê gọn gàng (bullets), mỗi bullet < 120 ký tự, có tiêu đề đậm, kèm CTA ngắn cuối tin.
- Không tách giữa câu/giữa danh sách. Không tách nếu tin 1 < 120 ký tự.

Thuật toán đề xuất (server):
1) Chuẩn hoá `text` → `normalized`.
2) Tách câu `sentences = splitBySentence(normalized)`.
3) Xây `lead` (tin 1) theo quy tắc:
   - `lead = greeting + mainAffirm + bridge`.
   - `greeting` lấy từ mẫu cố định (VD: “Chào con, yên tâm nhé!”) hoặc từ văn bản nếu có.
   - `mainAffirm`: câu ngắn khẳng định/định hướng (ưu tiên câu chứa “có thể/được/đủ điều kiện”).
   - `bridge`: “Cô gợi ý vài cách phù hợp nè:” (nếu có danh sách phía sau).
4) Tách danh sách `items = extractBullets(normalized)` (dựa vào dấu “-”, “*”, “;”, hoặc pattern "Xét ...").
5) `details = renderBullets(items, max=3)` + `cta` (VD: “Cần cô tư vấn chi tiết mục nào cứ nói nhé!”).
6) Xuất stream: `lead` → `[[MSG_BREAK]]` → `details + cta`.

Ngưỡng/biến số:
- `MIN_LEAD_CHARS=120`, `MAX_BULLETS=3`, `MAX_BULLET_LEN=120`.
- `RAG_MAX_MESSAGES=2`, `RAG_SPLIT_MODE='smart'`.

## 3) Thay đổi cụ thể cần làm
- Server (`pipeline.ts`):
  - [ ] Thêm `composeSingleMessage()` và `composeSmartSplit()` thực hiện chiến lược A/B.
  - [ ] Đọc cấu hình: `RAG_MAX_MESSAGES`, `RAG_SPLIT_MODE`.
  - [ ] Nếu `MAX_MESSAGES==1` → A; nếu `==2 && split_mode=='smart' && text_dài` → B; ngược lại A.
- Client:
  - [x] Đang hỗ trợ `[[MSG_BREAK]]`. Giữ nguyên.
  - [ ] Thêm hiệu ứng “đang gõ” ngắn khi chuẩn bị tin 2 (UX mềm hơn).

## 4) Pseudo-code
```ts
function composeSingleMessage(text: string): string {
  const t = normalize(text);
  const greeting = 'Chào con, yên tâm nhé! ';
  const main = pickAffirmSentence(t);
  const bullets = toBullets(t, 3); // optional
  const cta = 'Cần cô hỗ trợ thêm phần nào, con nói để cô tư vấn nhé!';
  return format({ greeting, main, bullets, cta });
}

function composeSmartSplit(text: string): [string, string] {
  const t = normalize(text);
  const lead = greeting() + shortAffirm(t) + bridge(t);
  const details = bullets(t, 3) + cta();
  return [lead, details];
}
```

## 5) Ví dụ kỳ vọng (2 tin nhắn)
- Tin 1: “Chào con, yên tâm nhé! Với học lực khá, con vẫn có thể xét tuyển vào HSU. Cô gợi ý vài cách phù hợp nè: ”
- Tin 2 (bullets): “- **Xét học bạ**: …; - **ĐGNL**: …; - **Phỏng vấn**: …  Cuối tin: ‘Cần cô hỗ trợ mục nào, con nhắn cô nhé!’”

## 6) Lộ trình
- Ngày 1: Code composeSingleMessage + flag `RAG_MAX_MESSAGES` (mặc định 1).
- Ngày 2: Code composeSmartSplit + `RAG_SPLIT_MODE=smart`, thêm ngưỡng, test thực tế.
- Ngày 3: Nắn prompt để luôn tạo được lead/bullets ổn định; bổ sung unit test cho splitter.

## 7) Rủi ro & xử lý
- LLM không sinh danh sách → fallback chỉ 1 tin.
- Văn bản liệt kê lẫn dấu câu → `extractBullets` gom sai → giới hạn độ dài và lọc kí tự đặc biệt trước khi render.
- Tiếng Việt dấu câu đa dạng → tách câu dùng regex đa ngôn ngữ và fallback theo dấu “. ! ? …”.

---
Tạm thời chuyển mặc định sang **1 tin** để giọng tự nhiên hơn; cơ chế tách thông minh sẽ kích hoạt khi câu trả lời dài và có danh sách rõ ràng.

