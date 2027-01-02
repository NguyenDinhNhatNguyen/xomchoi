# Ai là gián điệp (trước đây là Kẻ nói dối)

Luật gốc giữ nguyên (đã có test trong `tests/liar.test.js`): 4-12 người, một người là gián điệp, mọi người lần lượt tả từ của mình bằng một câu rồi bỏ phiếu. Không được tự bầu mình. Gián điệp bị bầu nhiều nhất thì phe dân thắng. Bầu nhầm hoặc hòa phiếu thì gián điệp thắng.

- **GD1:** Kiểu "Gián điệp nhận từ hơi khác" (mặc định): mọi người nhận cùng một từ, gián điệp nhận từ hơi khác và không biết mình là gián điệp.
- **GD2:** Kiểu "Gián điệp không có từ": gián điệp không nhận từ và biết mình là gián điệp. Những người khác nhận cùng một từ.
- **GD3:** Ở kiểu GD2, gián điệp bị bầu trúng thì được đoán từ chung một lần. Đoán đúng thì gián điệp vẫn thắng. So sánh không phân biệt hoa thường, dấu và khoảng trắng thừa.
- **GD4:** Chủ phòng tự gõ bộ từ riêng, mỗi dòng một cặp "từ chung / từ của gián điệp", ví dụ tên bài hát. Kiểu GD2 chỉ cần từ chung. Có bộ từ riêng thì máy chỉ chọn trong bộ đó. Mỗi từ dài tối đa 40 ký tự. Chỉ là chữ, không có nhạc.

## Kiểu có Mũ trắng (5-12 người)
- **GD5:** Một người là gián điệp, nhận từ hơi khác và không biết mình là gián điệp. Một người khác là Mũ trắng, không có từ và biết mình là Mũ trắng. Những người còn lại nhận từ chung.
- **GD6:** Chơi nhiều vòng. Mỗi vòng những người còn trong ván tả từ rồi bầu. Người bị bầu nhiều nhất bị loại và lật vai. Hòa phiếu thì không ai bị loại, sang vòng mới. Người bị loại không tả, không bầu nữa.
- **GD7:** Mũ trắng bị loại thì được đoán từ chung một lần (so sánh như GD3). Đoán đúng thì Mũ trắng thắng một mình và hết ván. Đoán sai thì ván chơi tiếp.
- **GD8:** Gián điệp và Mũ trắng đều bị loại thì phe dân thắng.
- **GD9:** Số gián điệp và Mũ trắng còn trong ván bằng hoặc nhiều hơn số dân còn lại thì những người đó cùng thắng.

## Bộ từ người lớn
- **GD10:** Chủ phòng bật "Bộ từ người lớn" ở sảnh thì máy chọn cặp từ trong bộ người lớn (đi làm, nhậu, hẹn hò, tiền nong, gia đình) thay cho bộ mặc định. Bộ từ riêng tự gõ (GD4) vẫn được ưu tiên. Mặc định tắt. Bộ này không có nội dung khiêu dâm hay từ xúc phạm.

## Bot (tự quyết)
- **GD11:** Mỗi cặp từ có sẵn câu gợi ý do mình tự viết: câu hợp cả hai từ, câu chỉ hợp từ thứ nhất, câu chỉ hợp từ thứ hai. Tới phần tả, bot lần lượt đưa ra một câu hiện cho mọi người.
- **GD12:** Người chơi gõ câu tả được, tối đa 80 ký tự, mỗi vòng một câu, không bắt buộc. Bot chỉ biết câu đã gõ.
- **GD13:** Bot bầu người có câu lệch với từ của nó nhất. Bot không được biết ai là gián điệp. Bot dễ bầu đại một nửa số lần. Từ tự gõ và từ người lớn không có câu gợi ý nên bot tả chung chung và bầu đại.
- **GD14:** Bot không có từ thì đoán từ qua câu của người khác. Tỉ lệ biết chắc: dễ 20%, vừa 40%, khó 65%.

## Đồng hồ (tự quyết)
- **GD15:** Chủ phòng chọn thời gian tả cho mỗi người (mặc định 30 giây, cả bàn dùng chung tổng số giờ) và thời gian bầu (mặc định 60 giây, dùng cho cả lúc đoán từ). Có lựa chọn không giới hạn. Hết giờ tả thì mở bỏ phiếu. Hết giờ bầu thì chốt số phiếu đang có. Hết giờ đoán thì coi như đoán sai. Phòng tạm dừng thì đồng hồ dừng.
