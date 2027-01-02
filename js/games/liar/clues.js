// What bots say about a word, one line per pair in words.js and in the same order:
// said of both words | only fits the first | only fits the second. Loaded with the spy game only.
const LINES = `
có nước lèo, ăn sáng|sợi bánh mềm, món Hà Nội|sợi dai, món miền Nam
có nước lèo, ăn sáng|cay cay, gốc Huế|có cua, có cà chua
làm từ bột mì, ăn nhanh gọn|vỏ giòn, kẹp thịt|hấp chín, màu trắng
ăn trưa, có hạt gạo|có sườn, gốc Sài Gòn|đảo trên chảo, hạt vàng
chiên trong khuôn, cuốn rau|to bằng cái chảo, gấp đôi lại|nhỏ xíu, gốc Vũng Tàu
cuốn bằng bánh tráng, chấm nước chấm|không chiên, nhìn thấy con tôm|chiên giòn, vàng ruộm
món ngày Tết, gói bằng lá|hình vuông, miền Bắc|hình trụ, miền Nam
ngọt, ăn cho mát|có đậu, ăn bằng muỗng|xay ra, uống bằng ống hút
đồ uống, có sữa|có trân châu, học sinh hay mua|uống cho tỉnh, hơi đắng
lạnh, ngọt|có ốc quế, dễ chảy|đựng trong hũ, chua chua
nấu nhanh, đổ nước sôi|sợi dài, cay cay|hạt nhuyễn, ăn khi bệnh
có bột mì, nướng lên|hình tròn, có phô mai kéo sợi|ổ dài, hơ trên than
thịt gia cầm, ăn kèm tương ớt|lớp vỏ giòn, nhiều dầu|để trên than, da vàng thơm
làm từ thịt, hình dài|tươi, ăn với tương cà|phơi khô, ngày Tết hay có
ăn vặt, mỏng mỏng|trong bịch, có xoài bào|trên bếp than, có trứng
ăn vặt, mua ở rạp phim|nổ lụp bụp, nhẹ tênh|cắt thành que, chấm tương cà
từ con gà đẻ ra, dễ nấu|cần dầu, làm trên chảo|cần nước, phải bóc vỏ
ăn đông người, ngồi lâu|có nồi nước sôi, nhúng rau|có vỉ, có khói
tráng miệng, mềm|màu vàng, có caramel|nhiều màu, trong suốt
ngọt, trẻ con thích|ngậm trong miệng, dễ sâu răng|giòn, đựng trong hộp thiếc
để chấm, mặn|làm từ cá, mùi nồng|làm từ đậu, màu đen
hạt trắng, gia vị trong bếp|mặn, lấy từ biển|ngọt, làm từ mía
ăn rằm tháng tám, hình tròn|nướng vàng, có trứng muối|màu trắng, không nướng
hạt dẻo, no lâu|ăn sáng, nhiều màu|để nguyên trắng, ăn với gà luộc
làm từ bột gạo, ăn với chả|có nhân thịt, có mộc nhĩ|không nhân, chỉ rắc hành
có thịt thơm, rau sống|ngâm trong nước chấm, món Hà Nội|trộn trong tô, rắc đậu phộng
xiên que, bán vỉa hè|làm từ hải sản, chiên vàng|làm từ thịt đỏ, bỏ vào phở
bánh kẹp, đồ ăn phương Tây|hình tròn, có miếng thịt dày|hình tam giác, bánh lát
có rong biển, có hạt gạo|của Nhật, có cá sống|của Hàn, cắt khoanh
ngày Tết, mời khách|ngọt, làm từ trái cây|cắn tách vỏ, màu đỏ
trái to, múi vàng|có gai nhọn, mùi rất nặng|có nhựa dính, mùi nhẹ hơn
trái cây, thịt màu vàng cam|có một hột lớn, xanh thì chua|hột đen nhỏ, tốt cho bụng
trái tròn, nhiều nước|ruột đỏ, hạt đen|vỏ có vân lưới, thơm
trái tròn, nhiều vitamin|vắt lấy nước, vỏ dày|dễ bóc, nhỏ hơn
trái cây dễ ăn, mềm|màu vàng, khỉ thích|vỏ đỏ có vảy, hạt đen li ti
trái tròn nhỏ, mọc từng chùm|làm rượu vang, xanh hoặc tím|màu xanh đậm, làm bánh
trái tròn, ruột trắng trong|có lông, vỏ đỏ|vỏ nâu, nhỏ xíu
đỏ, nhỏ|trồng Đà Lạt, hạt nằm bên ngoài|bỏ vào salad, mọng nước
trái có múi, vỏ xanh|to, để cúng|nhỏ, rất chua
trái tròn, miền Nam|vỏ tím, ruột trắng|có mủ trắng, vắt ra như sữa
đựng trong chai, giải khát|có ga, ngọt|không màu, không vị
màu trắng, uống buổi sáng|từ con bò, đựng hộp giấy|từ hạt, người ăn chay uống
củ, có tinh bột|ruột vàng, nướng ăn mùa lạnh|ruột tím, nấu canh
bánh đặc sản, hình tròn|Sóc Trăng, có sầu riêng|màu trắng, in chữ nổi
sợi, món Tây|dài, quấn bằng nĩa|ngắn, hình ống
có nước lèo, sợi trắng|sợi to, sệt sệt|mùi mắm, miền Tây
nấu loãng từ gạo, ăn nóng|có nội tạng, có dồi|thịt xé, có da vàng
có vỏ cứng, hấp sả|xoắn, phải lể bằng kim|hai mảnh, tự mở miệng
để viết, học sinh nào cũng có|có mực, không xóa được|phải gọt, tẩy được
dùng trong giờ toán, có số đo|thẳng, kẻ đường|có đầu nhọn, vẽ hình tròn
sửa chỗ viết sai, nhỏ|cao su, ra vụn|màu trắng, phải chờ khô
đi học mang theo, đựng tập|xách tay, có khóa bấm|đeo hai vai, đi du lịch cũng mang
màn hình cảm ứng, có pin|bỏ túi, gọi được|to hơn, hay xem phim vẽ hình
có bàn phím, để làm việc|gập lại, mang đi được|có thùng máy, để một chỗ
nghe nhạc, phát ra tiếng|đeo vào đầu, chỉ mình nghe|cả nhà nghe, rung bàn
cắm vào máy tính, dùng tay|có con lăn, bấm trái phải|nhiều nút, gõ chữ
xem phim, hình lớn|treo tường, có remote|chiếu lên tường, cần phòng tối
làm mát, chạy điện|có cánh, quay quay|phải đóng cửa, tốn điện
lạnh, để trong bếp|hai cửa, đựng rau|chỉ để cấp đông, đựng kem
dùng trong bếp, cắm điện|ngày nào cũng dùng, có nút giữ ấm|ít béo, có khay kéo
có cán, dùng buổi sáng|bỏ vào miệng, có kem|cho tóc, có răng
trên giường, mềm|kê đầu, ôm cũng được|đắp lên, mùa lạnh
để ngồi, trong nhà|dài, nằm được|nhỏ, không có lưng dựa
phát sáng, dùng khi cúp điện|có pin, rọi xa|có lửa, chảy sáp
dùng khi trời mưa, che nước|cầm tay, bung ra|mặc vào, đi xe máy
đeo lên mắt, có hai tròng|đi nắng, màu đen|có độ, nhìn xa không rõ
đeo tay, trang sức|xem giờ, có kim|bằng bạc, chỉ để đẹp
đựng đồ, hay đem theo|nhỏ, đựng tiền|có quai, của phụ nữ
mang ở chân, có một đôi|hở ngón, đi trong nhà|có dây, đi học
đội đầu, ra đường|cứng, luật bắt buộc|hình chóp, đi với áo dài
mặc mùa lạnh, tay dài|có khóa kéo, chống nắng|đan sợi, chui đầu
vải bò, màu xanh|dài tới mắt cá, đi chơi|trên gối, mùa hè
quấn quanh mặt, giữ ấm|che mũi miệng, bác sĩ đeo|dài, choàng cổ
bằng kim loại, ở cửa|bỏ túi, hay quên|gắn một chỗ, giữ nhà
có lưỡi bén, cẩn thận đứt tay|hai lưỡi, cắt giấy|một lưỡi, thái thịt
để dán, thủ công|cuộn tròn, trong suốt|chất lỏng, phải chờ khô
chứa điện, hết thì sạc hay thay|hình trụ, bỏ vào remote|cắm dây, cho điện thoại
bằng kính, trong nhà|soi mặt, thấy mình|mở ra, đón gió
làm sạch sàn, có cán dài|quét bụi, làm bằng cọng|cần nước, làm ướt sàn
trong nhà tắm, có bọt|cục, rửa tay|chai, cho tóc
cho răng miệng, mùi bạc hà|tuýp, bóp ra|ngậm rồi nhổ, chất lỏng
đựng nước, mang theo|nhựa, có vạch|giữ nóng, giữ đá lâu tan
dùng khi ăn, cầm tay|có hai chiếc, gắp|múc canh, hình lõm
bằng sứ, trên bàn ăn|sâu lòng, đựng cơm|cạn, đựng món xào
cầm tay, có nhiều nút|đổi kênh, chĩa vào tivi|có cần gạt, chơi game
có nhiều trang, để đọc|nhiều chữ, có ở trường|nhiều hình, có bong bóng thoại
bằng giấy, có ngày tháng|treo tường, xé mỗi ngày|để ghi chép, nhỏ gọn
phát sáng, có điện|trên trần, sáng cả phòng|ánh vàng nhẹ, cạnh giường
bốn chân, có đuôi|giữ nhà, sủa|sống hoang, tru trăng
bốn chân, có ria|kêu meo meo, bắt chuột|có vằn, rất to
có lông vũ, đẻ trứng|gáy buổi sáng, không biết bơi|bơi được, chân có màng
nuôi lấy thịt, bốn chân|mập, kêu ụt ịt|ăn cỏ, có sừng
sống ở biển, to|nhiều răng, đáng sợ|thông minh, biết diễn
chậm chạp, có vỏ|bốn chân, sống rất lâu|nhớt, có râu
nhỏ, có lông, nuôi được|tai dài, thích cà rốt|chạy vòng quay, má phồng
leo cây, giống người|có đuôi, thích chuối|không đuôi, rất khỏe
to lớn, da dày|có vòi, tai to|một sừng, hung dữ
thú ăn thịt, ở châu Phi|có bờm, chúa rừng|có đốm, chạy rất nhanh
nhỏ, ăn côn trùng|nhảy, kêu khi mưa|bò, có đuôi dài
dài, không chân|có nọc, lột da|nấu cháo, trơn tuột
bay, có cánh mỏng|nhiều màu, từ con sâu|đậu cành tre, báo mưa
bay, kêu vo ve|làm mật, chích đau|đậu đồ ăn, bẩn
côn trùng nhỏ, ở trong nhà|hút máu, ban đêm|đi thành hàng, thích đường
hải sản, có vỏ|đi ngang, có hai càng|cong lưng, nhiều râu
sống ở biển, có xúc tu|phun đen, mình dài|tám chân, đầu tròn
sống ở vùng lạnh, biết bơi|đi lạch bạch, đen trắng|nằm trên băng, có ria
to, có lông|ăn tre, đen trắng|trắng toát, sống trên băng
bốn chân, chạy|người ta cưỡi, kéo xe|có sọc đen trắng, ở châu Phi
bốn chân, cao|cổ rất dài, có đốm|có bướu, ở sa mạc
loài chim, mắt tinh|bay rất cao, móng vuốt|ban đêm, mắt tròn to
loài chim, nhỏ|nói được, nhiều màu|màu nâu, đậu mái nhà
bò sát, nhiều răng|sống dưới sông, da làm túi|tuyệt chủng rồi, có hóa thạch
ở Úc, có lông|nhảy, có túi trước bụng|ngủ suốt, ăn lá bạch đàn
nhỏ, ở rừng|có gai, cuộn tròn|đuôi xù, ăn hạt dẻ
ăn cỏ, có sừng|có râu, leo núi|lông xoăn, làm len
to, ăn cỏ|cày ruộng, màu đen|cho thứ để uống, đốm trắng đen
có nhiều sách, phải giữ trật tự|có lớp, có thầy cô|mượn đọc, rất yên lặng
liên quan tới bệnh, có thuốc|có giường, có bác sĩ|mua rồi về, có quầy
mua đồ ăn, đông người|có máy lạnh, có xe đẩy|trả giá được, họp buổi sáng
mua vé, ngồi ghế|màn hình lớn, có bắp rang|diễn thật, có sân khấu
đi chơi cuối tuần, có cây|tập thể dục, miễn phí|mua vé, có thú
bơi được, mùa hè đi|nước mặn, có cát|có mùi clo, có phao
cao, leo lên|rất cao, có mây|thấp, thoai thoải
đi xa, kéo vali|có phi công, bay|có đường ray, chờ tàu
có máy tính, chơi game|ngồi theo giờ, học sinh trốn học ra|bán đĩa, mua về
ngồi tán gẫu, có đồ uống|người lớn hay ngồi, đắng|học sinh hay ngồi, trân châu
ăn uống, có thực đơn|sang, có phục vụ|ghế nhựa, rẻ
ngủ khi đi chơi, thuê phòng|có lễ tân, nhiều tầng|giống nhà, tự nấu ăn
trong nhà, có cửa|có giường, riêng tư|có tivi, tiếp bạn bè
trong nhà, có nước|nấu ăn, có dao|có vòi sen, soi gương
trên cao, đón gió|trên cùng, phơi đồ|nhô ra, trồng hoa
lạnh, trên núi|có hoa, có dâu|có ruộng bậc thang, Fansipan
thành phố, cổ kính|thủ đô, có hồ|có sông Hương, vua chúa
có biển, du lịch|có cầu phun lửa, miền Trung|có đảo khỉ, Khánh Hòa
có biển, miền Nam|hòn đảo, phải bay|gần Sài Gòn, có tượng Chúa
xưa cũ, du khách tới|đèn lồng, màu vàng|36 phố, miền Bắc
mua vé, để tham quan|có cá, lồng kính|có đồ xưa, lịch sử
vui chơi, mua vé|có đu quay, khô ráo|ướt, có máng trượt
chơi thể thao, có lưới|rộng, 11 người|trong nhà, cầm vợt
làm đẹp, ngồi ghế|cắt gội, có kéo|móng tay, sơn màu
bán đồ học, đầu năm đông|có truyện, đọc thử|có bút, có thước
xe cộ, nhiều người ghé|đón khách, đi tỉnh|đổ đầy bình, mùi nồng
nơi tôn giáo, yên tĩnh|có sư, đốt nhang|có chuông, lễ chủ nhật
thiên nhiên, dễ lạc|cát, nóng khát|cây, nhiều thú
hai bánh, đi đường|có xăng, cần bằng lái|đạp, không tốn xăng
bốn bánh, che mưa|của gia đình, tự lái|tính tiền theo đồng hồ, gọi tới
chở nhiều người, to|trong thành phố, có trạm|đi tỉnh, giường nằm
bay, trên trời|rất xa, có tiếp viên|có cánh quạt, đứng yên được
chạy trên ray, nhiều toa|xình xịch, đi Bắc Nam|trong thành phố, không khói
đi trên nước, chở người|chèo, chậm|có máy, rất nhanh
có còi hú, chạy ưu tiên|màu trắng, chở người bệnh|màu đỏ, có vòi nước
không xăng, hai bánh|có bàn đạp, học sinh đi|đứng lên, gấp được
chở mình đi, hai bánh|đặt bằng app, màu xanh|đứng đầu hẻm, trả giá
bay lên vũ trụ, nhanh|phóng lên, có lửa phía sau|có người lái, có phòng
làm ở bệnh viện, áo trắng|khám, kê đơn|chích thuốc, chăm sóc
làm ở trường, áo dài hay sơ mi|đứng lớp, chấm bài|đứng đầu, phát biểu chào cờ
giữ trật tự, có đồng phục|bắt cướp, nhà nước|đứng cổng, trông xe
làm ở quán ăn, tất bật|nấu, đội mũ cao|bưng bê, ghi món
đứng sân khấu, cầm micro|có giọng hay, hát tình ca|đọc nhanh, có vần
nổi tiếng, đẹp|đóng phim, học thoại|đi catwalk, cao
nổi trên mạng, có kênh|đăng video, dựng trước|phát trực tiếp, chơi game
ngồi máy tính, giỏi công nghệ|viết phần mềm, sửa lỗi|phá mật khẩu, bí ẩn
làm trên trời, bay nhiều|cầm lái, ngồi buồng trước|mời nước, hướng dẫn thắt dây
làm đẹp cho người, khéo tay|có kéo, có tông đơ|có son phấn, cô dâu cần
làm ngoài trời, vất vả|ngoài ruộng, trồng lúa|ngoài biển, kéo lưới
liên quan tới nhà cửa, công trình|vẽ bản thiết kế, ngồi văn phòng|trộn hồ, đội nắng
nghệ thuật, tạo ra hình|cọ và màu, vẽ|có máy, bấm
chạy ngoài đường, đưa đón|giao hàng, gọi điện trước|ngồi vô lăng, chở khách
viết lách, nhiều chữ|tưởng tượng, ra truyện|phỏng vấn, đưa tin
giỏi, khám phá|bay ra vũ trụ, mặc đồ trắng dày|phòng thí nghiệm, nghiên cứu
môn thể thao, trái tròn|dùng chân, có khung thành|dùng tay, ném vào rổ
cầm vợt, có lưới|trái có lông vũ, nhẹ|trái màu vàng, sân to
dưới nước, cần đồ tắm|trên mặt nước, nhiều kiểu|sâu, có bình dưỡng khí
ngoài trời, tốt cho tim|chỉ cần giày, thở dốc|cần xe, đội mũ
hai người, suy nghĩ|có ngựa và hậu, 64 ô|có sông, quân tròn
trái tròn, chơi trong nhà|cầm cơ, bàn xanh|lăn, đổ ky
tập cho khỏe, cần thảm hay máy|thở, dẻo|tạ, cơ bắp
trò ở sân trường, nhảy lên|có sợi, đếm số|dùng chân, tâng
đánh nhau có luật, tập luyện|có đai, cổ truyền|mang găng, lên đài
âm nhạc, đi với bạn|tự hát, chấm điểm|đứng xem, có sân khấu
ngoài trời, mang đồ ăn|ngủ lại, dựng lều|trải khăn, về trong ngày
gần nước, thư giãn|ngồi chờ, có mồi|tắm, xây lâu đài cát
trong bếp, có công thức|mặn, mỗi ngày|ngọt, có lò nướng
có màu, làm trên giấy|tự nghĩ ra, có cọ|có hình sẵn, trẻ con
ngồi xem, có màn hình|người thật đóng, ra rạp|hoạt họa, trẻ con mê
trên giường, nghỉ ngơi|sau bữa cơm, ngắn|cuối tuần, dậy trễ
dùng điện thoại, lưu kỷ niệm|đứng yên, một khoảnh khắc|có tiếng, chuyển động
mua đồ ăn, xách về|sáng sớm, trả giá|đẩy xe, quẹt thẻ
liên quan học hành, ngồi bàn|mỗi ngày, cô giao|trước kỳ kiểm tra, căng thẳng
học thêm ngoài giờ, cha mẹ chở|toán lý hóa, buổi tối|có phao, mùa hè
game, giải trí|tự tay chơi, thắng thua|ngồi coi người khác, tặng quà
mạng xã hội, lướt hoài|video ngắn, nhảy theo|đăng trạng thái, có nút thích
liên lạc, dùng điện thoại|gõ chữ, có sticker|thấy mặt, nghe tiếng
buổi sáng, trong nhà tắm|có bàn chải, hai phút|có khăn, cho tỉnh
lễ của người Việt, có bánh|mùng một, lì xì|tháng tám, rước đèn
tiệc, có bánh kem|thổi nến, mỗi năm một lần|cô dâu chú rể, đi phong bì
cuối năm, trang trí|ông già râu trắng, cây thông|đếm ngược, pháo hoa
tiền, trẻ con được cho|bao đỏ, ngày Tết|hằng tuần, mua quà vặt
sáng rực, lễ hội|trên trời, nổ đùng|cầm tay, có nến
nước từ trời, ướt|che dù là được, lộp độp|gió giật, nghỉ học
thời tiết, khó chịu|nóng, cần nón|ẩm, sàn nhà đổ mồ hôi
trời mưa lớn, trên trời|nghe thấy, ầm ầm|nhìn thấy, lóe sáng
một mùa, nhiều nắng|nóng, nghỉ học|mát, có Tết
một phần trong ngày, có nắng|gà gáy, đánh răng|ăn cơm, nóng nhất
ngoài đường, phải dừng|giờ tan tầm, bấm còi|có đếm giây, sợ bị phạt
bực mình, chờ đợi|tối om, nóng|không lên mạng được, điện thoại vô dụng
ở trường, có điểm|cả trường, cuối kỳ|nhanh, nửa trang giấy
ở trường, nói trước đông người|ba mẹ tới, hồi hộp|sáng thứ hai, hát quốc ca
không đi học, vui|ba tháng, trời nóng|mặc đồ mới, đi chúc
ông già, tới một lần mỗi năm|tặng quà, tuần lộc|cưỡi cá chép, tháng chạp
đáng sợ, phim kinh dị|trong suốt, ban đêm|đi lảo đảo, cắn người
cứu người, có sức mạnh|biết bay, áo choàng|phun tơ, leo tường
trong cung điện, mặc váy đẹp|trẻ, chờ hoàng tử|vợ vua, có quyền
có phép thuật, trong truyện|cưỡi chổi, mũi khoằm|có đũa phép, hiền
phim viễn tưởng, không phải người|bằng kim loại, có pin|da xanh, đĩa bay
có vũ khí, che mặt|trên tàu, một mắt|áo đen, phi tiêu
đi tìm, phiêu lưu|vàng bạc, trong rương|bằng giấy, có dấu X
con vật thần thoại, biết bay|phun lửa, thân dài|lông đẹp, tái sinh từ tro
game thế giới mở, trẻ con chơi|khối vuông, đào mỏ|nhiều game nhỏ, nhân vật lắp ráp
game 5 người, có tướng|trên điện thoại, của Garena|trên máy tính, có chuột
game bắn súng, 5 đấu 5|có kỹ năng, nhiều màu|cổ điển, đặt bom
game sinh tồn, nhảy dù|đồ họa nặng, bản đồ lớn|nhẹ máy, trận ngắn
hoạt hình Nhật, có quái vật|bắt bằng quả bóng, chuột vàng|tiến hóa, thế giới số
truyện tranh Nhật, ai cũng biết|mèo máy, túi thần kỳ|thám tử, bị teo nhỏ
truyện tranh Nhật, rất dài|ninja, có cáo trong người|hải tặc, tay cao su
siêu anh hùng, che mặt|phun tơ, học sinh|áo đen, nhà giàu
phim hoạt hình, hai chị em|có băng, tóc trắng|tóc nâu đỏ, không phép
nhân vật game, chạy nhảy|thợ sửa ống nước, mũ đỏ|con nhím xanh, rất nhanh
hoạt hình, quậy phá|mèo và chuột, không nói|cậu bé, mông to
chơi đông người, có lá bài|có ban đêm, lừa nhau|nhiều màu, còn một lá thì hô
đổ xúc xắc, đi vòng quanh|có bốn màu, về chuồng|mua đất, có tiền giấy
đồ chơi, xếp bằng tay|sáu mặt màu, xoay|từng viên, đạp đau chân
đồ chơi, ôm được|có tóc, thay đồ|nhồi bông, lông mềm
bay lên trời, có dây|cần gió, chạy thả|có khí, dễ nổ
ở sân chơi, trẻ con|đung đưa, có dây|leo lên rồi tuột, nghiêng
ở khu vui chơi, mua vé|từ từ, ngắm cảnh|rất nhanh, la hét
biểu diễn, khán giả vỗ tay|biến mất, lá bài|có thú, đu dây
kể ban đêm, có từ xưa|ngày xửa ngày xưa, có tiên|rùng rợn, sợ không dám ngủ
`.trim().split('\n').map((l) => l.split('|').map((part) => part.split(',').map((x) => x.trim())));
export default LINES;
