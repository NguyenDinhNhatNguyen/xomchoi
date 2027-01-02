# Luật Ma sói - đợt 1 (đã chốt)

Tests in `tests/wolf.test.js` are derived from this file. Change the rule here first.

## Luật chung
1. Sói được cắn ngay đêm đầu.
2. Bầy Sói chọn khác nhau: lấy người được nhiều Sói chọn nhất. Hòa thì máy bốc ngẫu nhiên trong số đó.
3. Sói thắng khi số Sói còn sống lớn hơn hoặc bằng số người còn lại.
4. Dân thắng khi hết Sói.
5. Treo cổ hòa phiếu: Thị trưởng quyết. Chưa có Thị trưởng thì không ai chết.
6. Chủ phòng tự bấm sang bước tiếp. Có đồng hồ đếm để tham khảo.
7. Người chết không được nói, chỉ xem tiếp.
8. **Không lật vai khi chết.** Cả làng chỉ biết ai chết. Ngoại lệ: Thằng Ngốc tự lộ vai khi bị treo, Thợ Săn lộ vai khi bắn.
20. **Tự bầu mình:** Khi bỏ phiếu treo cổ, được bầu chính mình. Chỉ áp dụng cho Cổ điển và các chế độ dựa trên Cổ điển. Chế độ Một đêm không cho tự bầu.
21. **Chỉnh thời gian:** Trước ván, chủ phòng chọn thời gian cho đêm, thảo luận, bỏ phiếu và lượt giữ bom. Chế độ Một đêm chọn thời gian cho mỗi lượt đêm, thảo luận và bỏ phiếu. Trong ván không đổi được. Lá Gà gáy sớm và Xử nhanh vẫn rút ngắn như luật lá sự kiện.
22. **Xin thêm giờ:** Lúc thảo luận, mỗi người còn sống bấm được nút "Xin thêm giờ". Quá nửa số người còn sống bấm thì cộng thêm 1 phút. Mỗi ngày tối đa một lần. Áp dụng cho mọi chế độ, kể cả Một đêm.

## Từng vai
9. **Tiên Tri:** Mỗi đêm soi một người, chỉ biết người đó là Sói hay không phải Sói.
10. **Bảo Vệ:** Mỗi đêm che một người, che được cả mình. Không che một người hai đêm liền.
11. **Phù Thủy:** Một bình cứu, một bình độc cho cả ván. Biết ai vừa bị cắn. Một đêm dùng được cả hai bình. Cứu được chính mình.
12. Bảo Vệ và Phù Thủy cùng cứu một người: người đó sống.
13. **Thợ Săn:** Chết vì bất cứ lý do gì cũng được bắn một người.
14. **Cupid:** Đêm đầu ghép hai người, được ghép cả mình. Một người chết thì người kia chết theo.
15. Cặp đôi gồm một Sói và một người không phải Sói thành **phe thứ ba**. Họ thắng khi chỉ còn lại hai người họ.
16. **Già Làng:** Chịu được lần Sói cắn đầu tiên. Bị che hoặc được cứu thì không mất mạng dự phòng.
17. **Phạt Già Làng:** Già Làng chết do bị treo cổ thì mọi vai Dân còn sống mất năng lực đến hết ván. Chết vì lý do khác thì không phạt. Gồm Tiên Tri, Bảo Vệ, Phù Thủy, Thợ Săn và Thằng Ngốc.
18. **Thằng Ngốc:** Lần đầu bị treo thì lộ vai và sống, nhưng mất quyền bỏ phiếu.
19. **Thị trưởng:** Bầu vào sáng ngày đầu. Phiếu tính gấp đôi. Khi chết thì chọn người nhận chức.

## Hệ quả cần biết
- Vì không lật vai, cả làng không biết vừa giết nhầm Già Làng. Các vai Dân chỉ nhận ra khi máy báo riêng cho họ là đã mất năng lực.

## Chế độ chơi
- **Làm ngay:** Cổ điển, Một đêm, Hỗn loạn (vai ngẫu nhiên, không công bố bộ vai), Chớp nhoáng (Cổ điển rút gọn), Mafia (bộ vai riêng).
- **Đợt 2:** Thị trấn bí ẩn (di chúc), Ngôi làng (nhà cửa).
- **Game riêng:** Đoán từ.
- **Công tắc khi tạo phòng:** Sự kiện (tick chọn từng lá). Luật nhà: Tiên Tri soi phe hay vai, lật vai khi chết, phạt Già Làng.

## Vai chế độ Cổ điển - các nhóm cần chốt
1. **Sát thương:** Thích khách, Kẻ đốt người, Cai ngục, Kẻ báo thù, Kẻ hạ độc, Kẻ trừ tà, Cựu binh, Thợ rèn.
2. **Thông tin:** Tiên Tri tập sự, Thầy bói hào quang, Thám tử, Người quan sát, Lính canh, Kẻ theo dõi, Con cáo, Người mất ngủ, Ti Hí, Con Ma, Thầy đồng.
3. **Sói:** Sói con, Sói Cha Nguyền, Sói Trùm, Sói đầu đàn, Sói gây mê, Tay sai, Phù thủy Sói, Sói cô độc, Sói mơ, Sói thần bí, Sói khôn, Sói câm, Sói tiên tri, Sói thiên thạch.
4. **Phe riêng:** Sói Trắng, Người Thổi Sáo, Chán đời, Sát nhân, Ma cà rồng, Côn đồ, Chupacabra, Yêu tinh, Thiên thần, Kẻ nhận hợp đồng.
5. **Đổi phe:** Người lai, Người bị nguyền, Chó Sói, Đứa Trẻ Hoang Dã, Kẻ trộm, Người hầu trung thành, Diễn Viên, Kẻ trộm xác, Kẻ song trùng.
6. **Ban ngày và phiếu:** Vật Tế Thần, Thẩm phán, Hoàng tử, Người hòa bình, Người gác cổng, Con quạ, Kẻ gây rối, Xạ thủ, Người tử đạo, Pháp sư câm, Kẻ ôm bom.
7. **Bảo vệ và sinh tồn:** Mục sư, Người cứng cỏi, Người bệnh, Kẻ ngủ nhờ, Người hồi sinh, Kỵ sĩ kiếm rỉ, Thần Gấu, Thợ săn nữ, Người say, Anh em kết nghĩa.

## Nhóm 1 - Sát thương (đã chốt)

### Vai
- **Thích khách** (Sói): Thức cùng bầy nhưng không cắn. Mỗi đêm đoán vai của một người, trúng thì người đó chết.
- **Kẻ đốt người** (riêng): Mỗi đêm tẩm xăng một người hoặc châm lửa. Châm lửa thì mọi người đã bị tẩm chết. Thắng khi chỉ còn mình.
- **Cai ngục** (Dân): Ban ngày chọn người để giam đêm đó. Một lần trong ván được xử tử người đang giam.
- **Kẻ báo thù** (Dân): Đêm đầu chọn một người. Kẻ báo thù chết thì người đó chết theo.
- **Kẻ hạ độc** (Sói): Mỗi đêm hạ độc một người. Người đó chết cuối ngày hôm sau, sau bỏ phiếu.
- **Kẻ trừ tà** (Dân): Một lần trong ván chọn một người. Là vai phe riêng thì người đó chết.
- **Cựu binh** (Dân): Ba đêm trong ván được thức canh. Ai ghé nhà đêm đó đều chết.
- **Thợ rèn** (Dân): Hai lần trong ván tặng một người áo giáp.

