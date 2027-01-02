# Luật các trò giấy bút

Hai người chơi, có bot. Đồng hồ, xin hòa, đầu hàng và đổi bên theo luật chung trong docs/board-rules.md.
Chỗ ghi (tự quyết) là bài gốc không nói rõ.

## Siêu caro
- **SC1:** 9 bàn caro 3x3 xếp thành bàn lớn 3x3. X đi trước, nước đầu đánh đâu cũng được.
- **SC2:** Vị trí ô vừa đánh trong bàn nhỏ chỉ định bàn nhỏ mà đối thủ phải đánh.
- **SC3:** 3 dấu thẳng hàng thì thắng bàn nhỏ đó. Bàn nhỏ có người thắng hoặc đã đầy thì đóng.
- **SC4:** Bị chỉ tới bàn đã đóng thì được đánh bàn nào còn mở cũng được.
- **SC5:** 3 bàn nhỏ thẳng hàng thì thắng. Hết chỗ thì hòa (tự quyết).

## Trật tự và hỗn loạn
- **TT1:** Bàn 6x6. Mỗi lượt viết X hoặc O, bên nào cũng dùng được cả hai. Trật tự đi trước (tự quyết).
- **TT2:** Có 5 dấu giống nhau liền nhau (ngang, dọc, chéo) thì Trật tự thắng, ai viết cũng tính. Dài hơn 5 vẫn tính (tự quyết).
- **TT3:** Đầy bàn mà chưa có thì Hỗn loạn thắng.
- **TT4 Cân bằng (tự quyết, mặc định):** bàn 6x6 có một góc ngẫu nhiên bị chặn ngay từ đầu, Hỗn loạn đi trước. Đo bot khó đấu bot khó 43 ván: Trật tự thắng 21, Hỗn loạn thắng 22. Bản TT1 thì Trật tự thắng gần hết.

## Gọi hàng
- **GH1:** Bàn 4x4. Tới lượt thì chọn một hàng ngang hoặc cột còn ô trống.
- **GH2:** Đối thủ chọn ô trống trong hàng đó để đặt dấu của người gọi.
- **GH3:** Rồi đổi vai.
- **GH4:** 3 dấu liền nhau ngang hoặc dọc thì thắng, chéo không tính.
- **GH5 (tự quyết):** Đầy bàn thì hòa.

## Bồ công anh
- **BC1:** Bàn 6x6 hoặc 5x5 (tự quyết), tối đa 7 vòng. Mỗi vòng Bồ công anh trồng một bông vào ô trống.
- **BC2:** Gió chọn một trong 8 hướng chưa dùng.
- **BC3:** Hạt bay từ mọi bông hoa theo hướng đó tới mép bàn, rơi vào từng ô trống.
- **BC4:** Phủ kín bàn thì Bồ công anh thắng ngay. Hết 7 vòng còn ô trống thì Gió thắng.
- **BC5 (tự quyết, cho ván dài hơn):** Bàn 8x8, 12 vòng, mỗi hướng thổi được hai lần. Bot mức vừa đấu 12 ván: Bồ công anh thắng 8, Gió thắng 4.

## Truy đuổi quân mã
- **QM1:** Bàn 8x8, hai mã ở hai góc đối diện (a1 và h8). Xanh đi trước.
- **QM2:** Đi như quân mã cờ vua.
- **QM3:** Ô vừa rời đi bị gạch, không ai đáp xuống nữa, vẫn nhảy qua được.
- **QM4:** Đáp trúng mã kia, hoặc bên kia tới lượt mà hết nước đi, thì thắng.

## Chuỗi số
- **CS1:** Bàn 6x6. Mỗi bên có sẵn 1, 2, 3 trên đường chéo từ góc mình vào giữa. Xanh đi trước.
- **CS2:** Chọn một số của mình, viết số lớn hơn 1 đơn vị vào ô trống kề bên, tính cả chéo.
- **CS3:** Được rẽ nhánh từ số cũ.
- **CS4:** Không ai viết thêm được thì số lớn nhất thắng, bằng nhau thì hòa (tự quyết).
- **CS5 (tự quyết):** Hết chỗ viết thì mất lượt.
- **CS6 (tick để bật):** So tổng tất cả các số của mỗi bên thay cho số lớn nhất.

