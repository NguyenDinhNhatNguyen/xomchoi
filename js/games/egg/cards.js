// Ổ Trứng Rồng cards (docs/egg-rules.md). A card is { id, v }.
export const NAME = {
  egg: 'Trứng rồng', lull: 'Hát ru', nope: 'Không!', attack: 'Đẩy lượt', skip: 'Né', favor: 'Xin xỏ', shuffle: 'Xào bài', future: 'Ngó trước',
  pet1: 'Thằn lằn', pet2: 'Kỳ nhông', pet3: 'Tắc kè', pet4: 'Cá chép', pet5: 'Rùa vàng',
  gray: 'Trứng xám', rev: 'Quay đầu', bottom: 'Rút đáy', tattack: 'Đẩy chỉ định', alter: 'Sửa tương lai', wildpet: 'Thú hoang',
  hug: 'Ôm trứng', superskip: 'Né sạch', future5: 'Ngó 5', alter5: 'Sửa 5', swaptb: 'Đổi đầu đuôi', garbage: 'Dọn rác',
  catomic: 'Gom trứng', mark: 'Đánh dấu', curse: 'Bịt mắt',
  bell: 'Chuông', tower: 'Rương báu', pattack: 'Tự đẩy', share: 'Chia sẻ tương lai', hide: 'Chôn bài', potluck: 'Góp nồi', claim: 'Của tôi rồi',
  zombie: 'Rồng con', clone: 'Sao chép', arma: 'Tận thế', god: 'Thần Rồng', devil: 'Quỷ Rồng',
  timer: 'Trứng hẹn giờ', shield: 'Khiên', swaphand: 'Đổi tay',
};
export const HELP = {
  egg: 'Rút trúng mà không có Hát ru thì bị loại.', lull: 'Tự cứu bạn khi rút trúng Trứng rồng.', nope: 'Chặn một lá vừa đánh. Đánh được bất cứ lúc nào trong 3 giây chờ.',
  attack: 'Hết lượt không rút. Người kế chơi 2 lượt.', skip: 'Hết một lượt không rút.', favor: 'Một người phải tự chọn 1 lá đưa bạn.',
  shuffle: 'Xào lại chồng rút.', future: 'Xem 3 lá trên cùng.', gray: 'Lần đầu lật ngửa nhét lại. Lần sau thì bị loại.',
  rev: 'Đổi chiều chơi, hết một lượt không rút.', bottom: 'Hết lượt bằng lá dưới cùng.', tattack: 'Chọn một người phải chơi 2 lượt.',
  alter: 'Xem và xếp lại 3 lá trên cùng.', wildpet: 'Thay cho bất kỳ thú cưng nào.',
  hug: 'Giữ trên tay. Rút trúng Trứng rồng thì ôm luôn quả trứng.', superskip: 'Hết mọi lượt bạn còn phải chơi.', future5: 'Xem 5 lá trên cùng.',
  alter5: 'Xem và xếp lại 5 lá trên cùng.', swaptb: 'Đổi chỗ lá trên cùng và lá dưới cùng.', garbage: 'Mỗi người nhét 1 lá vào chồng rút, rồi xào.',
  catomic: 'Đưa mọi quả trứng lên trên cùng. Hết lượt không rút.', mark: 'Lật 1 lá của một người cho cả bàn thấy.', curse: 'Một người không thấy bài mình đến khi rút an toàn.',
  bell: 'Ai giữ chuông còn lại phải bỏ 1 Hát ru, không có thì bị loại.', tower: '3 lá trên cùng vào rương. Ai lấy bài của bạn phải lấy từ rương trước.',
  pattack: 'Bạn phải chơi thêm 2 lượt.', share: 'Xếp lại 3 lá trên cùng, người kế cũng được xem.', hide: 'Xem lá trên cùng rồi nhét lại chỗ bạn chọn. Hết lượt.',
  potluck: 'Mỗi người đặt 1 lá lên trên cùng chồng rút.', claim: 'Lần rút tới của một người sẽ về tay bạn.',
  zombie: 'Hết Hát ru thì cứu bạn, nhưng phải hồi sinh 1 người đã bị loại.', clone: 'Có tác dụng như lá chức năng trên cùng chồng bỏ.',
  arma: 'Một người nhận ngẫu nhiên Thần Rồng hoặc Quỷ Rồng.', god: 'Đánh như bất kỳ lá chức năng nào, trừ Không! và Sao chép.',
  devil: 'Như Trứng rồng.', timer: 'Nở sau 3 lượt nữa với người đang giữ.', shield: 'Giữ trên tay. Tự chặn 1 lá chọn đúng bạn.',
  swaphand: 'Đổi toàn bộ bài trên tay với một người.',
};
export const PETS = ['pet1', 'pet2', 'pet3', 'pet4', 'pet5'];
const BASIC = { egg: 4, lull: 6, nope: 5, attack: 4, skip: 4, favor: 4, shuffle: 4, future: 5, pet1: 4, pet2: 4, pet3: 4, pet4: 4, pet5: 4 };
const EXT1 = { gray: 1, rev: 4, bottom: 4, tattack: 3, alter: 4, wildpet: 4 };
const EXT2 = { hug: 1, egg: 1, superskip: 2, future5: 1, alter5: 1, swaptb: 2, garbage: 1, catomic: 1, mark: 3, curse: 2 };
const EXT3 = { bell: 2, tower: 1, pattack: 4, share: 4, hide: 3, potluck: 3, claim: 3 };
const ZOMBIE = { zombie: 4, clone: 3 };
const GVE = { arma: 2, god: 1, devil: 1 };
const OWN = { timer: 1, shield: 2, swaphand: 2 };