### Tình huống cần chốt
- **N1 Thứ tự tính đêm:** Mọi người chọn cùng lúc, máy tính theo thứ tự: giam và khóa, rồi che và giáp, rồi tấn công, rồi cứu, cuối cùng là thông tin.
- **N2 Ghé nhà:** Mọi năng lực đêm nhắm vào một người đều tính là ghé nhà, trừ châm lửa và bình cứu của Phù Thủy. Sói cắn thì máy chọn ngẫu nhiên một Sói đi cắn.
- **N3 Che chắn:** Bảo Vệ và áo giáp chặn mọi đòn đêm vào người đó, trừ lửa và xử tử. Áo giáp hết sau một lần chặn.
- **N4 Lửa:** Không ai che hay cứu được. Chỉ người đang bị giam thoát.
- **N5 Người bị giam:** Không bị giết, trừ khi bị xử tử. Không dùng năng lực. Sói bị giam thì bầy vẫn cắn.
- **N6 Cựu binh canh:** Người ghé nhà chết, trừ Bảo Vệ. Bị Sói cắn thì Sói đi cắn chết, Cựu binh sống.
- **N7 Hạ độc:** Phù Thủy thấy cả người bị cắn và người bị hạ độc, bình cứu cứu được cả hai. Bảo Vệ che đêm hạ độc thì chặn được.
- **N8 Thích khách:** Đoán sai thì không sao. Mạng dự phòng của Già Làng chỉ chặn Sói cắn, không chặn Thích khách. Tiên Tri soi Thích khách thấy là Sói. Thích khách tính vào số Sói khi xét thắng.
- **N9 Sói thắng:** Chỉ thắng khi không còn vai giết người phe riêng nào sống, ví dụ Kẻ đốt người hay Sát nhân.
- **N10 Phạt Già Làng:** Chỉ phạt khi Già Làng bị treo cổ. Đã sửa điều 17 theo.
- **N11 Kẻ báo thù:** Chết theo không ai cứu được. Được dây chuyền với Cupid.
- **N12 Tên vai:** Đổi "Gái làng chơi" thành "Kẻ ngủ nhờ" cho hợp với học sinh.

## Vai mới - Ti Hí, Con Ma, Thầy đồng (đã chốt)
- **Ti Hí** (Dân, thay cho Cô Bé): Lúc bầy Sói chọn người, giữ nút "Ti hí" để thấy Sói đang chọn ai, tên Sói bị làm mờ một phần. Giữ càng lâu càng rõ và càng dễ bị bắt. Bị bắt thì bầy Sói biết tên Ti Hí.
- **Con Ma** (Dân): Tự chết vào đầu đêm đầu tiên. Không tính là bị tấn công, nên không ai che hay cứu được. Sói vẫn cắn người khác đêm đó.
- **Thầy đồng** (Dân): Cả ván hỏi Con Ma tối đa 3 câu, mỗi đêm một câu. Con Ma chỉ trả lời Có hoặc Không.
- Hai vai Con Ma và Thầy đồng luôn đi cặp. Thay cho Nhà ngoại cảm và Bóng ma.
- Thầy đồng chết thì không hỏi được nữa.
- **Con Ma thấy gì:** Mỗi đêm thấy ai ghé nhà ai, không thấy tên vai.
## Nhóm 2 - Thông tin (đã chốt)

### Vai
- **Tiên Tri tập sự** (Dân): Thành Tiên Tri khi Tiên Tri chết.
- **Thầy bói hào quang** (Dân): Mỗi đêm soi một người, biết người đó có vai đặc biệt hay không.
- **Thám tử** (Dân): Mỗi đêm chọn hai người, biết họ có cùng phe không.
- **Người quan sát** (Dân): Đêm đầu biết ai là Tiên Tri.
- **Lính canh** (Dân): Mỗi đêm canh một người, sáng ra biết những ai đã ghé nhà người đó.
- **Kẻ theo dõi** (Dân): Mỗi đêm bám một người, sáng ra biết người đó đã ghé nhà ai.
- **Con cáo** (Dân): Mỗi đêm chọn một người, biết trong người đó và hai người ngồi cạnh có Sói không. Không có Sói thì Con cáo mất năng lực.
- **Người mất ngủ** (Dân): Sáng ra biết đêm qua có ai ghé nhà mình không, không biết là ai.

### Tình huống cần chốt
- **T1 Bị chặn:** Bị giam hoặc bị gây mê thì sáng ra nhận báo "Đêm qua bạn bị chặn", không có kết quả.
- **T2 Vai đặc biệt:** Là mọi vai trừ Dân thường và Ma Sói thường.
- **T3 Cùng phe:** Thám tử so phe hiện tại, tính cả đổi phe và cặp đôi phe thứ ba.
- **T4 Không có Tiên Tri:** Người quan sát được báo "Ván này không có Tiên Tri". Máy không cho bật Tiên Tri tập sự nếu không có Tiên Tri.
- **T5 Lính canh:** Thấy người dùng năng lực ghé nhà, kể cả Bảo Vệ và con Sói đi cắn. Không thấy bình cứu của Phù Thủy, đúng theo N2.
- **T6 Vòng ngồi:** Máy xếp vòng theo thứ tự vào phòng, ai cũng xem được. Dùng cho Con cáo và các vai cần "ngồi cạnh". Người chết vẫn giữ chỗ, Con cáo bỏ qua họ để tìm người sống gần nhất.
- **T7 Phạt Già Làng:** Áp dụng cho cả 8 vai trong nhóm này.
## Chốt thêm khi làm mốc 2
- **M2-1 Bình cứu:** Đêm có cả người bị cắn và người bị hạ độc, Phù Thủy chọn cứu một trong hai.
- **M2-2 Kẻ hạ độc:** Thức cùng bầy, biết mặt bầy, không bầu chọn người cắn. Tính là Sói khi xét thắng.
- **M2-3 Thợ rèn:** Không tự tặng áo giáp cho mình.
- **M2-4 Cai ngục:** Chọn người giam trong lúc thảo luận. Không giam một người hai ngày liền. Không giam chính mình.
- **M2-5 Ti Hí:** Luôn thấy Sói đang chọn ai. Tên Sói lộ thêm một chữ mỗi giây giữ nút. Mỗi giây giữ nút thêm 8% bị bắt, tối đa 80%. Nhìn trộm không tính là ghé nhà.
- **M2-6 Cách hiểu suy ra từ luật đã chốt:**
  - Theo N2 và N6, mọi vai ghé nhà Cựu binh đang canh đều chết, kể cả vai thông tin. Chỉ Bảo Vệ được tha.
  - Người bị hạ độc chết sau phần bỏ phiếu của ngày ngay sau đêm bị hạ độc. Cả làng thấy dòng "chết vì trúng độc".
  - Sói bị giam không được bầu chọn người cắn.
  - Đòn của Kẻ trừ tà là một đòn tấn công, Bảo Vệ và áo giáp chặn được.
  - Thầy đồng hỏi trong đêm. Con Ma trả lời ngay sau khi đêm kết thúc.
  - Vai thông tin chết trong đêm vẫn nhận kết quả của đêm đó.
  - Cặp đôi Sói và Dân còn sống cả hai thì phe Dân và phe Sói đều chưa thắng.
