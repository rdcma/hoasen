# Kịch bản Business Analyst (BA) cho Chatbot Tư vấn Tuyển sinh Đại học Hoa Sen

**Dự án**: Xây dựng Chatbot Tư vấn Tuyển sinh cho Đại học Hoa Sen (HSU)

**Phiên bản**: 1.0

**Ngày tạo**: 24/09/2025

## 1. Giới thiệu

### 1.1. Mục đích

Tài liệu này mô tả các yêu cầu nghiệp vụ (business requirements) và kịch bản sử dụng cho chatbot tư vấn tuyển sinh của Đại học Hoa Sen. Chatbot được xây dựng nhằm mục đích:

- **Tự động hóa việc trả lời các câu hỏi thường gặp** của học sinh và phụ huynh trong quá trình tìm hiểu và đăng ký xét tuyển.
- **Cung cấp thông tin chính xác, nhanh chóng và 24/7** về các chương trình đào tạo, phương thức tuyển sinh, học phí, và các thông tin liên quan khác.
- **Nâng cao trải nghiệm người dùng** và giảm tải cho đội ngũ tư vấn viên.
- **Thu thập thông tin và nhu cầu** của các ứng viên tiềm năng để hỗ trợ công tác tuyển sinh.

### 1.2. Bối cảnh

Trong bối cảnh cạnh tranh giáo dục đại học ngày càng gia tăng, việc ứng dụng công nghệ để tối ưu hóa quy trình tuyển sinh là một yêu cầu cấp thiết. Đại học Hoa Sen, với định hướng là một trường đại học năng động, hiện đại và chuẩn quốc tế, cần một công cụ chatbot thông minh để tiếp cận và hỗ trợ tốt hơn cho thế hệ học sinh mới - những người đã quen thuộc với các nền tảng số.

## 2. Đối tượng sử dụng (User Personas)

| Persona | Mô tả | Mục tiêu | Nhu cầu | Kênh tương tác ưa thích |
| :--- | :--- | :--- | :--- | :--- |
| **Học sinh THPT** | - 17-18 tuổi, đang tìm hiểu các trường đại học.<br>- Kỹ năng công nghệ tốt, thường xuyên sử dụng mạng xã hội và các ứng dụng nhắn tin.<br>- Mong muốn tìm hiểu về ngành học phù hợp với năng lực và sở thích. | - Tìm hiểu thông tin về các ngành học, chương trình đào tạo.<br>- So sánh điểm chuẩn, học phí giữa các trường.<br>- Nắm rõ quy trình xét tuyển. | - Thông tin nhanh, gọn, chính xác.<br>- Gợi ý ngành học dựa trên điểm số và thế mạnh.<br>- Hướng dẫn chi tiết về hồ sơ, thủ tục. | - Facebook Messenger<br>- Zalo<br>- Website Chatbot |
| **Phụ huynh** | - 40-55 tuổi, quan tâm đến tương lai của con em.<br>- Có thể không rành về công nghệ bằng con cái.<br>- Quan tâm nhiều đến học phí, chất lượng đào tạo, và cơ hội việc làm sau khi tốt nghiệp. | - Tìm hiểu về uy tín và chất lượng của trường.<br>- Nắm rõ thông tin về học phí và các chính sách học bổng.<br>- Đảm bảo con em lựa chọn đúng đắn. | - Thông tin rõ ràng, minh bạch, đáng tin cậy.<br>- Tư vấn chi tiết về các khoản phí.<br>- Thông tin về cơ hội việc làm và tỷ lệ thành công của sinh viên. | - Website Chatbot<br>- Zalo<br>- Hotline |

## 3. Kịch bản người dùng (User Scenarios / User Stories)

Các kịch bản dưới đây được xây dựng dựa trên các câu hỏi và nhu cầu thực tế của người dùng.

### 3.1. Kịch bản 1: Tìm hiểu về điều kiện xét tuyển

