// Bộ từ người lớn: grown-up topics (đi làm, nhậu, hẹn hò, tiền nong, gia đình). No explicit content, no slurs.
// The host turns it on in the lobby; the default lists stay for kids. Written for this site; change freely.
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

// Ai là gián điệp: [từ chung, từ của gián điệp].
export const ADULT_PAIRS = [
  ['Bia', 'Rượu'], ['Nhậu', 'Tiệc tùng'], ['Say xỉn', 'Ngà ngà'], ['Quán nhậu', 'Quán karaoke'], ['Mồi nhậu', 'Đồ ăn vặt'],
  ['Thuốc lá', 'Thuốc lào'], ['Cà phê sáng', 'Trà đá vỉa hè'], ['Đi bar', 'Đi club'], ['Rượu vang', 'Rượu nếp'], ['Cụng ly', 'Trăm phần trăm'],
  ['Hẹn hò', 'Đi xem mắt'], ['Người yêu cũ', 'Crush'], ['Thả thính', 'Tán tỉnh'], ['Cắm sừng', 'Ngoại tình'], ['Chia tay', 'Ly hôn'],
  ['Cầu hôn', 'Đám hỏi'], ['Đám cưới', 'Tiệc cưới'], ['Tuần trăng mật', 'Du lịch hai người'], ['Mẹ chồng', 'Mẹ vợ'], ['Bố vợ', 'Bố chồng'],
  ['Ghen tuông', 'Kiểm tra điện thoại'], ['Ế', 'Độc thân'], ['Trai đểu', 'Gái hư'], ['Phốt', 'Drama'], ['Tin đồn', 'Bóc phốt'],
  ['Lương tháng', 'Thưởng Tết'], ['Sếp', 'Trưởng phòng'], ['Tăng ca', 'Làm thêm cuối tuần'], ['Họp giao ban', 'Họp online'], ['Nghỉ việc', 'Bị đuổi việc'],
  ['Phỏng vấn xin việc', 'Thử việc'], ['Đồng nghiệp', 'Đối thủ cạnh tranh'], ['Deadline', 'Báo cáo cuối tháng'], ['Đi công tác', 'Đi hội thảo'], ['Nịnh sếp', 'Xin tăng lương'],
  ['Tiền nhà', 'Tiền điện nước'], ['Vay ngân hàng', 'Vay nóng'], ['Thẻ tín dụng', 'Trả góp'], ['Chứng khoán', 'Tiền ảo'], ['Đất nền', 'Chung cư'],
  ['Thuế thu nhập', 'Bảo hiểm xã hội'], ['Quỹ đen', 'Tiền tiết kiệm'], ['Lì xì', 'Phong bì đám cưới'], ['Đòi nợ', 'Trốn nợ'], ['Hụi', 'Gửi tiết kiệm'],
  ['Đánh ghen', 'Cãi nhau'], ['Hàng xóm nhiều chuyện', 'Hội chị em bạn dì'], ['Họp lớp', 'Họp phụ huynh'], ['Con dâu', 'Con rể'], ['Ở rể', 'Ra ở riêng'],
  ['Đánh bài', 'Lô đề'], ['Cá độ bóng đá', 'Xem bóng đá đêm'], ['Phạt nguội', 'Bị công an thổi'], ['Nồng độ cồn', 'Thổi phạt'], ['Gọi xe ôm', 'Gọi taxi khuya'],
  ['Mất ngủ', 'Thức khuya'], ['Đau lưng', 'Đau dạ dày'], ['Hói đầu', 'Tóc bạc'], ['Bụng bia', 'Mỡ bụng'], ['Tập gym', 'Chạy bộ buổi sáng'],
  ['Spa', 'Massage'], ['Phẫu thuật thẩm mỹ', 'Tiêm filler'], ['Xăm hình', 'Xỏ khuyên'], ['Hút shisha', 'Thuốc lá điện tử'], ['Rượu thuốc', 'Rượu ngâm'],
];

// Vẽ đoán.
export const ADULT_DRAW = list(`chai bia, ly rượu, cụng ly, say xỉn, quán nhậu, mồi nhậu, đá banh trên tivi, cá độ, bài tây, xúc xắc,
  thuốc lá, gạt tàn, nhẫn cưới, cầu hôn, váy cưới, mẹ chồng, đánh ghen, chia tay, hẹn hò, trái tim tan vỡ,
  sếp, tăng ca, cuộc họp, deadline, lương, thẻ tín dụng, đòi nợ, két sắt, phong bì, tiền lì xì,
  bụng bia, hói đầu, tập gym, mất ngủ, cà phê, karaoke, micro, đèn mờ, tiệc độc thân, bánh kem sinh nhật,
  hóa đơn tiền điện, chìa khóa xe, cảnh sát giao thông, xe ôm, nhà nghỉ, vali, máy bay, bãi biển, kính râm, rượu vang`);

// Mật lệnh.
export const ADULT_CODEWORDS = list(`bia, rượu, nhậu, ly, quán, sếp, lương, nợ, ví, thẻ, ngân hàng, cưới, vợ, chồng, người yêu, ghen,
  hẹn hò, chia tay, nhẫn, hoa hồng, cà phê, thuốc, gym, bụng, tóc, ngủ, đêm, bar, nhạc, karaoke, bài, cá độ,
  bóng đá, xe, đường, phạt, công an, nhà, đất, thuế, hụi, vàng, tiền, Tết, lì xì, họp, việc, nghỉ, du lịch, biển`);