## Nhóm 3 - Sói (đã chốt)

### Vai
- **Sói con:** Sói con chết thì đêm sau bầy cắn hai người khác nhau.
- **Sói Cha Nguyền:** Một lần trong ván, biến người bị cắn thành Sói thay vì giết. Người đó thức cùng bầy từ đêm sau.
- **Sói Trùm:** Mỗi đêm tự cắn thêm một người, cho đến khi có một con Sói chết.
- **Sói đầu đàn:** Bầy chọn hòa thì Sói đầu đàn quyết, thay cho bốc ngẫu nhiên ở điều 2.
- **Sói gây mê:** Mỗi đêm khóa năng lực của một người.
- **Tay sai:** Biết bầy Sói, bầy không biết Tay sai. Không cắn. Thắng cùng Sói.
- **Phù thủy Sói:** Không thức cùng bầy. Mỗi đêm soi xem một người có phải Tiên Tri không. Thắng cùng Sói.
- **Sói cô độc:** Chỉ thắng khi phe Sói thắng và mình là Sói duy nhất còn sống.
- **Sói mơ:** Ngủ đêm đầu, không biết bầy. Từ đêm thứ hai thức cùng bầy.
- **Sói thần bí:** Mỗi đêm được soi đúng tên vai của một người. Đêm nào soi thì đêm đó không được bầu chọn người cắn.
- **Sói khôn:** Tiên Tri soi thấy không phải Sói.
- **Sói câm:** Mỗi đêm chọn một người phải im lặng suốt ngày hôm sau. Người đó vẫn bỏ phiếu được.
- **Sói thiên thạch:** Một lần trong ván, đêm đó bầy cắn thêm một người. Sáng ra cả làng biết Sói thiên thạch là ai.

### Tình huống cần chốt
- **S1 Đếm Sói khi xét thắng:** Tính mọi Sói thức cùng bầy và Thích khách. Tay sai và Phù thủy Sói không tính.
- **S2 Tiên Tri soi:** Sói khôn, Tay sai, Phù thủy Sói hiện là không phải Sói. Các vai Sói còn lại hiện là Sói.
- **S3 Nguyền:** Nguyền thay cho giết, nên Bảo Vệ che hoặc Phù Thủy cứu thì chặn được, lượt nguyền vẫn còn. Già Làng bị nguyền thì thành Sói luôn. Cặp đôi của Cupid vẫn giữ nguyên.
- **S4 Sói gây mê:** Chỉ khóa năng lực dùng chủ động trong đêm đó. Không khóa năng lực bị động như mạng dự phòng của Già Làng.
- **S5 Sói câm:** Cả làng thấy dòng "X bị câm hôm nay". Máy không chặn được tiếng nói qua Discord, nên dựa vào tự giác.
- **S6 Bỏ Sói tiên tri:** Trùng gần hết với Phù thủy Sói.
## Cân bằng 3 phe (đã chốt)

Điểm dưới đây là ước lượng ban đầu, chưa qua chơi thử [Guess]. Sẽ chỉnh sau khi có kết quả các ván thật.

### Nguyên tắc gợi ý bộ vai
- **C1 Điểm vai:** Vai giúp phe Dân là số dương, vai giúp Sói hoặc phe riêng là số âm. Bộ vai gợi ý có tổng điểm trong khoảng -2 đến +2.
- **C2 Số Sói:** Khoảng 1/4 số người, làm tròn xuống, ít nhất 1. Ví dụ 8 người có 2 Sói, 12 người có 3 Sói.
- **C3 Phe riêng:** Dưới 10 người tối đa 1 vai phe riêng. Từ 10 người trở lên tối đa 2. Không bao giờ có 2 vai phe riêng biết giết người cùng lúc.
- **C4 Vai thông tin:** Không quá 3 vai thông tin mạnh trong một ván. Lính canh, Kẻ theo dõi và Thầy đồng không bật chung cả ba.
- **C5 Cupid:** Tính là vai nghiêng về phe riêng, vì có thể tạo ra phe thứ ba.
- **C6 Ai cũng có chức năng (ô tick, chốt 2026-12-24):** Gợi ý bộ vai không có Dân thường. Số người phe Sói vẫn theo C2. Chỗ còn lại là vai Dân có năng lực, mỗi vai một lá, không lấy Cupid, Con Ma, Thầy đồng, Học trò, Anh em kết nghĩa. Vẫn giữ C4. Tổng điểm trong khoảng -4 đến +4. Phe Dân mạnh quá thì đổi Ma Sói thường sang vai Sói có năng lực. Chủ phòng vẫn tự chọn vai được.
- **C6 Chủ phòng sửa tay:** Máy hiện tổng điểm và báo khi lệch quá xa, nhưng không cấm.
- **C7 Thống kê ẩn danh:** Mỗi ván lưu chế độ, bộ vai và phe thắng, không lưu tên hay mã người chơi. Dùng để chỉnh điểm sau vài chục ván.

### Điểm từng vai
| Vai | Điểm | Vai | Điểm |
|---|---|---|---|
| Dân thường | +1 | Ma Sói | -6 |
| Tiên Tri | +7 | Thích khách | -7 |
| Phù Thủy | +4 | Kẻ hạ độc | -6 |
| Bảo Vệ | +3 | Sói con | -8 |
| Thợ Săn | +3 | Sói Cha Nguyền | -9 |
| Già Làng | +1 | Sói Trùm | -9 |
| Thằng Ngốc | +2 | Sói đầu đàn | -6 |
| Cupid | -2 | Sói gây mê | -7 |
| Cai ngục | +4 | Tay sai | -5 |
| Kẻ báo thù | +2 | Phù thủy Sói | -5 |
| Kẻ trừ tà | +2 | Sói cô độc | -5 |
| Cựu binh | +3 | Sói mơ | -5 |
| Thợ rèn | +3 | Sói thần bí | -7 |
| Tiên Tri tập sự | +4 | Sói khôn | -7 |
| Thầy bói hào quang | +3 | Sói câm | -7 |
| Thám tử | +4 | Sói thiên thạch | -7 |
| Người quan sát | +2 | Kẻ đốt người | -7 |
| Lính canh | +3 | Con Ma | 0 |
| Kẻ theo dõi | +3 | Thầy đồng | +4 |
| Con cáo | +3 | Ti Hí | +3 |
| Người mất ngủ | +2 | | |

### Ví dụ bộ vai
- **6 người:** 1 Ma Sói, Bảo Vệ, 4 Dân thường. Tổng +1. Có Tiên Tri thì tổng lên +5, phe Dân quá lợi.
- **8 người:** 2 Ma Sói, Tiên Tri, Bảo Vệ, 4 Dân thường. Tổng +2.
- **12 người:** Ma Sói, Sói con, Thích khách, Kẻ đốt người, Tiên Tri, Phù Thủy, Bảo Vệ, Thợ Săn, Cai ngục, Thám tử, 2 Dân thường. Tổng -1.
## Nhóm 4 - Phe riêng (đã chốt)