- **User Story**: Là một học sinh có học lực khá, tôi muốn biết liệu mình có đủ điều kiện xét tuyển vào trường hay không để có thể đưa ra quyết định.
- **Luồng tương tác**:
    1.  **User**: "Con học lực khá thì có xét tuyển được vào trường mình không?"
    2.  **Chatbot**: Chào bạn, Đại học Hoa Sen có nhiều phương thức xét tuyển linh hoạt cho các bạn học sinh có học lực khá. Bạn có thể tham khảo các phương thức sau:
        - Xét tuyển bằng học bạ THPT (chỉ cần điểm trung bình từ 6.0 trở lên).
        - Xét tuyển bằng kết quả thi Đánh giá năng lực.
        - Tham gia phỏng vấn xét tuyển trực tiếp với hội đồng ngành.
        Bạn có muốn tìm hiểu chi tiết về phương thức nào không?

### 3.2. Kịch bản 2: Tư vấn chọn ngành theo năng lực

- **User Story**: Là một học sinh yếu môn Toán nhưng giỏi Tiếng Anh, tôi muốn được tư vấn ngành học phù hợp để phát huy thế mạnh của mình.
- **Luồng tương tác**:
    1.  **User**: "Con học toán yếu, tiếng anh tốt thì con nên thi ngành nào?"
    2.  **Chatbot**: Chào bạn, với thế mạnh về Tiếng Anh, bạn có rất nhiều lựa chọn hấp dẫn tại Đại học Hoa Sen. Các ngành không yêu cầu quá cao về Toán và tập trung vào ngôn ngữ, giao tiếp bao gồm:
        - **Ngôn ngữ Anh**: Trở thành chuyên gia ngôn ngữ, biên phiên dịch, giảng viên.
        - **Kinh doanh quốc tế**: Sử dụng Tiếng Anh để làm việc trong môi trường đa quốc gia.
        - **Quản trị Du lịch - Nhà hàng - Khách sạn**: Ngành dịch vụ cao cấp rất cần nhân sự giỏi ngoại ngữ.
        - **Marketing / Truyền thông**: Sáng tạo nội dung và chiến lược bằng Tiếng Anh.
        Bạn có muốn tìm hiểu thêm về cơ hội nghề nghiệp của ngành nào không?

### 3.3. Kịch bản 3: Tìm hiểu về cơ hội nghề nghiệp

- **User Story**: Là một học sinh quan tâm đến ngành CNTT, tôi muốn biết sau khi ra trường sẽ làm những công việc gì để có định hướng rõ ràng hơn.
- **Luồng tương tác**:
    1.  **User**: "Cô ơi ngành công nghệ thông tin ra làm gì ạ?"
    2.  **Chatbot**: Chào bạn, sinh viên ngành Công nghệ thông tin của Đại học Hoa Sen sau khi tốt nghiệp có thể đảm nhận nhiều vị trí rất "hot" trên thị trường lao động như:
        - Lập trình viên phát triển phần mềm, ứng dụng di động, website.
        - Chuyên viên phân tích dữ liệu (Data Analyst).
        - Kỹ sư an ninh mạng (Cybersecurity Engineer).
        - Chuyên viên phát triển game.
        - Quản trị dự án công nghệ.
        Trường có mạng lưới hơn 1000 doanh nghiệp đối tác, đảm bảo 100% sinh viên có cơ hội thực tập và việc làm ngay sau khi tốt nghiệp. Bạn có muốn xem danh sách các công ty đối tác của khoa CNTT không?

### 3.4. Kịch bản 4: Hỏi về thông tin tuyển sinh chi tiết

- **User Story**: Là một học sinh/phụ huynh, tôi muốn biết thông tin chi tiết về học phí, điểm chuẩn, hồ sơ và quy trình xét tuyển để chuẩn bị tốt nhất.
- **Luồng tương tác (tổng hợp)**:
    - **User**: "Học phí ngành CNTT là bao nhiêu?"
    - **Chatbot**: Học phí ngành CNTT hệ tiêu chuẩn tại HSU khoảng 70-85 triệu đồng/năm và được cam kết không tăng trong suốt khóa học. Bạn có muốn tìm hiểu về các chương trình học bổng để giảm bớt gánh nặng tài chính không?
    - **User**: "Điểm chuẩn ngành CNTT năm ngoái là bao nhiêu?"
    - **Chatbot**: Năm 2024, điểm chuẩn ngành CNTT theo phương thức xét điểm thi THPT là 18.0 điểm, và xét học bạ là 6.0 điểm trung bình. Bạn có muốn xem điểm chuẩn của các ngành khác không?
    - **User**: "Hồ sơ xét tuyển cần những gì?"
    - **Chatbot**: (Liệt kê các giấy tờ cần thiết như trong file context).
    - **User**: "Làm sao để biết mình trúng tuyển?"
    - **Chatbot**: Bạn có thể tra cứu kết quả trên cổng thông tin tuyển sinh của trường. Khi có kết quả, trường sẽ gửi thông báo và bạn cần xác nhận nhập học trên hệ thống của Bộ GD&ĐT.