export const SETS = {
  ext1: 'Mở rộng 1: Trứng xám, Quay đầu, Rút đáy, Đẩy chỉ định, Sửa tương lai, Thú hoang',
  ext2: 'Mở rộng 2: Ôm trứng, Né sạch, Ngó 5, Sửa 5, Đổi đầu đuôi, Dọn rác, Gom trứng, Đánh dấu, Bịt mắt',
  ext3: 'Mở rộng 3: Chuông, Rương báu, Tự đẩy, Chia sẻ tương lai, Chôn bài, Góp nồi, Của tôi rồi',
  zombie: 'Hồi sinh: Rồng con, Sao chép',
  gve: 'Thiện và Ác: Tận thế, Thần Rồng, Quỷ Rồng',
  own: 'Lá tự thiết kế: Trứng hẹn giờ, Khiên, Đổi tay',
};
export const RECIPES = {
  starter: { name: 'Nhập môn', sets: {} },
  brain: { name: 'Đấu trí', sets: { ext1: true, ext3: true } },
  zombie: { name: 'Đêm rồng con', sets: { ext1: true, zombie: true } },
  gve: { name: 'Thiện và ác', sets: { ext2: true, gve: true } },
  own: { name: 'Đồ nhà làm', sets: { ext3: true, own: true } },
  chaos: { name: 'Hỗn loạn', sets: { ext1: true, ext2: true, ext3: true, zombie: true, gve: true, own: true } },
};

// E14: Tiệc doubles the basic set only.
export function buildDeck({ ext1 = false, ext2 = false, ext3 = false, zombie = false, gve = false, own = false, party = false } = {}) {
  const d = [];
  const add = (set, times) => { for (const [v, n] of Object.entries(set)) for (let k = 0; k < n * times; k++) d.push({ id: 'e' + d.length, v }); };
  add(BASIC, party ? 2 : 1);
  if (ext1) add(EXT1, 1);
  if (ext2) add(EXT2, 1);
  if (ext3) add(EXT3, 1);
  if (zombie) add(ZOMBIE, 1);
  if (gve) add(GVE, 1);
  if (own) add(OWN, 1);
  return d;
}