### Vai
- **Sói Trắng** (-8): Thức và cắn cùng bầy. Cứ hai đêm một lần được giết thêm một con Sói. Thắng khi chỉ còn mình.
- **Người Thổi Sáo** (-6): Mỗi đêm mê hoặc hai người. Những người bị mê biết nhau. Thắng khi mọi người còn sống đều bị mê.
- **Sát nhân** (-7): Mỗi đêm giết một người. Chịu được lần Sói cắn đầu tiên. Thắng khi chỉ còn mình.
- **Ma cà rồng** (-8): Có 1-2 con, thức cùng nhau. Mỗi đêm cắn một người để biến thành Ma cà rồng. Cắn trúng Sói thì Sói chết. Thắng khi số Ma cà rồng lớn hơn hoặc bằng số người còn lại và hết Sói.
- **Chupacabra** (-6): Mỗi đêm ăn một người. Chỉ giết được Sói. Hết Sói thì giết được bất kỳ ai. Thắng khi chỉ còn mình.
- **Chán đời** (-2): Thắng khi bị treo cổ.
- **Côn đồ** (-1): Đầu ván chọn hai người. Thắng nếu cả hai chết trước khi ván kết thúc.
- **Yêu tinh** (-4): Còn sống khi ván kết thúc thì cướp chiến thắng. Yêu tinh thắng một mình, phe vừa đạt điều kiện thắng thua. Tiên Tri soi thấy không phải Sói. Chỉ bật được khi có từ 8 người.
- **Thiên thần** (-2): Thắng nếu chết trong đêm đầu hoặc ngày đầu.
- **Kẻ nhận hợp đồng** (-2): Nhận tên một mục tiêu bí mật. Mục tiêu bị treo cổ thì thắng. Mục tiêu chết vì lý do khác thì Kẻ nhận hợp đồng thành Chán đời.

### Tình huống cần chốt
- **R1 Thắng riêng:** Chán đời, Côn đồ, Thiên thần, Kẻ nhận hợp đồng thắng thì ván vẫn tiếp tục. Cuối ván màn hình liệt kê mọi người thắng.
- **R2 Vai giết người phe riêng:** Gồm Kẻ đốt người, Sát nhân, Sói Trắng, Ma cà rồng, Chupacabra. Theo N9, Sói chỉ thắng khi không còn vai nào trong số này. Dân cũng chỉ thắng khi hết Sói và hết các vai này.
- **R3 Tiên Tri soi:** Sói Trắng hiện là Sói. Các vai phe riêng khác hiện là không phải Sói.
- **R4 Ma cà rồng:** Chỉ bật được khi từ 12 người trở lên.
- **R5 Sát nhân:** Chịu được lần Sói cắn đầu tiên, giống Già Làng. Lần cắn sau thì chết. Vẫn chết ngay vì Cựu binh, Phù Thủy, lửa và treo cổ.
- **R7 Đối đầu cuối ván:** Chỉ còn hai người là một Sói và một vai giết người phe riêng, cả hai cùng ra tay trong đêm và cùng chết thì hòa, không ai thắng.
- **R6 Gộp và bỏ vai:** Bỏ Trưởng giáo phái vì trùng Người Thổi Sáo. Bỏ Dị nhân vì trùng Người cứng cỏi. Bỏ Huyết nữ vì luật quá rối. Chuyển Kẻ trộm xác và Kẻ song trùng sang nhóm 5 đổi phe.
## Chốt thêm khi làm mốc 3 (mình tự quyết, chờ bạn xem lại)
- M3-1 Các Sói có năng lực thêm vẫn cắn cùng bầy: Sói con, Sói Cha Nguyền, Sói Trùm, Sói đầu đàn, Sói gây mê, Sói cô độc, Sói mơ, Sói thần bí, Sói khôn, Sói câm, Sói thiên thạch, Sói Trắng.
- M3-2 Sói gây mê và Sói câm chọn người khóa hoặc câm trong cùng lượt cắn. Khóa có hiệu lực trước mọi thứ khác trong đêm.
- M3-3 Sói Trắng giết thêm vào các đêm chẵn: đêm 2, 4, 6.
- M3-4 Ma cà rồng: Bảo Vệ, áo giáp, bình cứu và giam chặn được cú cắn biến người. Hai Ma cà rồng cùng bầu, chọn hòa thì bốc ngẫu nhiên.
- M3-5 Người Thổi Sáo: Chỉ còn một người chưa bị mê thì mê một người. Mê không bị chặn, trừ khi ghé nhà Cựu binh đang canh.
- M3-6 Côn đồ chọn hai người trong đêm đầu. Kẻ nhận hợp đồng được máy bốc mục tiêu ngẫu nhiên lúc chia vai.
- M3-7 Kẻ nhận hợp đồng vẫn thắng khi mục tiêu bị treo cổ, dù mình đã chết.
- M3-8 Yêu tinh không cướp được chiến thắng của cặp đôi phe thứ ba.
## Nhóm 5 - Đổi phe (đã chốt)

### Vai
- **Người lai** (-1): Phe Dân, nhưng Tiên Tri soi thấy là Sói.
- **Người bị nguyền** (-3): Phe Dân. Bị Sói cắn thì hóa Sói thay vì chết.
- **Chó Sói** (-2): Đầu ván tự chọn theo phe Dân hay phe Sói.
- **Đứa Trẻ Hoang Dã** (-1): Đêm đầu chọn một thần tượng. Thần tượng chết thì hóa Sói.
- **Kẻ trộm** (0): Máy thêm 2 lá dư vào bộ bài. Đêm đầu Kẻ trộm xem hai lá và được đổi vai mình lấy một lá.
- **Người hầu trung thành** (+2): Khi có người bị treo cổ, Người hầu được lộ mặt để nhận vai của người đó. Người bị treo vẫn chết.
- **Diễn Viên** (+3): Đầu ván máy rút 3 vai Dân dự phòng. Mỗi đêm Diễn Viên chọn dùng một vai trong số đó, mỗi vai chỉ dùng một lần.
- **Kẻ trộm xác** (0): Một lần trong ván nhận vai và phe của một người đã chết.
- **Kẻ song trùng** (-1): Đêm đầu chọn một người, sao chép vai và phe của người đó.

### Tình huống cần chốt
- **P1 Đổi phe có hiệu lực:** Từ đêm tiếp theo. Người đổi phe được báo riêng. Sói mới thức cùng bầy từ đêm sau, bầy được báo có thành viên mới.
- **P2 Tiên Tri soi:** Theo phe hiện tại. Người lai luôn hiện là Sói. Người bị nguyền hiện là không phải Sói cho đến khi hóa Sói.
- **P3 Người bị nguyền bị cắn:** Hóa Sói luôn, Sói Cha Nguyền không mất lượt nguyền. Được Bảo Vệ che hoặc Phù Thủy cứu thì không hóa.
- **P4 Lá dư của Kẻ trộm:** Chỉ là Dân thường hoặc Ma Sói. Hai lá đều là Ma Sói thì bắt buộc lấy một. Lá còn lại bỏ ra ngoài.
- **P5 Người hầu:** Vì không lật vai, Người hầu nhận vai bí mật. Cả làng chỉ thấy dòng "Người hầu đã nhận vai của X". Vai nhận được giữ nguyên trạng thái, ví dụ bình của Phù Thủy đã dùng thì vẫn hết.
- **P6 Kẻ trộm xác:** Cũng nhận nguyên trạng thái của vai như P5.
- **P7 Kẻ song trùng:** Không sao chép được Cupid, Con Ma và Thầy đồng. Chọn trúng những vai này thì thành Dân thường.
- **P8 Đứa Trẻ Hoang Dã:** Thần tượng chết vì bất kỳ lý do nào thì đều hóa Sói.
- **P9 Phạt Già Làng:** Diễn Viên và vai nhận được sau khi đã bị phạt cũng mất năng lực.
## Nhóm 6 - Ban ngày và phiếu (đã chốt)

