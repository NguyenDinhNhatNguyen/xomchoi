// The 24 event cards of the classic mode (docs/wolf-rules.md, E1-E10).
// night: takes effect the next night (E5); otherwise the same day.
const W = 'wolf', V = 'village', N = 'none';
export const EVENTS = {
  fullMoon: { name: 'Trăng tròn', favor: W, night: true, desc: 'Đêm nay bầy Sói cắn thêm một người.' },
  eclipse: { name: 'Nhật thực', favor: N, night: true, desc: 'Đêm nay không ai dùng được năng lực, kể cả Sói.' },
  rain: { name: 'Mưa lớn', favor: W, desc: 'Hôm nay không bỏ phiếu treo cổ.' },
  assembly: { name: 'Hội làng', favor: N, desc: 'Hôm nay mỗi người có 2 phiếu.' },
  reelect: { name: 'Bầu lại', favor: N, desc: 'Hôm nay làng bầu lại Thị trưởng.' },
  flu: { name: 'Cúm mùa', favor: N, desc: 'Hai người ngẫu nhiên bị câm hôm nay.' },
  letter: { name: 'Thư nặc danh', favor: V, desc: 'Máy nêu tên 3 người, trong đó có ít nhất một Sói.' },
  shuffle: { name: 'Đổi chỗ', favor: N, desc: 'Xáo lại vòng ngồi.' },
  quick: { name: 'Xử nhanh', favor: W, desc: 'Hôm nay chỉ có 1 phút thảo luận.' },
  whiteNight: { name: 'Đêm trắng', favor: V, night: true, desc: 'Đêm nay Tiên Tri soi được hai người.' },
  lastWords: { name: 'Lời trăng trối', favor: V, night: true, desc: 'Người chết đêm nay được để lại một câu cho cả làng.' },
  secret: { name: 'Phiếu kín', favor: W, desc: 'Hôm nay không ai thấy ai bầu ai, chỉ thấy kết quả.' },
  thickFog: { name: 'Sương dày', favor: W, night: true, desc: 'Người chết đêm nay chỉ được công bố vào sáng ngày kia.' },
  market: { name: 'Chợ phiên', favor: V, desc: 'Một người ngẫu nhiên nhận áo giáp.' },
  census: { name: 'Kiểm kê', favor: V, desc: 'Máy công bố số Sói còn sống.' },
  swap: { name: 'Tráo vai', favor: N, desc: 'Hai người ngẫu nhiên đổi vai cho nhau, chỉ hai người đó biết.' },
  wisp: { name: 'Ma trơi', favor: V, night: true, desc: 'Đêm nay mỗi Sói tự chọn, không thấy đồng đội chọn ai. Máy bốc một mục tiêu.' },
  rooster: { name: 'Gà gáy sớm', favor: W, night: true, desc: 'Đêm nay chỉ có 10 giây.' },
  well: { name: 'Giếng ước', favor: N, desc: 'Người bị treo hôm nay được đoán vai của một người. Trúng thì người đó chết theo.' },
  rumor: { name: 'Tin đồn', favor: W, desc: 'Một người ngẫu nhiên nhận một tin đồn, có thể sai, về người khác.' },
  prayer: { name: 'Lễ cầu an', favor: V, night: true, desc: 'Đêm nay ai bị tấn công lần đầu cũng sống.' },
  robbery: { name: 'Trộm đêm', favor: W, desc: 'Một người ngẫu nhiên mất một lượt năng lực.' },
  torch: { name: 'Đuốc sáng', favor: V, desc: 'Máy báo đêm qua có bao nhiêu lượt ghé nhà.' },
  stranger: { name: 'Kẻ lạ mặt', favor: N, desc: 'Thêm một phiếu vào người đang được nhiều phiếu nhất.' },
};
// E8: all ticked by default, 8 cards help the wolves and 8 help the village.
export const DEFAULT_EVENTS = Object.keys(EVENTS);