## 4. Yêu cầu chức năng (Functional Requirements)

- **F1: Giao diện hội thoại**: Chatbot phải có giao diện thân thiện, dễ sử dụng.
- **F2: Xử lý ngôn ngữ tự nhiên (NLP)**: Chatbot phải hiểu được các câu hỏi đa dạng của người dùng, bao gồm cả các từ viết tắt, sai chính tả, và ngôn ngữ nói hàng ngày.
- **F3: Cung cấp thông tin**: Chatbot phải có khả năng truy xuất và cung cấp thông tin chính xác từ cơ sở dữ liệu (context file) về:
    - Các ngành đào tạo.
    - Các phương thức tuyển sinh.
    - Điểm chuẩn và học phí.
    - Hồ sơ, thủ tục, mốc thời gian.
    - Cơ hội nghề nghiệp, chương trình học bổng.
- **F4: Tư vấn định hướng**: Chatbot có khả năng đưa ra gợi ý ngành học dựa trên thông tin đầu vào của người dùng (ví dụ: học lực, sở thích, thế mạnh).
- **F5: Thu thập thông tin người dùng**: Chatbot có thể hỏi và lưu lại thông tin liên hệ (tên, SĐT, email) của người dùng tiềm năng (với sự đồng ý của họ) để chuyển cho bộ phận tư vấn.
- **F6: Chuyển tiếp đến tư vấn viên**: Khi gặp câu hỏi phức tạp hoặc khi người dùng yêu cầu, chatbot phải có khả năng chuyển cuộc trò chuyện đến tư vấn viên là người thật.

## 5. Yêu cầu phi chức năng (Non-Functional Requirements)

- **NF1: Hiệu suất**: Chatbot phải phản hồi câu hỏi của người dùng trong vòng 2-3 giây.
- **NF2: Tính sẵn sàng**: Chatbot phải hoạt động 24/7.
- **NF3: Bảo mật**: Thông tin cá nhân của người dùng phải được bảo mật và chỉ được sử dụng cho mục đích tư vấn tuyển sinh.
- **NF4: Khả năng mở rộng**: Dễ dàng cập nhật thông tin mới (điểm chuẩn, học phí, ngành học mới) hàng năm.
- **NF5: Thân thiện**: Ngôn ngữ của chatbot cần tự nhiên, thân thiện, phù hợp với đối tượng học sinh, nhưng vẫn đảm bảo tính chuyên nghiệp.

## 6. Luồng hội thoại đề xuất (Proposed Conversation Flow)

1.  **Chào hỏi và giới thiệu**: Chatbot chào người dùng và giới thiệu mình là "Trợ lý ảo tuyển sinh của Đại học Hoa Sen".
2.  **Gợi ý các chủ đề chính**: Chatbot đưa ra các nút bấm hoặc gợi ý về các chủ đề được quan tâm nhất (VD: "Tìm hiểu ngành học", "Thông tin tuyển sinh", "Học phí & Học bổng", "Gặp tư vấn viên").
3.  **Tương tác hỏi-đáp**: Người dùng có thể chọn chủ đề hoặc tự gõ câu hỏi.
4.  **Xử lý và trả lời**: Chatbot phân tích câu hỏi và cung cấp câu trả lời từ cơ sở dữ liệu.
5.  **Duy trì hội thoại**: Sau mỗi câu trả lời, chatbot nên hỏi thêm "Bạn có cần hỗ trợ gì thêm không?" hoặc đưa ra các gợi ý liên quan để tiếp tục cuộc trò chuyện.
6.  **Kết thúc hoặc chuyển tiếp**: Nếu người dùng hài lòng, chatbot chào kết thúc. Nếu không thể trả lời hoặc có yêu cầu, chatbot sẽ chuyển đến tư vấn viên.