### Vai
- **Vật Tế Thần** (+1): Hòa phiếu thì Vật Tế Thần chết thay. Trước khi chết được chọn những ai được bỏ phiếu ngày hôm sau.
- **Thẩm phán** (+3): Một lần trong ván, bí mật yêu cầu bỏ phiếu thêm một lần ngay trong ngày.
- **Hoàng tử** (+3): Lần đầu bị treo thì lộ vai và không chết, vẫn giữ quyền bỏ phiếu.
- **Người hòa bình** (-1): Phiếu luôn là phiếu tha, không bầu được ai.
- **Người gác cổng** (+1): Mỗi đêm đuổi một người. Người đó không được nói và không được bỏ phiếu ngày hôm sau.
- **Con quạ** (+1): Mỗi đêm chọn một người. Người đó bị cộng thêm 2 phiếu ngày hôm sau.
- **Kẻ gây rối** (+1): Một lần trong ván, ngày đó làng treo hai người.
- **Xạ thủ** (+2): Có 2 viên đạn. Ban ngày bắn công khai một người, người đó chết ngay.
- **Người tử đạo** (+1): Một lần trong ván, chết thay cho người sắp bị treo.
- **Kẻ ôm bom** (0): Phe Dân. Chết thì hai người sống ngồi gần nhất hai bên chết theo.

### Tình huống cần chốt
- **V1 Thứ tự xử treo cổ:** Đếm phiếu, gồm phiếu đôi của Thị trưởng và 2 phiếu của Con quạ, bỏ phiếu của người bị khóa. Hòa thì Vật Tế Thần chết nếu còn sống. Không có Vật Tế Thần thì Thị trưởng quyết, không có Thị trưởng thì không ai chết. Trước khi xử, Người tử đạo được chọn chết thay. Sau đó mới xét Hoàng tử và Thằng Ngốc, rồi tới Người hầu.
- **V2 Phiếu tha:** Ai cũng được bỏ phiếu tha. Phiếu tha không tính cho ai.
- **V3 Xạ thủ:** Bắn là lộ vai Xạ thủ, đây là ngoại lệ của điều 8. Người bị bắn không bị lật vai.
- **V4 Kẻ ôm bom:** Hai người chết theo không ai cứu được. Già Làng chết theo kiểu này không bị phạt.
- **V5 Người gác cổng:** Không đuổi một người hai đêm liền.
- **V6 Thẩm phán:** Lần bỏ phiếu thứ hai diễn ra ngay sau lần đầu và có thể treo thêm một người.
- **V7 Giữ Pháp sư câm** (Dân, +1): Mỗi đêm chọn một người không được nói ngày hôm sau, người đó vẫn bỏ phiếu được. Không bật chung với Người gác cổng.

## Vai có cơ chế riêng (đã chốt)
- **Sói sương mù** (Sói, -7): Một lần trong ván phủ sương. Buổi sáng sau đêm đó bị bỏ qua: không thảo luận, không bỏ phiếu, vào thẳng đêm tiếp theo. Người chết trong đêm sương vẫn được báo.
- **Thợ pháo** (Dân, +3): Ban đêm ném bom vào nhà một người. Sáng ra cả làng biết bom đang ở nhà ai, nhưng không biết ai ném.
  - Khi ném, máy bốc ngẫu nhiên số lượt truyền từ 1 đến 13. Chỉ Thợ pháo biết con số này.
  - Ban ngày, người giữ bom bắt buộc truyền công khai cho một người còn sống trong 30 giây. Quá giờ thì bom nổ ngay trong tay người đang giữ. Không được trả lại cho người vừa đưa.
  - Đến đúng lượt truyền đã bốc thì bom nổ ngay trong tay người vừa nhận. Nổ ban ngày thì không ai che hay cứu được.
  - Bom không truyền cho người đang bị Người gác cổng đuổi. Người bị đuổi mà đang giữ bom thì máy truyền thay.
  - Nổ trúng Sói thì Thợ pháo được ném quả mới vào đêm sau. Nổ trúng người không phải Sói thì Thợ pháo mất năng lực đến hết ván.
  - Ném bom tính là ghé nhà, nên ném vào Cựu binh đang canh thì Thợ pháo chết và không có bom.
- **Đã đổi tên:** Bà phù thủy già thành Người gác cổng. Kẻ đánh bom thành Kẻ ôm bom.
## Nhóm 7 - Bảo vệ và sinh tồn (đã chốt)

### Vai
- **Mục sư** (Dân, +2): Một lần trong ván ban phước cho một người. Lời ban phước chặn một lần chết ban đêm, kể cả lửa.
- **Người cứng cỏi** (Dân, +2): Bị tấn công ban đêm thì sống thêm một ngày, chết vào cuối ngày hôm sau.
- **Người bệnh** (Dân, +2): Bị Sói cắn chết thì bầy Sói mất lượt cắn đêm sau.
- **Kẻ ngủ nhờ** (Dân, +1): Mỗi đêm ngủ nhờ nhà một người. Bị tấn công ở nhà mình thì thoát vì không có nhà. Chủ nhà bị giết thì chết theo. Ngủ nhờ nhà Sói thì chết.
- **Người hồi sinh** (Dân, +3): Một lần trong ván hồi sinh một người đã chết.
- **Kỵ sĩ kiếm rỉ** (Dân, +2): Bị Sói cắn chết thì con Sói còn sống ngồi gần nhất bên trái chết vào đêm sau.
- **Thần Gấu** (Dân, +4): Mỗi sáng, nếu một trong hai người sống ngồi gần nhất là Sói thì con gấu gầm. Cả làng thấy dòng "Gấu gầm".
- **Thợ săn nữ** (Dân, +3): Một lần trong ván giết một người vào ban đêm.
- **Người say** (Dân, +1): Máy giao một vai Dân bí mật. Đến đêm thứ ba Người say mới biết vai đó và dùng được.
- **Anh em kết nghĩa** (Dân, +1 mỗi người): Có 2 hoặc 3 người, biết mặt nhau từ đầu ván. Gộp từ Hai chị em, Ba anh em và Thợ hồ.