## Chùm nho
- **CN1:** Chùm 21 quả, thêm chùm 15, 28 và 45 quả để chọn (tự quyết). Hai bên lần lượt chọn một quả để đứng.
- **CN2:** Người chọn sau đi trước.
- **CN3:** Mỗi lượt sang một quả trống chạm quả đang đứng. Quả rời đi bị tô, không ai vào lại.
- **CN4:** Tới lượt mà hết chỗ đi thì thua.

## Gạch que
- **GQ1:** 4 hàng 1, 3, 5, 7 que.
- **GQ2:** Mỗi lượt gạch ít nhất 1 que trong đúng một hàng.
- **GQ3:** Gạch que cuối cùng thì thua.
- **GQ4 (tick để bật):** Gạch que cuối cùng thì thắng.

## Hố đen
- **HD1:** Tháp 6 tầng, 21 vòng tròn.
- **HD2:** Hai bên thay phiên viết 1 tới 10 theo thứ tự tăng dần.
- **HD3:** Vòng trống còn lại là hố đen, hút mọi số chạm vào nó.
- **HD4:** Tổng bị hút thấp hơn thì thắng, bằng nhau thì hòa (tự quyết).

## Né tam giác
- **NT1:** 6 chấm. Mỗi lượt nối hai chấm chưa nối.
- **NT2:** Đường được cắt nhau.
- **NT3:** Ai tạo tam giác 3 cạnh của mình trước thì thua. Chỉ tính tam giác có đỉnh là các chấm.

## Bắc cầu
- **BA1:** Bản đồ 45 vùng, mỗi ván máy vẽ một hình mới. Hai vùng liền nhau khi chung một đoạn ranh giới, chỉ chạm góc thì không tính (tự quyết).
- **BA2:** Mỗi cầu qua đúng 3 vùng còn trống, vùng giữa liền với cả hai vùng đầu.
- **BA3:** Cầu xong thì cả 3 vùng đóng.
- **BA4:** Ai bắc cầu cuối cùng thì thắng.

## Thòng lọng
- **TL1:** 25 chấm, 5 hàng 5 cột. Mỗi lượt kéo từ một chấm tới một chấm chưa dùng (chưa làm điểm đầu, chưa bị khoanh) rồi khoanh chấm đó.
- **TL2:** Mỗi chấm làm điểm đầu tối đa 2 lần. Chấm đã bị khoanh thì không kéo tiếp được.
- **TL3:** Nét vẽ không cắt nét cũ, không ra ngoài bàn, không qua chấm khác. Nét bút có độ dày nên phải còn khe đủ rộng mới đi qua được (tự quyết).
- **TL4:** Ai vẽ chiếc cuối cùng thì thắng.

## Bản dài (chốt ngày 26/12, người dùng thấy ván hết nhanh quá)
Bản gốc vẫn là mặc định. Số lượt là trung bình khi bot mức vừa đấu nhau, bản gốc rồi tới bản dài.
- **DD1 Trật tự và hỗn loạn:** 8x8, cần 3 hàng 5 dấu (17 lên 37 lượt, nghiêng về Trật tự) hoặc 4 hàng (63 lượt, nghiêng về Hỗn loạn). 6 dấu liền tính hai hàng.
- **DD2 Gọi hàng:** 6x6, 4 dấu liền (22 lên 47).
- **DD3 Truy đuổi quân mã:** 10x10, không bắt quân (34 lên 52).
- **DD4 Chuỗi số:** 8x8 (30 lên 58).
- **DD5 Chùm nho (CN5):** Ong bay thẳng qua quả héo tới quả tươi đầu tiên, ong kia chặn đường. Chùm 45 quả luôn dùng luật này (17 lên 43).
- **DD6 Gạch que:** 5 hàng, thêm hàng 9 que (9 lên 13).
- **DD7 Hố đen:** 9 tầng, 45 vòng, số 1 tới 22 (20 lên 44).
- **DD8 Né tam giác:** 8 đinh (14 lên 24).
- **DD9 Bắc cầu:** 70 vùng (13 lên 19).
- **DD10 Thòng lọng:** 36 cọc (15 lên 21).