### Tình huống cần chốt
- **G1 Nhiều lớp bảo vệ:** Một người được nhiều thứ cùng che thì dùng theo thứ tự: Bảo Vệ trước vì không tốn lượt, rồi áo giáp, rồi lời ban phước. Chỉ tốn một lớp.
- **G2 Ban phước và giáp:** Lời ban phước chặn được lửa, áo giáp thì không.
- **G3 Người cứng cỏi:** Phù Thủy cứu ngay trong đêm bị tấn công thì không bị thương. Đã bị thương thì không ai cứu được.
- **G4 Người bệnh:** Được che hoặc được cứu thì bầy Sói không mất lượt cắn.
- **G5 Kẻ ngủ nhờ:** Ngủ nhờ tính là ghé nhà, nên ngủ nhờ nhà Cựu binh đang canh thì chết. Không ngủ nhờ một nhà hai đêm liền.
- **G6 Người hồi sinh:** Cả làng được báo "X đã sống lại". Người sống lại giữ vai và trạng thái cũ. Không hồi sinh được Con Ma.
- **G7 Kỵ sĩ:** Con Sói chết theo không ai cứu được. Không còn Sói bên trái thì vòng tiếp sang bên phải.
- **G8 Gấu gầm:** Gấu đánh hơi theo phe thật. Mọi vai đang thuộc phe Sói đều làm gấu gầm, kể cả Sói khôn, Tay sai, Phù thủy Sói, Thích khách, và người đã hóa Sói. Sói Trắng cũng làm gấu gầm. Người lai là người thật nên không làm gấu gầm.
- **G9 Phạt Già Làng:** Áp dụng cho mọi vai trong nhóm này.
---

## Chốt thêm khi làm mốc 4 (mình tự quyết, chờ bạn xem lại)
- M4-1 Chó Sói chọn phe trong đêm đầu. Chọn Sói thì thành Ma Sói, chọn Dân thì thành Dân thường. Không chọn thì theo Dân.
- M4-2 Hai lá dư của Kẻ trộm: mỗi lá có 1/4 khả năng là Ma Sói, còn lại là Dân thường.
- M4-3 Diễn Viên: 3 vai dự phòng bốc từ Tiên Tri, Thầy bói hào quang, Thám tử, Lính canh, Kẻ theo dõi, Con cáo.
- M4-4 Người say: vai bí mật bốc từ các vai Dân có năng lực chưa có trong ván.
- M4-5 Kẻ trộm xác và Người hồi sinh không chọn được Con Ma.
- M4-6 Xạ thủ, Kẻ gây rối, Cai ngục và người giữ bom hành động trong lúc thảo luận. Phát súng có hiệu lực ngay.
- M4-7 Thẩm phán bí mật bấm yêu cầu trong lúc bỏ phiếu. Kẻ gây rối bấm trong lúc thảo luận.
- M4-8 Chủ phòng mở bỏ phiếu khi bom chưa nổ thì bom nổ trong tay người đang giữ.
- M4-9 Kẻ ngủ nhờ ở nhà người khác thì mọi đòn đánh vào nhà mình đều trượt, trừ xử tử.
- M4-10 Sói sương mù chọn phủ sương trong cùng lượt cắn. Sương phủ đêm đầu thì bỏ qua cả bầu Thị trưởng.
# Chế độ Một đêm (đã chốt)

Dựa trên kiểu Ma sói chơi gọn trong một đêm, theo trí nhớ, chưa đối chiếu sách luật [Likely].

### Vai
- **Ma Sói:** Thức dậy nhìn mặt nhau. Nếu chỉ có một Sói thì được xem một lá giữa bàn.
- **Tay sai:** Biết ai là Sói, Sói không biết Tay sai.
- **Anh em kết nghĩa:** Thức dậy nhìn mặt nhau.
- **Tiên Tri:** Xem bài của một người, hoặc xem hai lá giữa bàn.
- **Kẻ cướp:** Đổi bài với một người rồi xem lá mới của mình.
- **Kẻ phá rối:** Đổi bài của hai người khác, không xem.
- **Kẻ say:** Đổi bài của mình với một lá giữa bàn, không xem.
- **Người mất ngủ:** Cuối đêm xem lại bài của mình.
- **Kẻ song trùng:** Xem bài một người và trở thành vai đó, làm luôn hành động của vai đó.
- **Kẻ tiết lộ:** Lật bài một người. Là Sói hoặc Chán đời thì úp lại, không thì để ngửa cả ngày.
- **Thợ Săn:** Chết thì người Thợ Săn bầu cũng chết.
- **Chán đời:** Thắng khi bị chết.
- **Dân thường:** Không có năng lực.

### Tình huống cần chốt
- **M1 Số người:** Từ 3 đến 10 người. Bộ bài có số lá bằng số người cộng 3. Ba lá dư úp giữa bàn.
- **M2 Thứ tự gọi:** Kẻ song trùng, Ma Sói, Tay sai, Anh em kết nghĩa, Tiên Tri, Kẻ cướp, Kẻ phá rối, Kẻ say, Người mất ngủ, Kẻ tiết lộ.
- **M3 Che giấu:** Mỗi vai có 15 giây. Ai cũng thấy màn hình đêm chạy đủ mọi lượt, kể cả lượt của vai không có trong ván, để không ai đoán được vai qua thời gian.
- **M4 Vai cuối cùng:** Phe của bạn là lá bài đang ở trước mặt bạn lúc trời sáng, không phải lá bạn nhận lúc đầu.
- **M5 Ban ngày:** Thảo luận 5 phút, chủ phòng đổi được. Sau đó mọi người bỏ phiếu cùng lúc.
- **M6 Xử:** Người nhiều phiếu nhất chết. Hòa thì tất cả người hòa đều chết. Ai cũng chỉ có một phiếu thì không ai chết.
- **M7 Thắng:**
  - Dân thắng nếu có ít nhất một Sói chết.
  - Không ai cầm bài Sói và không ai chết thì Dân thắng.
  - Sói thắng nếu không Sói nào chết và Chán đời không chết.
  - Chán đời thắng nếu chết. Khi đó Sói thua.
  - Tay sai thắng cùng Sói. Không ai cầm bài Sói thì Tay sai thắng nếu có người khác chết.
- **M8 Lật bài:** Cuối ván lật toàn bộ bài, kể cả ba lá giữa.
- **M9 Gợi ý bộ bài:** Luôn có 2 Ma Sói. Từ 6 người thêm Tay sai. Các vai còn lại chọn theo số người, có Tiên Tri, Kẻ cướp, Kẻ phá rối trước.
---

# Lá sự kiện cho chế độ Cổ điển (đã chốt)

Tự nghĩ, không chép từ bộ bài nào.

### Lá sự kiện
| Lá | Hiệu ứng | Có lợi cho |
|---|---|---|
| Trăng tròn | Đêm nay bầy Sói cắn thêm một người | Sói |
| Nhật thực | Đêm nay không ai dùng được năng lực, kể cả Sói | Không ai |
| Mưa lớn | Hôm nay không bỏ phiếu treo cổ | Sói |
| Hội làng | Hôm nay mỗi người có 2 phiếu | Không ai |
| Bầu lại | Hôm nay làng bầu lại Thị trưởng | Không ai |
| Cúm mùa | Hai người ngẫu nhiên bị câm hôm nay | Không ai |
| Thư nặc danh | Máy nêu tên 3 người, trong đó có ít nhất một Sói | Dân |
| Đổi chỗ | Xáo lại vòng ngồi | Không ai |
| Xử nhanh | Hôm nay chỉ có 1 phút thảo luận | Sói |
| Đêm trắng | Đêm nay Tiên Tri soi được hai người | Dân |
| Lời trăng trối | Người chết đêm nay được để lại một câu cho cả làng | Dân |
| Phiếu kín | Hôm nay không ai thấy ai bầu ai, chỉ thấy kết quả | Sói |
| Sương dày | Người chết đêm nay chỉ được công bố vào sáng ngày kia | Sói |
| Chợ phiên | Một người ngẫu nhiên nhận áo giáp | Dân |
| Kiểm kê | Máy công bố số Sói còn sống | Dân |
| Tráo vai | Hai người ngẫu nhiên đổi vai cho nhau, chỉ hai người đó biết | Không ai |
| Ma trơi | Đêm nay mỗi Sói tự chọn mục tiêu, không thấy đồng đội chọn ai. Nhiều mục tiêu thì máy bốc một | Dân |
| Gà gáy sớm | Đêm nay mỗi vai chỉ có 10 giây | Sói |
| Giếng ước | Người bị treo hôm nay được đoán vai của một người. Trúng thì người đó chết theo | Không ai |
| Tin đồn | Máy nhắn riêng cho một người ngẫu nhiên một tin có thể sai về người khác | Sói |
| Lễ cầu an | Đêm nay ai bị tấn công lần đầu cũng sống | Dân |
| Trộm đêm | Một người ngẫu nhiên mất một lượt năng lực | Sói |
| Đuốc sáng | Sáng ra máy báo đêm qua có bao nhiêu lượt ghé nhà | Dân |
| Kẻ lạ mặt | Thêm một phiếu vào người đang được nhiều phiếu nhất | Không ai |

### Tình huống cần chốt
- **E1 Khi nào rút:** Mỗi sáng từ ngày thứ hai, máy có 50% khả năng rút một lá trong các lá chủ phòng đã tick. Chủ phòng chọn được 25%, 50% hoặc 100%.
- **E2 Giới hạn:** Mỗi lá chỉ ra một lần trong ván.
- **E3 Lá vô dụng:** Lá không có tác dụng trong ván thì máy không rút. Ví dụ không có Tiên Tri thì không rút Đêm trắng, không có Thị trưởng thì không rút Bầu lại.
- **E4 Công bố:** Lá rút được hiện cho cả làng ngay sau phần báo người chết.
- **E5 Hiệu lực:** Lá ban ngày có hiệu lực ngay hôm đó. Lá ban đêm có hiệu lực vào đêm kế tiếp.
- **E6 Thư nặc danh:** Luôn nói thật. Còn ít hơn 3 người sống ngoài Sói thì máy không rút lá này.
- **E7 Tráo vai:** Không tráo Con Ma, Thầy đồng và cặp đôi của Cupid. Người đã hóa Sói thì tráo theo phe hiện tại.
- **E8 Cân bằng:** Khi tick mặc định, máy giữ số lá có lợi cho Sói và có lợi cho Dân bằng nhau.
- **E9 Tin đồn:** Tin nhắn luôn ghi rõ là tin đồn, có thể sai, để mọi thông báo khác của máy vẫn đáng tin.
- **E10 Giếng ước:** Người chết theo không ai cứu được. Già Làng chết kiểu này không bị phạt.
---

# Ba chế độ dựa trên Cổ điển (đã chốt)

Dùng toàn bộ luật Cổ điển, chỉ khác những điểm dưới đây.

### Hỗn loạn
- **H1:** Máy chia vai ngẫu nhiên từ mọi vai Cổ điển. Không ai biết ván có những vai nào.
- **H2:** Vẫn giữ C2, C3, C4 về số Sói, phe riêng và vai thông tin. Tổng điểm nới ra từ -4 đến +4 cho bất ngờ hơn.
- **H3:** Lá sự kiện bật hay tắt tùy chủ phòng như Cổ điển.

### Chớp nhoáng
- **K1:** Từ 5 đến 8 người. Bộ vai gồm Ma Sói theo C2, Tiên Tri, Bảo Vệ, một vai Dân ngẫu nhiên, còn lại là Dân thường.
- **K2:** Mỗi lượt đêm 10 giây. Thảo luận 2 phút. Không bầu Thị trưởng.
- **K3:** Tắt lá sự kiện. Mục tiêu mỗi ván 10-15 phút.

### Mafia
- **F1:** Từ 6 đến 15 người. Số Mafia theo C2.
- **F2 Vai:** Mafia (như Ma Sói), Trùm Mafia (Thám tử soi thấy là dân), Bác sĩ (mỗi đêm cứu một người, được cứu một người nhiều đêm liền, tự cứu mình một lần), Thám tử (soi phe như Tiên Tri), Thị dân.
- **F3:** Khác Cổ điển, người chết được lật vai.
- **F4:** Tắt lá sự kiện và luật nhà phạt Già Làng.
# Chat trong phòng (đã chốt 2026-12-24)
- **CH1:** Ba kênh: Cả làng, Bầy Sói, Người đã chết. Mỗi người chỉ thấy và gửi được vào kênh mình đang được vào.
- **CH2 Ban đêm** (đêm, lượt Phù Thủy): kênh Cả làng đóng. Kênh Bầy Sói mở cho những người còn sống đang thức dậy cùng bầy Sói.
- **CH3 Ban ngày** (bầu thị trưởng, thảo luận, bỏ phiếu, lúc chờ trả lời câu hỏi): kênh Cả làng mở cho người còn sống. Kênh Bầy Sói đóng.
- **CH4:** Kênh Người đã chết luôn mở cho người đã chết, kể cả Con Ma. Người sống không đọc được.
- **CH5 Một đêm:** ban đêm đóng hết. Ban ngày và lúc bỏ phiếu, kênh Cả làng mở cho mọi người. Không có kênh Bầy Sói.
- **CH6 Hết ván:** kênh Cả làng mở cho mọi người.
- **CH7:** Các trò khác chỉ có kênh Cả làng, mở cho mọi người trong phòng. Chủ phòng tắt được chat ở sảnh.
- **CH8 Discord:** Chủ phòng dán link mời Discord. Chỉ nhận link bắt đầu bằng https://discord.gg/ hoặc https://discord.com/invite/, dài tối đa 100 ký tự.
- **CH9 Tình nhân:** Hai người được Cupid ghép có kênh riêng khi cả hai còn sống. Mở cả ngày lẫn đêm.
- **CH10 Anh em kết nghĩa:** Có kênh riêng cho các Anh em còn sống khi còn từ 2 người. Mở cả ngày lẫn đêm.
- **CH11 Ma cà rồng:** Ma cà rồng còn sống có kênh riêng, chỉ mở ban đêm. Người hóa Ma cà rồng được vào luôn.
- **CH12 Gọi hồn:** Thầy đồng còn sống và Con Ma có kênh riêng, chỉ mở ban đêm. Thầy đồng gõ tự do, không giới hạn số câu. Con Ma chỉ được gửi "Có" hoặc "Không". Lượt hỏi 3 câu trong luật cũ vẫn giữ nguyên.
- **CH13 Danh sách kênh:** Mỗi người chỉ đọc được đúng dòng tên mình trong danh sách kênh và vai trong kênh. Không ai đọc được ai khác đang ở kênh nào.
- **CH14 Chủ phòng:** Chủ phòng chỉ đọc được những kênh mình đang được vào, như mọi người. Chủ phòng không đọc được tin, chỉ xóa được.
- **CH15 Xóa chat:** Ma sói xóa sạch mọi kênh mỗi lần đổi từ đêm sang ngày hoặc từ ngày sang đêm. Lúc hết ván thì giữ lại tin của ngày cuối. Mọi trò xóa sạch chat khi bắt đầu ván mới. Không còn giới hạn 100 tin.
# Chủ phòng làm quản trò (đã chốt 2026-12-24)
- **QT1:** Sảnh có ô tick "Chủ phòng chỉ làm quản trò". Bật lên thì chủ phòng không có ghế và không nhận vai. Số người tính cho bộ vai không gồm chủ phòng. Áp dụng cho mọi chế độ Ma sói.
- **QT2:** Quản trò vẫn có nút sang bước tiếp, mở bỏ phiếu, ván mới, và thấy đồng hồ, danh sách người chơi, diễn biến.
- **QT3:** Quản trò xem được vai mọi người, nhưng vai bị che sẵn, phải bấm "Xem vai mọi người" mới hiện. Máy quản trò đặt giữa bàn thì người khác không nhìn trộm được.
- **QT4:** Quản trò được vào kênh chat Cả làng lúc kênh đó mở. Quản trò không vào các kênh khác.
- **QT5:** Máy chủ phòng nhớ các lựa chọn ở sảnh Ma sói: chế độ, bộ vai, luật nhà, lá sự kiện, thời gian, ô tick quản trò và Ai cũng có chức năng. Tải lại trang hay về sảnh vẫn còn. Vai hay lá đã bị bỏ khỏi game thì bị bỏ qua.

# Thị trấn bí ẩn (đã chốt ngày 25/12)
Dùng toàn bộ luật Cổ điển, thêm di chúc.
- **TT1:** Mỗi người có một tờ di chúc, sửa được lúc nào cũng được khi còn sống, tối đa 300 chữ cái. Chỉ mình thấy.
- **TT2:** Khi chết thì di chúc hiện cho cả làng. Vai vẫn giấu. Có lá Sương dày thì di chúc hiện cùng lúc với cái chết.
- **TT3:** Một lần mỗi ván, bầy Sói xé được di chúc của người bị cắn đêm đó. Người đó không chết vì bị cắn thì vẫn còn lần xé.
- **TT4:** Di chúc là một ô tick luật nhà cho Cổ điển, Hỗn loạn, Chớp nhoáng, Mafia.

# Ngôi làng (đã chốt ngày 25/12)
Bộ máy riêng trong `js/games/wolf/village.js`. 5-12 người, có bot. Chỗ ghi "tự đặt" là phần kế hoạch chưa nói rõ.
- **NL1 Nhà:** Mỗi người một căn nhà có số trên bản đồ. Ban đêm chọn một nhà của người còn sống để ghé, hoặc ở nhà. Ghé nhà là dùng năng lực lên chủ nhà.
- **NL2 Phe Dân:** Thầy thuốc cứu chủ nhà, không tự cứu. Người khóa cửa làm chủ nhà không ra ngoài được. Người canh đêm thấy ai ghé nhà đó. Người dò la nhận hai vai, một vai là thật. Người đặt bẫy làm một khách ngẫu nhiên mất năng lực đêm đó. Người xúi giục hai lần mỗi ván cho một người bắt đầu ngày với 2 phiếu. Đêm 1 chưa xúi giục được vì ngày đầu không bỏ phiếu (tự đặt).
- **NL3 Người hoang tưởng:** Phe Dân. Máy báo một vai Dân có trong ván, không bao giờ là Người xúi giục. Năng lực không tác dụng, kết quả ngẫu nhiên. Dò la hay lật vai cũng ra vai tưởng. Hết ván mới lộ.
- **NL4 Phe Sói:** Biết đồng bọn và nghề của nhau. Mỗi đêm mỗi Sói chọn cắn hoặc dùng nghề. Cả bầy cắn tối đa một người mỗi đêm, theo nhà được nhiều Sói chọn nhất, hòa thì ngẫu nhiên, một con Sói đi cắn, các con khác ở nhà (tự đặt). Nghề: khóa cửa, canh đêm, dò la, đặt bẫy, xúi giục, xóa dấu (giấu vai người chết), đổ tội (người chết hiện thành Sói). Xóa dấu và đổ tội có tác dụng tới hết ngày hôm sau, cả hai cùng lúc thì tính xóa dấu (tự đặt).
- **NL5 Phe riêng, chủ phòng tick:** Kẻ sống sót tự bảo vệ 3 đêm, còn sống tới cuối là thắng. Kẻ sát nhân mỗi đêm giết một người, khóa cửa và bẫy không cản được. Kẻ đặt pháo mỗi đêm giấu một quả hoặc ở nhà châm nổ hết. Kẻ đặt pháo chết thì pháo mất.
- **NL6 Thứ tự đêm:** Sát nhân, khóa cửa, bẫy, pháo, Sói cắn, đổ tội và xóa dấu, cứu và tự bảo vệ, xúi giục, dò la, canh đêm. Người bị giết vẫn làm xong việc đêm đó. Người khóa cửa ra ngoài trước nên không bị khóa hay dính bẫy (tự đặt).
- **NL7 Ban ngày:** Ngày đầu chỉ bàn. Từ ngày hai phải quá nửa tổng số phiếu mới treo cổ. Tổng số phiếu là số người còn sống cộng phiếu xúi giục, phiếu trắng vẫn tính. Người chết lật vai, trừ khi bị xóa dấu hoặc đổ tội. Sói chết chỉ lật là Ma Sói, không lật nghề.
- **NL8 Thắng:** Dân thắng khi hết Sói, Sát nhân và Kẻ đặt pháo. Sói thắng khi số Sói bằng hoặc hơn số người còn lại và không còn hai vai kia. Sát nhân, Kẻ đặt pháo thắng khi chỉ còn mình, hoặc còn thêm Kẻ sống sót. Không còn ai thì hòa.
- **NL9 Bộ vai:** 5-6 người 1 Sói, 7-9 người 2 Sói, 10-12 người 3 Sói. Từ 6 người có 1 Người hoang tưởng. Chủ phòng bật tắt từng vai. Phải còn ít nhất 3 người phe Dân.
- **NL10 Chat:** Ban đêm chỉ bầy Sói có kênh. Ban ngày người sống chat chung. Người chết có kênh riêng.

## Bot (tự quyết)
- **BT1:** Bot chỉ dùng điều vai của nó biết và điều đã nói ban ngày. Biết chắc ai là Sói thì bầu người đó, không bầu người đã biết là không phải Sói.
- **BT2:** Nghe người nói biết chắc thì tin nhiều, nghe lời nghi thì tin ít. Bị tố oan thì nghi ngược lại.
- **BT3:** Sói không bầu đồng bọn và hay tố lại người vạch mặt đồng bọn. Ban đêm Sói hay cắn người đã nói biết chắc, Bảo Vệ hay che người đó.
- **BT4:** Ai tố sai một người đã lật vai thì mất tin. Ban ngày bot nói từng con một.
- **BT5:** Khung Nói với cả làng: người còn sống, không bị câm, chọn một người rồi bấm Tôi nghi hoặc Tôi biết chắc. Mỗi ngày mỗi người một câu, nói lại thì thay câu cũ. Bot không đọc tin nhắn trong chat.
- Bot dễ bầu đại một nửa số lần.
