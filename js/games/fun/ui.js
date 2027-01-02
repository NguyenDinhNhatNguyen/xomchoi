// Góc Tiệc screens. The host device runs engine.js; players send actions; each sees only what is theirs.
import { now as roomNow, paused } from '../../clock.js';
import * as net from '../../net.js';
import { h, show, toast, coach, logBox, callout, icon } from '../../ui.js';
import { seatOrder, seatsFor } from '../../seats.js';
import { saveSetup, loadSetup } from '../../series.js';
import { art } from '../../art.js';
import { pic } from '../../pics.js';
import { play, isMuted } from '../../fx.js';
import { funCues } from '../../cues.js';
import { feed, tableNews } from '../../news.js';
import { GAMES, createGame, submit, timeout, stop, privateFor, publicFor } from './engine.js';
import { RANGES } from './guess.js';
import { ROUNDS } from './whomost.js';
import { TURNS } from './truthdare.js';
import { target as ludoTarget } from './ludo.js';
import { replay as oaqReplay } from './oanquan.js';
import { QUESTIONS } from './quiz.js';
import { songScreen } from './songs-ui.js';
import { TEAMS } from './codes.js';
import { COLORS, MAX_POINTS } from './draw.js';
import { SYMBOLS as SPOT } from './spot.js';
import { placements as goldPlaces, GOALS as GOLD_GOALS } from './gold.js';
import { tileName as mjName, isSuit as mjSuit } from './mahjong.js';
import { PTS as HPTS, CAMPS as HCAMPS, reach as halmaReach } from './halma.js';
import { BOARD, GROUPS, houseCost, unmortgageCost, canBuild, canSell, canMortgage, rent as rentOf, priceOf, fairChoices } from './estate.js';
import { RANKS, rank } from '../deck/cards.js';
import { cardEl } from '../deck/ui.js';
import { think } from './bot.js';
import { barScreens, trapBox } from '../bar/screens.js';
import { timeline, lasts } from '../bar/timeline.js';
import { greedScreen } from './greed-ui.js';
import { toyScreens } from './toys-ui.js';
import { wordScreens } from './wordrace-ui.js';
import { wallScreen } from './wall-ui.js';
import { arcadeScreen } from './arcade-ui.js';
import { landScreen } from './land-ui.js';
import { islandScreen } from './island-ui.js';
import { conquestScreen } from './conquest-ui.js';
import { tusacScreen } from './tusac-ui.js';
import { tamcucScreen, xqmahjongScreen } from './xqcards-ui.js';
import { westScreen } from './west-ui.js';
import { diceScreens } from '../dice/screens.js';
import { tenziScreen } from '../dice/tenzi-ui.js';
import { bonesScreens, tile as boneTile } from '../domino/screens.js';
import { tayScreens } from '../tay/screens.js';
import { tay2Screens } from '../tay/screens2.js';
import { caseScreen } from './case-ui.js';
import { shipsScreen } from './ships-ui.js';
import { facesScreen } from './faces-ui.js';
import { witnessScreen } from './witness-ui.js';
import { padBox } from './pad.js';
import { relayScreen } from './relay-ui.js';
import { forgeScreen } from './forge-ui.js';
import { tienlenScreen } from './forge-tl-ui.js';
import { fakeartScreen } from './fakeart-ui.js';
import { champScreen } from './champ-ui.js';
import { CASES as WCASES, LEVELS as WLEVELS } from './witness-cases.js';
import { isBot, botControls, botRunner } from '../../bots.js';

const TURN_SECONDS = [15, 30, 45, 60, 90, 120];
const INTRO = {
  fox: ['Hai người, mỗi người 13 lá, một lá ngửa làm chất chủ.', 'Mỗi lượt hai bên ra một lá, phải theo chất. Lá số lẻ nào cũng có năng lực.', 'Thắng 7 tới 9 lượt là đẹp nhất. Thắng quá nhiều thì mất hết điểm.'],
  parade: ['Mỗi lượt xếp một lá vào cuối đoàn diễu hành.', 'Lá số nhỏ dễ làm bạn phải lấy bài trong đoàn về.', 'Lá lấy về là điểm phạt. Ít điểm nhất thì thắng.'],
  safari: ['Mỗi lượt đặt một lá lên một con thú rồi lấy một con thú bất kỳ.', 'Lá trên cùng là giá của con thú đó.', 'Con nào đủ 6 lá thì hết vòng, ai có bộ thú đáng giá nhất được nhiều điểm nhất.'],
  second: ['Mỗi lượt cả bàn ra một lá cùng màu. Lá lớn thứ hai thắng.', 'Lá thắng được để trước mặt làm điểm. Trùng số thì bỏ cả hai.', 'Cố gần 40 điểm nhất. Vượt 40 thì hết cơ hội thắng.'],
  ninety: ['Úp 3 lá để đặt cược số lượt bạn sẽ ăn.', 'Đánh các lá còn lại, phải theo chất.', 'Ăn đúng số đã cược thì được thưởng. Càng ít người đúng, thưởng càng lớn.'],
  flags: ['Hai bên giành 9 lá cờ nằm giữa bàn.', 'Mỗi lượt đặt một lá cạnh một cờ rồi rút một lá. Đủ 3 lá thì so đội hình.', 'Chiếm 3 cờ liền nhau hoặc 5 cờ bất kỳ là thắng.'],
  haggis: ['Mỗi người 14 lá và ba lá J, Q, K ngửa trước mặt.', 'Đánh lá lẻ, bộ cùng số hoặc dãy cùng màu, người sau phải lớn hơn. J, Q, K thay được lá khác hoặc ghép thành bom.', 'Hết bài sớm và ăn nhiều lá điểm. Tới 250 điểm là thắng.'],
  tichu: ['4 người, 2 đội, đồng đội ngồi đối diện.', 'Mỗi người 14 lá, đưa cho mỗi người khác một lá, rồi thi nhau đánh hết bài.', 'Có 4 lá đặc biệt: Chim Sẻ, Chó, Phượng, Rồng. Hô Tichu nếu tin mình hết bài đầu tiên.'],
  rummi: ['Mỗi người 14 quân số từ 1 tới 13, bốn màu.', 'Đặt nhóm cùng số khác màu, hoặc dãy cùng màu, từ 3 quân. Lần đầu phải đủ 30 điểm.', 'Sau đó được xếp lại các bộ trên bàn. Hết quân trước thì thắng.'],
  trio: ['Có 36 lá mang số 1 tới 12, mỗi số ba lá.', 'Tới lượt thì lật từng lá: một lá giữa bàn, hoặc hỏi lá nhỏ nhất, lớn nhất của ai đó. Lật khác số thì úp lại và mất lượt.', 'Gom 3 bộ ba, hoặc bộ ba số 7, thì thắng.'],
  skull: ['Mỗi người có 3 bông hoa và 1 đầu lâu, úp từng lá xuống bàn.', 'Hô số lá bạn dám lật mà không gặp đầu lâu. Ai hô cao nhất phải lật, bắt đầu từ chồng của mình.', 'Gặp đầu lâu thì mất một lá. Thắng 2 thử thách thì thắng ván.'],
  wine: ['Mỗi vòng một người bí mật rót rượu hoặc thuốc độc cho cả bàn.', 'Tới lượt thì uống ly của mình, hoặc đổi ly với người khác.', 'Uống trúng độc thì bị loại. Người cuối cùng còn sống thắng.'],
  spy: ['15 lá, một lá úp giữa bàn là gián điệp.', 'Mỗi lượt đưa đối thủ một lá kèm một thông tin thật về bài của bạn, hoặc đoán gián điệp.', 'Đoán đúng được 2 điểm, đoán sai thì đối thủ được 1. Tới 3 điểm là thắng.'],
  rats: ['Mỗi bên 8 chiến binh, số 0 tới 7, mỗi người một năng lực.', 'Hai bên cùng chọn rồi cùng lật. Số lớn thắng, trừ khi năng lực làm khác đi.', 'Thắng 4 trận trước thì thắng ván.'],
  cuttle: ['Mỗi lượt rút một lá hoặc đánh một lá.', 'Lá số đặt lên bàn để lấy điểm, hoặc dùng năng lực rồi bỏ. J cướp lá điểm, Q che chở, K giảm số điểm cần có.', 'Đủ 21 điểm trên bàn trước thì thắng.'],
  regicide: ['Cả đội cùng hạ 12 người hoàng gia: 4 J, 4 Q rồi 4 K.', 'Đánh một lá để gây sát thương, mỗi chất có một năng lực. Địch chưa gục thì bạn phải bỏ bài để chịu đòn.', 'Ai không đủ bài chịu đòn thì cả đội thua. Không được nói mình đang cầm lá gì.'],
  train: ['Mỗi người có một đoàn tàu riêng chạy từ đầu máy 6-6, thêm một tàu chung cho cả bàn.', 'Mỗi lượt nối một quân. Không nối được thì bốc một quân, vẫn không được thì tàu của bạn mở cho mọi người.', 'Đánh quân đôi thì được đánh thêm. Hết quân trước thì thắng.'],
  forty: ['Bốn người, hai đội. Đồng đội ngồi đối diện.', 'Hô số điểm đội mình sẽ lấy được, từ 30 tới 42. Ai hô cao nhất thì chọn số làm chủ.', 'Phải đánh theo chất dẫn. Lấy đủ số điểm đã hô thì thắng, không đủ thì đội kia thắng.'],
  knuckle: ['Mỗi bên có 3 cột, mỗi cột 3 viên. Đổ 1 viên rồi đặt vào một cột của mình.', 'Viên giống nhau trong một cột được nhân điểm: hai viên 5 là 20, ba viên 5 là 45.', 'Đặt trúng số đối thủ có ở cột đối diện thì phá hết các viên đó.'],
  yacht: ['Mỗi lượt đổ 5 viên, tối đa 3 lần, giữ viên nào tùy ý.', 'Ghi điểm vào một trong 13 ô, mỗi ô chỉ dùng một lần.', 'Sau 13 lượt ai nhiều điểm nhất thì thắng.'],
  farkle: ['Đổ 6 viên, giữ các viên có điểm, rồi dừng hoặc đổ tiếp phần còn lại.', 'Đổ mà không có viên nào ghi điểm thì mất hết điểm của lượt.', 'Lần đầu ghi điểm cần 500. Tới đích trước thì người khác còn một lượt cuối.'],
  deca: ['Mười môn điền kinh, mỗi môn đổ xúc xắc một kiểu.', 'Kết quả tốt nhất ở mỗi môn được cộng vào tổng.', 'Luật từng môn hiện ngay trên màn hình khi tới môn đó.'],
  qwixx: ['Gạch số từ trái sang phải trên 4 hàng màu. Số đã bỏ qua thì mất.', 'Tổng hai viên trắng ai cũng gạch được. Người đổ gạch thêm một viên trắng cộng một viên màu.', 'Khóa đủ hai hàng, hoặc ai đó bị phạt 4 lần thì hết ván.'],
  qwinto: ['Chọn 1-3 viên màu để đổ, được đổ lại một lần.', 'Ai cũng ghi được tổng vào hàng cùng màu. Số phải tăng dần từ trái sang phải.', 'Đầy hai hàng hoặc bị phạt 4 lần thì hết ván.'],
  rails: ['Dựng bản đồ có núi, mỏ, 4 ga, rồi đặt 30 đoạn ray.', 'Viên trắng chỉ hàng hoặc cột, viên màu chỉ loại ray.', 'Nối các ga với nhau và với mỏ để lấy điểm. Ai cũng xây bản đồ riêng.'],
  tenzi: ['Mỗi người 10 viên, đổ cùng lúc, không chờ lượt.', 'Chạm một viên để giữ mọi viên cùng số, rồi đổ lại phần còn lại.', 'Đủ 10 viên giống nhau trước thì thắng.'],
  ice: ['Chim cánh cụt đứng giữa mặt băng.', 'Lần lượt gõ vỡ 1 ô. Ô hết chỗ bám thì rơi theo.', 'Ai làm chim cánh cụt rơi thì thua.'],
  tower: ['Tháp gỗ 18 tầng. Lần lượt rút 1 thanh rồi đặt lên đỉnh.', 'Tầng chỉ còn 1 thanh ở mép làm tháp lung lay.', 'Tháp đổ ở lượt ai thì người đó thua.'],
  croc: ['Cá sấu có 13 răng, 1 răng đau.', 'Lần lượt ấn 1 răng. Ấn trúng răng đau thì hàm sập.', 'Kiểu loại dần: chơi tới khi còn 1 người.'],
  pirate: ['Thùng có 24 lỗ, 1 lỗ làm hải tặc bật ra.', 'Lần lượt cắm 1 thanh kiếm vào lỗ trống.', 'Chủ phòng chọn bật trúng là thua hay là thắng.'],
  greed: ['Rút từng lá số, càng nhiều càng nhiều điểm.', 'Rút trùng số đang có thì nổ, mất điểm vòng đó. Biết dừng đúng lúc.', 'Đủ 7 số khác nhau thì được thưởng 15 điểm. Ai đạt 200 điểm thì hết ván.'],
  gunpoker: ['Poker thường: 2 lá trên tay, 5 lá trên bàn, thêm một lần đổi bài.', 'Cược bằng viên đạn: theo, tố hoặc bỏ bài. Mức đạn tối đa 6.', 'Ngửa bài: ai không có tay cao nhất thì bóp cò bằng số đạn. Trúng đạn thì bị loại.'],
  roles: ['Mỗi người 2 lá vai úp và 2 xu.', 'Tới lượt thì làm một việc, được nói mình là vai bất kỳ. Người khác được bắt hoặc chặn.', 'Ai thua lần bắt thì mất lá (hoặc bóp cò khẩu súng). Mất cả 2 lá thì bị loại.', 'Tick bộ vai Triều đình ở trên để chơi với Quan thuế, Tướng quân, Sứ thần, Thích khách, Thái y.'],
  bluffpoker: ['Mỗi người 5 lá úp.', 'Lần lượt hô một tay poker mà bạn nghĩ có trong bài cả bàn gộp lại, tay sau phải cao hơn.', 'Nghi thì bắt. Ai sai phải bóp cò một lần, trúng đạn thì bị loại.'],
  bluffdeck: ['Mỗi vòng máy chọn một lá bàn: K, Q hoặc A.', 'Tới lượt thì úp 1-3 lá và nói đó là lá bàn. Người kế tin thì đánh tiếp, nghi thì bắt.', 'Ai thua lượt bắt phải bóp cò một lần. Trúng đạn thì bị loại.'],
  guess: ['Máy giữ một số bí mật.', 'Lần lượt đoán, máy báo lớn hơn hay nhỏ hơn.', 'Chế độ Bom số: ai đoán trúng thì thua.'],
  memory: ['Mỗi lượt lật 2 ô.', 'Trùng hình thì được 1 điểm và lật tiếp.', 'Hết ô thì ai nhiều cặp nhất thắng.'],
  oldmaid: ['Bộ bài có thêm một lá Joker, lá này không bao giờ có đôi.', 'Tới lượt thì rút một lá úp của người kế, có đôi thì tự bỏ.', 'Người cuối cùng còn giữ Joker thì thua.'],
  gofish: ['Hỏi một người xem có lá số bạn đang cầm không.', 'Có thì lấy hết và hỏi tiếp. Không thì đi câu một lá.', 'Đủ 4 lá cùng số là một bộ. Ai nhiều bộ nhất thắng.'],
  bomb: ['Cầm bom thì gõ một từ rồi chuyền đi.', 'Bom nổ lúc nào không ai biết. Nổ trong tay ai thì người đó thua.', 'Thấy từ vô lý thì bấm "Không hợp lệ".'],
  whomost: ['Mỗi câu hỏi, bầu bí mật một người.', 'Được bầu cho chính mình.', 'Không có thắng thua, chỉ để cười.'],
  twotruths: ['Viết 3 câu về mình, một câu là giả.', 'Lần lượt đoán câu giả của từng người.', 'Đoán đúng được 1 điểm. Mỗi người đoán sai thì người viết được 1 điểm.'],
  truthdare: ['Quay để chọn người. Người đó chọn Thật hoặc Thách.', 'Làm xong thì tới lượt người đó quay.', 'Chủ phòng thêm được câu riêng cho nhóm.'],
  domino: ['Mỗi người 5 hoặc 7 quân domino. Nối quân vào hai đầu dãy, đầu chạm nhau phải cùng số chấm.', 'Không nối được thì bốc thêm. Hết quân trước thì được cộng chấm trên tay người khác.', 'Ai đạt 100 điểm trước thì thắng.'],
  mahjong: ['4 người, thiếu thì thêm bot. Mỗi lượt bốc một quân rồi đánh một quân.', 'Ghép đủ 4 bộ (3 số liên tiếp cùng hoa, hoặc 3 quân giống nhau) và 1 đôi là Ù.', 'Người khác đánh ra quân bạn cần thì được Phỗng, Kháng, Ăn hoặc Ù.'],
  case: ['Máy giấu một nghi phạm, một hung khí và một nơi. Các lá còn lại chia cho mọi người.', 'Tới lượt thì nêu một bộ ba. Người kế có lá trùng phải cho riêng bạn xem một lá.', 'Ghi sổ, loại trừ dần, rồi kết án. Sai thì hết quyền phá án.'],
  west: ['Mỗi người có vai bí mật. Chỉ Cảnh sát trưởng lộ mặt.', 'Mỗi lượt rút 2 lá, đánh bài và bắn tối đa một phát vào người trong tầm súng.', 'Băng cướp phải hạ Cảnh sát trưởng. Phe cảnh sát phải hạ hết cướp và kẻ phản bội.'],
  tamcuc: ['Bộ bài 32 lá, chia đều. Người gọi ra một lá, một đôi hoặc bộ ba, người khác chọn kín cùng số lá rồi cùng lật.', 'Bài lớn nhất ăn hết quân của lượt và được gọi tiếp. Ai thu nhiều quân nhất thì thắng.'],
  xqmahjong: ['Mỗi người 4 quân cờ tướng. Tới lượt thì bốc một quân, bỏ một quân.', 'Ù khi có một bộ ba và một đôi. Bộ ba: Tướng Sĩ Tượng, Xe Pháo Mã, hoặc ba Tốt, cùng màu.'],
  tusac: ['Bộ bài 4 màu, mỗi người 20 lá. Ăn lá người trước đánh hoặc khui một lá, ghép thành bộ rồi đánh ra một lá.', 'Bộ gồm: đôi, khạp, quằn, Tướng Sĩ Tượng, Xe Pháo Mã, 3-4 Chốt khác màu. Tướng đứng lẻ cũng được.', 'Không còn lá lẻ nào là tới. Điểm là điểm ảo.'],
  slap: ['Máy lật lá ra giữa bàn liên tục.', 'Gặp lá bàn tay hoặc hai lá giống nhau liền nhau thì bấm ĐẬP thật nhanh để lấy cả chồng.', 'Đập sai mất 2 lá. Ai nhiều lá nhất thì thắng.'],
  spot: ['Lá của bạn và lá giữa luôn có đúng một hình chung.', 'Tìm ra thì chạm vào hình đó trước người khác để lấy lá giữa.', 'Chạm sai bị khóa tới lá sau. Lấy nhiều lá nhất thì thắng.'],
  gold: ['Mỗi người có phe bí mật: thợ đào hoặc kẻ phá ngầm.', 'Thợ đào nối đường hầm từ cửa hầm tới ô có vàng. Kẻ phá ngầm tìm cách cản.', 'Có lá làm gãy cuốc, sửa cuốc, soi ô đích và làm sập hầm. Chơi 3 vòng.'],
  loto: ['Máy xướng số từ 1 tới 90. Có số trên tờ dò thì đánh dấu.', 'Đủ một hàng 5 số thì bấm Kinh. Kinh sai phải chờ lượt xướng sau.', 'Chủ phòng chọn tự dò hay để máy tự đánh dấu.'],
  halma: ['Mỗi người 10 quân ở một cánh sao. Đưa hết sang cánh đối diện.', 'Mỗi lượt bước 1 lỗ, hoặc nhảy qua quân bên cạnh, nhảy liên tiếp được.', 'Sau 30 lượt mà còn quân trong cánh nhà thì bị loại.'],
  estate: ['Đổ xúc xắc đi quanh bàn 40 ô các tỉnh thành. Mỗi người có 1500 tiền ảo.', 'Mua đất, đủ cả vùng thì xây nhà rồi khách sạn. Ghé chợ quê thì mở hội chợ, Sân bay thì bay tới đâu tùy bạn.', 'Không đủ tiền thì cầm cố đất. Còn một người chưa phá sản thì người đó thắng.'],
  ludo: ['Đổ xúc xắc, ra số xuất quân của phòng thì đưa ngựa ra bàn.', 'Dừng đúng ô ngựa đối thủ thì đá nó về chuồng.', 'Đưa đủ 4 ngựa về đích giữa bàn trước thì thắng.'],
  oanquan: ['Bốc một ô dân của mình, chọn hướng rồi rải mỗi ô một viên.', 'Cách một ô trống mà ô sau có sỏi thì ăn hết ô đó.', 'Hết hai ô quan thì ai nhiều sỏi hơn thắng. Mỗi quan bằng 10 sỏi.'],
  dots: ['Mỗi lượt nối một đường giữa hai chấm.', 'Khép được ô thì ô đó là của bạn và đi tiếp.', 'Hết đường thì ai nhiều ô nhất thắng.'],
  liardice: ['Mỗi người giấu 5 xúc xắc.', 'Lần lượt cược cả bàn có ít nhất mấy con mặt mấy, hoặc bắt người trước nói dối.', 'Ai sai thì mất 1 xúc xắc. Người cuối còn xúc xắc thắng.'],
  conquest: ['Đầu lượt nhận quân, đặt vào vùng của mình rồi đánh vùng bên cạnh bằng xúc xắc.', 'Chạm vùng của bạn, chạm vùng viền vàng, rồi bấm Đánh tới cùng hoặc Đổ một lần.', 'Giữ trọn một đảo thì mỗi lượt được thêm quân. Lượt nào chiếm được vùng thì có thẻ tiếp tế.', 'Kiểu mặc định: ai xong nhiệm vụ bí mật trước thì thắng.'],
  island: ['Đổ xúc xắc để nhận gỗ, gạch, lúa, cừu, đá từ các ô cạnh nhà mình.', 'Dùng hàng để làm đường, xây làng, nâng lên phố. Thiếu món nào thì đổi với kho hoặc với mọi người.', 'Ra 7 thì bọn cướp tới.', 'Đủ điểm trước thì thắng. Cần 3 người, thiếu thì thêm bot.'],
  land: ['Rút một ô đất, xoay cho khớp rồi ghép vào bản đồ chung.', 'Đặt người lên đường, thành, miếu để nhận điểm khi phần đó xong.', 'Hết ô đất thì ai nhiều điểm nhất thắng.'],
  stack: ['Khối gỗ chạy qua lại trên đỉnh tháp. Bấm để thả.', 'Lệch bao nhiêu bị cắt bấy nhiêu. Thả thật khớp thì không mất gì.', 'Khớp 3 lần liền thì khối rộng ra lại một chút.'],
  dash: ['Mỗi lần bấm chạy một bước, ai về đích nhanh nhất thắng.', 'Đèn xanh thì chạy. Bấm lúc đèn đỏ là ngã và lùi 5 bước.'],
  hop: ['Con vật tự chạy. Bấm để nhảy qua hàng rào, vũng nước, đống rơm.', 'Giữ lâu hơn thì nhảy cao hơn.', 'Đường nhanh dần, mọi người gặp cùng chướng ngại.'],
  wall: ['Gạch rơi xuống tường của bạn. Xoay, đẩy cho khớp.', 'Kín một hàng thì hàng đó mất và bạn có điểm. Xóa nhiều hàng một lúc thì điểm cao hơn.', 'Trụ lại cuối cùng: Xóa 2 hàng trở lên thì đẩy gạch vụn sang tường người khác.', 'Máy tính: mũi tên trái phải để đẩy, mũi tên lên để xoay, mũi tên xuống để rơi nhanh, phím cách để thả thẳng.', 'Điện thoại: 5 nút dưới tường, giữ nút để đẩy liên tục.'],
  jumble: ['Các chữ của một từ, hoặc các tiếng của một câu, bị xáo lên.', 'Chạm từng ô để xếp lại cho đúng.', 'Đúng được 10 điểm, ba người nhanh nhất thêm 5, 3, 1.'],
  songs: ['DJ mở nhạc từ máy mình hoặc ngân nga, rồi ra đề. Trang không phát nhạc.', 'Mọi người nghe tại chỗ hoặc qua Discord, rồi gõ tên bài, tên ca sĩ hoặc từ còn thiếu.', 'Đúng được 10 điểm, ba người nhanh nhất thêm 5, 3, 1.'],
  witness: ['Một người làm nhân chứng, biết hết sự thật nhưng chỉ được trả lời theo cách mỗi lá quy định: vẽ, một từ, chọn hình, kéo thước.', 'Những người còn lại bàn nhau, chọn lá để hỏi. Mỗi lá tốn 1 tới 3 giờ của cả nhóm.', 'Sau 3 vòng thì nộp lời giải. Cả nhóm cùng thắng hoặc cùng thua.', 'Nên gọi thoại hoặc ngồi chung để bàn.'],
  rebus: ['Vài hình vẽ gợi ý một câu tục ngữ, thành ngữ hay ca dao.', 'Gõ đáp án, không cần dấu.', 'Đúng được 10 điểm, ba người nhanh nhất thêm 5, 3, 1.'],
  quiz: ['Mọi người cùng trả lời một câu hỏi bốn đáp án.', 'Đúng được 10 điểm, người đúng nhanh nhất thêm 5.', 'Chủ phòng thêm được câu hỏi riêng của nhóm.'],
  wave: ['Mỗi lượt một người thấy vị trí bí mật trên thang giữa hai đầu.', 'Người đó gõ một gợi ý, cả nhóm kéo thanh để đoán vị trí.', 'Đoán càng gần càng nhiều điểm. Người gợi ý được điểm trung bình của nhóm.'],
  codes: ['Hai đội Đỏ và Xanh, mỗi đội có một đội trưởng thấy màu mọi chữ.', 'Đội trưởng gợi ý một từ và một số. Đồng đội chọn chữ của đội mình.', 'Tìm đủ chữ của đội trước thì thắng. Chọn trúng ô bom thì thua ngay.'],
  forge: ['Mỗi vòng có một số trên bàn. Chọn một lá trên tay, sửa cho giống số đó rồi nộp. Có lá thật thì đánh thật.', 'Mở từng lá, những người còn lại bấm Tin hoặc Bắt.', 'Lá thật, hoặc lá giả mà không ai bắt, thì bỏ được khỏi tay. Bị bắt quả tang thì cầm lá về. Bắt nhầm lá thật thì người bắt rút 1.', 'Hết bài trước là thắng. Còn kiểu Soi từng lá: bị phạt thì mất mạng hoặc bóp cò, trụ lại cuối cùng là thắng.'],
  champ: ['Mỗi người nhận một danh hiệu bí mật, vẽ và đặt tên một nhân vật xứng với danh hiệu đó.', 'Rồi bạn vẽ đối thủ cho nhân vật của người khác mà không được biết danh hiệu.', 'Lên sàn mới lộ danh hiệu, cả phòng bầu. Hai người đang đấu không được bầu.', 'Mỗi phiếu 10 điểm, thắng trận thêm 20.', 'Kiểu Đấu loại: mỗi người một nhân vật, bốc cặp đấu tới khi còn một nhà vô địch.'],
  fakeart: ['Cả nhóm vẽ chung một bức tranh về một từ bí mật. Có một người không biết từ đó.', 'Lần lượt mỗi người thêm đúng một nét.', 'Vẽ xong thì bầu xem ai giả danh. Bầu trật là kẻ giả danh thắng.', 'Bị bắt thì kẻ giả danh được đoán từ một lần, trúng vẫn thắng.', 'Kiểu Mỗi người một tranh: gần giống Ai là gián điệp. Ai cũng vẽ riêng từ của mình, một người nhận từ gần giống mà không biết mình là gián điệp.'],
  relay: ['Ai cũng viết một câu. Chuyền đi: người kế vẽ câu đó, người kế nữa nhìn hình đoán lại câu, rồi lại vẽ...', 'Cuối ván mở từng chuỗi ra xem câu đầu tiên biến thành gì.', 'Mọi người viết và vẽ cùng lúc nên không ai phải chờ lâu. Không tính điểm.'],
  draw: ['Mỗi người vẽ một lượt, người khác gõ từ để đoán.', 'Đoán đúng càng sớm càng nhiều điểm. Người vẽ được 3 điểm cho mỗi người đoán đúng.', 'Gõ có dấu hay không dấu đều được.'],
  faces: ['Mỗi bên giữ một người bí mật trong 24 gương mặt.', 'Lần lượt hỏi đặc điểm để loại dần: màu tóc, mũ, kính, râu...', 'Đoán đúng người của bên kia trước thì thắng.'],
  ships: ['Mỗi bên giấu 5 tàu trên biển 10x10.', 'Lần lượt bắn một ô. Trúng thì được bắn tiếp.', 'Đánh chìm hết tàu đối thủ thì thắng.'],
};
const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : null; } catch { return null; } };
// Nhân chứng kiệm lời: a case is only fun once, so this device remembers which ones it has hosted.
const solved = () => { try { return JSON.parse(localStorage.getItem('xc-witness')) ?? []; } catch { return []; } };
const lines = (s) => String(s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);

// CM1-CM3: a second player at the host's own keyboard. The seat has no device, so the host's page reports for it.
const DUO = 'duo', DUO_KINDS = ['wall', 'stack', 'dash', 'hop'], roomy = () => matchMedia('(min-width: 800px)').matches;

// One screen module for all these games; the room says which one through ctx.initial.
export function mount(root, ctx) {
  const base = `rooms/${ctx.code}`;
  let pub = null, mine = null, game = null;
  let askTo = null, askRank = null; // Câu cá: what the player is about to ask
  const setup = { kind: GAMES[ctx.initial] ? ctx.initial : 'ice', questions: '', mode: null, turnSec: 60, max: 100, rounds: 8, turns: 10, truths: '', dares: '' };
  setup.turnSec = GAMES[setup.kind].START_SEC ?? setup.turnSec;
  Object.assign(setup, loadSetup(ctx.code, setup.kind));
  const tell = feed((...n) => (pub?.kind === 'oanquan' || bar.busy() ? oaqNews.push(() => callout(...n)) : callout(...n)));
  const oaqNews = []; // Ô ăn quan and Quán Nói Dối announce after the move has been played back, not before
  const oaqTell = () => { if (!oaqNow && !bar.busy()) for (const f of oaqNews.splice(0)) f(); };
  const name = (u) => (u === DUO ? 'Người thứ hai' : ctx.players()[u]?.name ?? '???');
  const you = (u) => (u === ctx.uid ? 'Bạn' : name(u));
  const timer = h('span', { class: 'muted' }), timer2 = h('span', { class: 'muted' });
  const updateTimer = () => {
    const left = pub?.endsAt ? Math.max(0, Math.ceil((pub.endsAt - roomNow()) / 1000)) : null;
    timer.textContent = timer2.textContent = left == null ? '' : `Còn ${left} giây`;
  };

  // ---------- host ----------
  const SLOW = ['bluffdeck', 'bluffpoker', 'gunpoker', 'roles', 'liardice'];
  let shownView = null, shownRound = null; // the last state sent out, to see what the table has to watch
  async function publish() {
    const v = GAMES[game.kind], hidden = v.hidden;
    if (v.roundClock && game.clockFor !== String(v.clockKey(game.g))) { game.clockFor = String(v.clockKey(game.g)); game.roundEnds = roomNow() + (v.clockSec?.(game.g) ?? game.turnSec) * 1000; }
    // the bomb keeps its own fuse; word games time a whole question or drawing, not each message
    game.endsAt = game.phase !== 'play' ? null : hidden ? game.g.boomAt : v.roundClock ? game.roundEnds : roomNow() + game.turnSec * 1000;
    if (SLOW.includes(game.kind)) { // the table watches a catch to its end before anyone plays on
      const view = publicFor(game).view, wait = game.round === shownRound ? lasts(timeline(game.kind, shownView, view)) : 0;
      shownView = view; shownRound = game.round;
      game.holdUntil = roomNow() + 1000 + wait;
      if (game.endsAt) game.endsAt += wait;
    }
    await net.set(`${base}/hostState`, JSON.stringify(game));
    await net.set(`${base}/private`, Object.fromEntries(game.seats.map((u) => [u, JSON.stringify({ ...privateFor(game, u), round: game.round })])));
    await net.set(`${base}/public`, JSON.stringify({ ...publicFor(game), round: game.round, endsAt: hidden ? null : game.endsAt }));
    bots.poke();
  }
  const keep = (g) => ({ ...g, round: game.round, turnSec: game.turnSec, seen: game.seen });
  // Games where every device plays by itself: bots move on a timer, silent players drop out, and reports go out together once a second.
  let due = false, sentAt = 0;
  const botAt = {}, heard = {};
  function paceTick() {
    const v = game && GAMES[game.kind], now = roomNow();
    if (!ctx.isHost || !v?.pace || game.phase !== 'play' || paused()) return;
    const p = publicFor(game);
    for (const u of p.waiting) {
      const act = isBot(u) ? (now >= (botAt[u] ?? 0) ? think(game.kind, {}, p, u, ctx.players()[u]?.level) : null) : now - (heard[u] ??= now) > v.AWAY ? { kind: 'gone' } : null;
      if (!act) continue;
      botAt[u] = now + (v.pace[ctx.players()[u]?.level] ?? v.pace.medium);
      try { game = keep(submit(game, u, act)); due = true; } catch { /* already out */ }
      if (game.phase === 'over') break;
    }
    if (due && (game.phase === 'over' || now - sentAt >= 900)) { due = false; sentAt = now; publish(); }
  }
  const tick = setInterval(() => {
    updateTimer();
    paceTick();
    if (ctx.isHost && game?.phase === 'play' && GAMES[game.kind].hint && !game.g.hinted && game.endsAt - roomNow() < game.turnSec * 500) { game.g.hinted = true; publish(); } // CH5
    if (!ctx.isHost || !game || game.phase !== 'play' || !game.endsAt || roomNow() <= game.endsAt) return;
    game = keep(timeout(game));
    publish();
  }, 500);

  const bots = botRunner(() => {
    if (!ctx.isHost || !game || game.phase !== 'play' || GAMES[game.kind].pace) return;
    const rest = (game.holdUntil ?? 0) - roomNow();
    if (rest > 0) return void setTimeout(() => bots.now(), rest);
    if (game.kind === 'slap' && game.endsAt - roomNow() > game.turnSec * 1000 - 900) return void setTimeout(() => bots.now(), 900); // people need time to see the card
    if (game.g.tl && game.g.phase === 'check' && game.endsAt - roomNow() > 7500) return void setTimeout(() => bots.now(), 1000); // TV5: people get the first look
    const p = publicFor(game);
    for (const u of p.waiting) {
      const me = ctx.players()[u];
      if (!isBot(u) || !me) continue;
      const a = think(game.kind, privateFor(game, u).view, p, u, me.level);
      if (!a) continue;
      try { game = keep(submit(game, u, a)); } catch { continue; }
      publish();
      return;
    }
    if (GAMES[game.kind].realtime && p.waiting.some(isBot)) bots.poke(); // reflex games: bots try again in a moment
  });

  const duoOn = () => (setup.duo && DUO_KINDS.includes(setup.kind) && roomy() ? 1 : 0);
  async function start() {
    const v = GAMES[setup.kind];
    const seats = seatsFor(`${ctx.code}:${setup.kind}`, [...seatOrder(ctx.players()).filter((u) => !(v.noBots && isBot(u))).slice(0, v.MAX - duoOn()), ...(duoOn() ? [DUO] : [])], game?.kind === setup.kind ? game.seats : null);
    const rules = Object.fromEntries((v.RULES ?? []).map(([k, , on]) => [k, setup.rules?.[k] ?? on]));
    const opts = { rules, host: ctx.uid, mode: setup.mode ?? v.MODES?.[0]?.[0], sec: setup.turnSec, max: setup.max, rounds: setup.rounds, turns: setup.turns, caseNo: setup.caseNo ?? 'auto', skip: setup.kind === 'witness' ? solved() : undefined, truths: lines(setup.truths), dares: lines(setup.dares), questions: lines(setup.questions) };
    try { game = createGame({ seats, kind: setup.kind, opts }); } catch (e) { return toast(e.message); }
    Object.assign(game, { round: (pub?.round || 0) + 1, turnSec: setup.turnSec, seen: {}, clockFor: null });
    saveSetup(ctx.code, setup.kind, setup);
    if (setup.kind === 'witness') { setup.caseNo = 'auto'; try { localStorage.setItem('xc-witness', JSON.stringify([...new Set([...solved(), game.g.case])])); } catch { /* private mode: cases may repeat */ } }
    askTo = askRank = null;
    for (const o of [heard, botAt]) for (const u in o) delete o[u];
    await net.remove(`${base}/inbox`);
    await publish();
  }

  async function onInbox(inbox) {
    if (!game || !inbox || game.phase !== 'play') return;
    let g = game, changed = false;
    for (const [u, raw] of Object.entries(inbox)) {
      const m = parse(raw);
      if (!m || m.round !== g.round || m.n <= (g.seen[u] ?? 0)) continue;
      g.seen[u] = m.n;
      heard[u] = roomNow();
      changed = true;
      try { g = keep(submit(g, u, m.act)); } catch { /* not allowed now */ }
    }
    if (!changed) return;
    game = g;
    if (GAMES[g.kind].pace && g.phase === 'play') { due = true; return; }
    await publish();
  }
  const backToLobby = () => net.set(`${base}/public`, JSON.stringify({ phase: 'lobby', round: pub?.round || 0 }));

  // ---------- player ----------
  const send = (act) => net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: mine.round, n: Date.now(), act }));
  const pickRow = (label, items, cur, onPick) => h('div', { class: 'pick' }, h('span', { class: 'muted' }, label),
    items.map(([k, t]) => h('button', { type: 'button', class: 'chip-btn' + (k === cur ? ' on' : ''), 'aria-pressed': String(k === cur), onclick: () => onPick(k) }, t)));
  const select = (label, items, cur, onPick) => h('label', {}, label, h('select', { onchange: (e) => onPick(e.target.value) },
    items.map(([k, t]) => h('option', { value: k, selected: String(k) === String(cur) }, t))));

  // Switching games keeps the lobby choices valid for the new one.
  function fitSetup() {
    const v = GAMES[setup.kind];
    if (v.SECONDS && !v.SECONDS.includes(setup.turnSec)) setup.turnSec = v.SECONDS[0];
    if (!v.SECONDS && !TURN_SECONDS.includes(setup.turnSec)) setup.turnSec = 30;
    if (v.QUESTIONS && !v.QUESTIONS.includes(setup.rounds)) setup.rounds = 10;
    if (setup.kind === 'whomost' && !ROUNDS.includes(setup.rounds)) setup.rounds = 8;
  }
  fitSetup();

  function renderLobby() {
    const v = GAMES[setup.kind];
    const n = Object.entries(ctx.players()).filter(([u, p]) => p.online && !(v.noBots && isBot(u))).length + duoOn(); // same rule as the seats in start()
    const intro = h('ul', { class: 'muted intro' }, (INTRO[setup.kind] ?? []).map((t) => h('li', {}, t)));
    if (!ctx.isHost) return show(root, intro, h('p', {}, `Đang có ${n} người.`), h('p', { class: 'muted' }, 'Chờ chủ phòng bắt đầu...'));
    const opt = (k) => (e) => { setup[k] = e; };
    return show(root,
      h('div', { class: 'box' },
        v.MODES && select(v.modeLabel ?? 'Kiểu chơi', v.MODES, setup.mode ?? v.MODES[0][0], (e) => { setup.mode = e; if (setup.kind === 'fakeart') renderLobby(); }),
        !v.hidden && select(v.pace ? 'Thời gian cả ván' : setup.kind === 'witness' ? 'Thời gian bàn cho mỗi lá' : ['relay', 'champ'].includes(setup.kind) ? 'Thời gian mỗi lượt vẽ' : setup.kind === 'forge' ? 'Thời gian sửa bài mỗi lượt' : setup.kind === 'fakeart' ? (setup.mode === 'pair' ? 'Thời gian vẽ' : 'Thời gian mỗi nét') : v.roundClock ? 'Mỗi câu hoặc mỗi lượt' : 'Mỗi lượt', (v.SECONDS ?? TURN_SECONDS).map((s) => [s, `${s} giây`]), setup.turnSec, (x) => { setup.turnSec = Number(x); }),
        // Optional house rules: each game lists [key, label, on by default] in RULES; the host ticks them here.
        v.RULES && h('fieldset', { class: 'rules' }, h('legend', {}, 'Luật thêm (tick để bật)'),
          v.RULES.map(([k, label, on]) => h('label', { class: 'check' },
            h('input', { type: 'checkbox', checked: setup.rules?.[k] ?? on, onchange: (e) => { (setup.rules ??= {})[k] = e.target.checked; } }), label))),
        DUO_KINDS.includes(setup.kind) && pickRow('Cách chơi', [[false, 'Mỗi người một máy'], [true, 'Chơi chung máy này']], !!setup.duo, (x) => { setup.duo = x; renderLobby(); }),
        DUO_KINDS.includes(setup.kind) && setup.duo && h('p', { class: roomy() ? 'muted' : 'warn' }, !roomy() ? 'Màn hình này hẹp quá. Chơi chung máy cần máy tính hoặc máy tính bảng xoay ngang.'
          : setup.kind === 'wall' ? 'Bên trái: A, D đẩy, W xoay, S xuống, phím cách thả. Bên phải: phím mũi tên, Enter thả.' : 'Bên trái bấm phím A, bên phải bấm phím L. Chạm nút trên màn hình cũng được.'),
        setup.kind === 'guess' && select('Số lớn nhất', RANGES.map((x) => [x, `Từ 1 tới ${x}`]), setup.max, (x) => { setup.max = Number(x); }),
        setup.kind === 'whomost' && select('Số câu hỏi', ROUNDS.map((x) => [x, `${x} câu`]), setup.rounds, (x) => { setup.rounds = Number(x); }),
        setup.kind === 'truthdare' && select('Số lượt', TURNS.map((x) => [x, `${x} lượt`]), setup.turns, (x) => { setup.turns = Number(x); }),
        setup.kind === 'truthdare' && h('label', {}, 'Câu Thật riêng của nhóm (mỗi dòng một câu)', h('textarea', { rows: 3, maxlength: 2000, oninput: (e) => { setup.truths = e.target.value; } }, setup.truths)),
        setup.kind === 'truthdare' && h('label', {}, 'Câu Thách riêng của nhóm (mỗi dòng một câu)', h('textarea', { rows: 3, maxlength: 2000, oninput: (e) => { setup.dares = e.target.value; } }, setup.dares)),
        setup.kind === 'witness' && select('Vụ án', [['auto', 'Vụ tiếp theo chưa chơi'], ...WCASES.map((c, i) => [i, `${i + 1}. ${c.name} (${WLEVELS[c.level]})${solved().includes(i) ? ', đã chơi' : ''}`])], setup.caseNo ?? 'auto', opt('caseNo')),
        setup.kind === 'fakeart' && h('label', {}, setup.mode === 'pair' ? 'Cặp từ riêng, mỗi dòng: từ chung / từ gần giống. Để trống thì dùng cặp có sẵn' : 'Từ riêng của nhóm, cách nhau bằng dấu phẩy. Để trống thì dùng từ có sẵn', h('textarea', { rows: 3, maxlength: 4000, oninput: (e) => { setup.questions = e.target.value; } }, setup.questions)),
        setup.kind === 'champ' && h('label', {}, 'Danh hiệu riêng của nhóm, mỗi dòng một danh hiệu. Được dùng trước, thiếu thì lấy thêm có sẵn', h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Ví dụ: Vua đi trễ của lớp 9A', oninput: (e) => { setup.questions = e.target.value; } }, setup.questions)),
        setup.kind === 'draw' && h('label', {}, 'Từ riêng của nhóm, cách nhau bằng dấu phẩy. Từ riêng được dùng trước, thiếu thì lấy thêm từ có sẵn', h('textarea', { rows: 3, maxlength: 4000, placeholder: 'Ví dụ: cô chủ nhiệm, trà sữa, con mèo nhà Lan', oninput: (e) => { setup.questions = e.target.value; } }, setup.questions)),
        v.QUESTIONS && select('Số câu hỏi', v.QUESTIONS.map((x) => [x, `${x} câu`]), setup.rounds, (x) => { setup.rounds = Number(x); }),
        setup.kind === 'jumble' && h('label', {}, 'Câu riêng của nhóm, mỗi dòng: đáp án | gợi ý', h('textarea', { rows: 3, maxlength: 2000, oninput: (e) => { setup.questions = e.target.value; } }, setup.questions)),
        setup.kind === 'quiz' && h('label', {}, 'Câu hỏi riêng của nhóm, mỗi dòng: câu hỏi | đáp án đúng | sai | sai | sai', h('textarea', { rows: 3, maxlength: 4000, oninput: (e) => { setup.questions = e.target.value; } }, setup.questions)),
        !v.noBots && botControls(ctx)),
      intro,
      v.noBots && h('p', { class: 'muted' }, 'Trò này không có bot. Bot trong phòng sẽ ngồi xem.'),
      h('p', { class: n < v.MIN || n > v.MAX ? 'warn' : '' }, `Đang có ${n} người, ${v.name} cần ${v.MIN === v.MAX ? v.MIN : `${v.MIN}-${v.MAX}`}.${n > v.MAX ? ' Người vào sau sẽ xem.' : ''}`),
      h('button', { class: 'primary', onclick: start, disabled: n < v.MIN || (setup.duo && DUO_KINDS.includes(setup.kind) && !roomy()) }, 'Bắt đầu'));
  }

  function players(v) {
    const score = v.scores ?? (v.books && Object.fromEntries(Object.entries(v.books).map(([u, b]) => [u, b.length])));
    return h('div', { class: 'box seats' }, pub.seats.map((u) => {
      const turn = pub.waiting.includes(u) && !GAMES[pub.kind].hidden;
      const extra = [v.broken?.[u] && 'gãy cuốc', v.counts && `${v.counts[u]} ${pub.kind === 'liardice' ? 'xúc xắc' : ['domino', 'mahjong', 'xqmahjong'].includes(pub.kind) ? 'quân' : 'lá'}`, score?.[u] != null && `${score[u]} ${v.books ? 'bộ' : 'điểm'}`, v.holder === u && 'cầm bom', v.cash && (v.out.includes(u) ? 'phá sản' : `${v.cash[u]} tiền${v.jailed[u] != null ? ' · kẹt xe' : ''}`), v.team && `đội ${TEAMS[v.team[u]]}${v.captain.includes(u) ? ', đội trưởng' : ''}`].filter(Boolean).join(' · ');
      return h('div', { class: 'row' + (turn ? ' turn' : '') }, h('strong', {}, `${turn ? '▶ ' : ''}${name(u)}${u === ctx.uid ? ' (bạn)' : ''}`), h('span', { class: 'muted' }, extra));
    }));
  }

  // ---------- each game ----------
  function guess(v, me) {
    const input = h('input', { type: 'number', min: v.lo, max: v.hi, inputmode: 'numeric', 'aria-label': 'Số bạn đoán', class: 'num big' });
    if (me?.waiting) queueMicrotask(() => input.focus());
    return [
      h('div', { class: 'box center' },
        h('p', { class: 'muted' }, v.mode === 'bomb' ? 'Bom số đang nằm trong khoảng' : 'Số bí mật nằm trong khoảng'),
        h('div', { class: 'range' }, h('b', {}, String(v.lo)), h('span', { class: 'muted' }, 'đến'), h('b', {}, String(v.hi))),
        h('div', { class: 'meter', 'aria-hidden': 'true' }, h('span', { style: `left:${((v.lo - 1) / v.max) * 100}%;width:${((v.hi - v.lo + 1) / v.max) * 100}%` }))),
      me?.waiting && h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); send({ kind: 'guess', n: Number(input.value) }); } }, input, h('button', { class: 'primary' }, 'Đoán')),
      h('div', { class: 'chips' }, v.history.map((x) => h('span', { class: 'chip' }, `${name(x.u)} ${x.n} ${x.dir === 'up' ? '↑' : x.dir === 'down' ? '↓' : 'trúng'}`))),
    ];
  }

  function memory(v, me) {
    return [h('div', { class: 'mem', style: `--cols:${v.cols}` }, v.faces.map((f, i) => h('button', {
      class: 'mcell' + (v.dom ? ' bone28' : '') + (f ? ' up' : '') + (v.taken[i] ? ' got' : ''), disabled: !me?.waiting || !!f,
      'aria-label': f ? `Ô ${i + 1}: ${f}` : `Ô ${i + 1}, đang úp`, onclick: () => send({ kind: 'flip', i }),
    }, v.dom ? boneTile(f ? f.split('-').map(Number) : null) : f ? pic(f) : '')))];
  }

  function oldmaid(v, me) {
    return [
      v.from && h('div', { class: 'box jk-from' }, h('p', { class: 'muted' }, me?.waiting ? `Chạm một lá để rút của ${you(v.from)}:` : `${you(v.turn)} đang rút bài của ${you(v.from)}.`),
        h('div', { class: 'hand dhand' }, Array.from({ length: v.counts[v.from] }, (_, i) => (me?.waiting
          ? h('button', { class: 'dcard back', 'aria-label': `Rút lá úp số ${i + 1}`, onclick: () => send({ kind: 'draw', i }) })
          : h('span', { class: 'dcard back', role: 'img', 'aria-label': 'Lá úp' }))))),
      me && h('div', { class: 'box' }, h('p', { class: 'muted' }, v.hand.length ? 'Bài của bạn:' : 'Bạn đã hết bài, an toàn rồi!'), h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c)))),
    ];
  }

  function gofish(v, me) {
    const ranks = me ? [...new Set(v.hand.map(rank))] : [];
    const targets = pub.seats.filter((u) => u !== ctx.uid && v.counts[u]);
    if (!targets.includes(askTo)) askTo = targets.length === 1 ? targets[0] : null;
    if (!ranks.includes(askRank)) askRank = null;
    const books = Object.entries(v.books).filter(([, b]) => b.length);
    return [
      h('p', { class: 'muted' }, `Ao còn ${v.pond} lá.`),
      me && h('div', { class: 'box' }, h('p', { class: 'muted' }, 'Bài của bạn:'), h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c, me.waiting ? { sel: rank(c) === askRank, onclick: () => { askRank = rank(c); render(); } } : {})))),
      me?.waiting && h('div', { class: 'box' },
        pickRow('Hỏi ai?', targets.map((u) => [u, name(u)]), askTo, (u) => { askTo = u; render(); }),
        pickRow('Lá số mấy?', ranks.map((r) => [r, RANKS[r]]), askRank, (r) => { askRank = r; render(); }),
        h('button', { class: 'primary', disabled: askTo == null || askRank == null, onclick: () => send({ kind: 'ask', to: askTo, rank: askRank }) },
          askTo && askRank != null ? `Hỏi ${name(askTo)} lá ${RANKS[askRank]}` : 'Chọn người và lá để hỏi')),
      books.length > 0 && h('div', { class: 'box' }, h('p', { class: 'muted' }, 'Các bộ đã hạ:'), books.map(([u, b]) => h('div', { class: 'row' }, h('strong', {}, name(u)), h('span', {}, b.map((r) => RANKS[r]).join(' '))))),
    ];
  }

  function bomb(v, me) {
    const hold = v.holder === ctx.uid;
    const input = h('input', { 'aria-label': 'Từ của bạn', maxlength: 30, autocomplete: 'off', placeholder: v.need ? `${v.need} ...` : 'Gõ một từ' });
    if (hold) queueMicrotask(() => input.focus());
    const last = v.words.at(-1);
    const canVeto = me && last && !last.struck && last.u !== ctx.uid && !v.voted.includes(ctx.uid);
    return [
      h('div', { class: 'box center' },
        h('div', { class: 'bomb' + (hold ? ' hot' : ''), 'aria-hidden': 'true' }, art('bomb')),
        h('h2', {}, hold ? 'Bom đang ở tay bạn!' : `${name(v.holder)} đang cầm bom`),
        h('p', { class: 'muted' }, v.mode === 'chain' ? (v.need ? `Từ mới phải bắt đầu bằng "${v.need}"` : 'Nói một từ có ít nhất 2 tiếng') : `Chủ đề: ${v.topic}`)),
      hold && h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) send({ kind: 'word', text: input.value }); } }, input, h('button', { class: 'primary' }, 'Chuyền')),
      h('div', { class: 'chips' }, v.words.map((w) => h('span', { class: 'chip' + (w.struck ? ' struck' : '') }, `${name(w.u)}: ${w.w}`))),
      canVeto && h('button', { onclick: () => send({ kind: 'veto' }) }, `Từ "${last.w}" không hợp lệ (${v.votes}/${v.votesNeed})`),
    ];
  }

  function whomost(v, me) {
    const voted = v.voted.includes(ctx.uid);
    const last = v.last && Object.entries(v.last.counts).sort((a, b) => b[1] - a[1]);
    const top = last?.[0]?.[1] ?? 1;
    return [
      h('div', { class: 'box center' }, h('p', { class: 'muted' }, `Câu ${v.n}/${v.total}`), h('h2', { class: 'bigq' }, v.question)),
      me && !voted && h('div', { class: 'vote-grid' }, pub.seats.map((u) => h('button', { onclick: () => send({ kind: 'vote', to: u }) }, you(u)))),
      me && voted && h('p', { class: 'muted' }, `Đã bầu. Còn ${pub.seats.length - v.voted.length} người chưa bầu.`),
      last && h('div', { class: 'box' }, h('p', { class: 'muted' }, `Câu trước: ${v.last.q}`),
        last.map(([u, c]) => h('div', { class: 'bar' }, h('span', {}, name(u)), h('i', { style: `width:${(c / top) * 100}%` }), h('b', {}, String(c))))),
    ];
  }

  function twotruths(v, me) {
    if (v.phase === 'write') {
      if (!me || v.mine) return [h('p', { class: 'muted' }, `Đang chờ ${pub.waiting.length} người viết xong.`)];
      const ins = [0, 1, 2].map((k) => h('input', { maxlength: 120, 'aria-label': `Câu ${k + 1}`, placeholder: `Câu ${k + 1} về bạn` }));
      const fake = [0, 1, 2].map((k) => h('input', { type: 'radio', name: 'fake', value: k, 'aria-label': `Câu ${k + 1} là câu giả` }));
      return [h('form', { class: 'box', onsubmit: (e) => {
        e.preventDefault();
        const f = fake.findIndex((x) => x.checked);
        if (ins.some((x) => !x.value.trim()) || f < 0) return toast('Viết đủ 3 câu và đánh dấu câu giả');
        send({ kind: 'write', lines: ins.map((x) => x.value), fake: f });
      } }, h('p', { class: 'muted' }, 'Viết 3 câu về bạn, đánh dấu câu giả:'),
      ...[0, 1, 2].map((k) => h('div', { class: 'row' }, ins[k], h('label', { class: 'inline' }, fake[k], 'Giả'))), h('button', { class: 'primary' }, 'Gửi'))];
    }
    const mineTurn = me?.waiting;
    return [
      v.author && h('div', { class: 'box' }, h('p', { class: 'muted' }, `Người thứ ${v.n}/${v.total}: ${you(v.author)}. Câu nào là giả?`),
        v.lines.map((l, k) => h('button', { class: 'line-btn', disabled: !mineTurn, onclick: () => send({ kind: 'guess', pick: k }) }, l))),
      me && v.author === ctx.uid && h('p', { class: 'muted' }, 'Mọi người đang đoán câu giả của bạn.'),
      me && v.author && v.author !== ctx.uid && !mineTurn && h('p', { class: 'muted' }, 'Đã đoán, chờ người khác.'),
      v.last && h('div', { class: 'box' }, h('p', { class: 'muted' }, `Câu giả của ${you(v.last.author)}:`),
        v.last.lines.map((l, k) => h('p', { class: k === v.last.fake ? 'fake' : '' }, `${k === v.last.fake ? '✗ ' : '✓ '}${l}`))),
    ];
  }

  function truthdare(v, me) {
    const myTurn = me?.waiting;
    const head = h('p', { class: 'muted' }, `Lượt ${v.count + 1}/${v.turns}`);
    if (v.phase === 'spin') return [h('div', { class: 'box center' }, head, h('div', { class: 'wheel', 'aria-hidden': 'true' }, art('truthdare')),
      myTurn ? h('button', { class: 'primary', onclick: () => send({ kind: 'spin' }) }, 'Quay') : h('p', {}, `Chờ ${name(v.spinner)} quay.`))];
    if (v.phase === 'choose') return [h('div', { class: 'box center' }, head, h('h2', {}, `${you(v.target)} được chọn!`),
      myTurn ? h('div', { class: 'row center' }, h('button', { class: 'primary', onclick: () => send({ kind: 'choose', pick: 'truth' }) }, 'Thật'), h('button', { class: 'primary', onclick: () => send({ kind: 'choose', pick: 'dare' }) }, 'Thách'))
        : h('p', { class: 'muted' }, `Chờ ${name(v.target)} chọn Thật hay Thách.`))];
    return [h('div', { class: 'box center' }, head, h('p', { class: 'muted' }, `${you(v.target)} chọn ${v.kind === 'truth' ? 'Thật' : 'Thách'}:`), h('h2', { class: 'bigq' }, v.prompt),
      myTurn && h('button', { class: 'primary', onclick: () => send({ kind: 'done' }) }, 'Xong'))];
  }

  // ---------- đợt 2 ----------
  let pickHole = null, ldCount = null, ldFace = null;
  const movableLudo = (v, u, x) => ludoTarget({ ...v, seats: v.order }, u, x, v.die) != null;
  const DIEFACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  function liardice(v, me) {
    const my = me?.waiting;
    const minCount = v.bid ? v.bid.count : 1;
    ldCount = Math.min(Math.max(ldCount ?? minCount, minCount), v.total);
    const ok = ldFace && ldCount && (!v.bid || ldCount > v.bid.count || (ldCount === v.bid.count && ldFace > v.bid.face));
    return [
      h('div', { class: 'box center' }, h('p', { class: 'muted' }, `Cả bàn còn ${v.total} xúc xắc`),
        v.bid ? h('h2', {}, `${you(v.bid.u)} cược: ít nhất ${v.bid.count} con ${DIEFACE[v.bid.face]}`) : h('h2', {}, 'Chưa ai cược')),
      v.traps && h('div', { class: 'bar-seats' }, Object.entries(v.traps).map(([u, left]) => h('div', { class: 'bar-seat' + (u === v.turn ? ' turn' : '') + (v.counts[u] ? '' : ' gone') }, h('strong', {}, you(u)), trapBox(left, !v.counts[u])))),
      me && h('div', { class: 'box center' }, h('p', { class: 'muted' }, 'Xúc xắc của bạn'), h('div', { class: 'dice' }, v.dice.map((d) => h('span', {}, DIEFACE[d])))),
      my && h('div', { class: 'box' },
        h('label', {}, 'Số con', h('input', { type: 'number', class: 'num', min: minCount, max: v.total, value: ldCount, oninput: (e) => { ldCount = Number(e.target.value); } })),
        pickRow('Mặt', [1, 2, 3, 4, 5, 6].map((f) => [f, DIEFACE[f]]), ldFace, (f) => { ldFace = f; render(); }),
        h('div', { class: 'row' }, h('button', { class: 'primary', disabled: !ok, onclick: () => send({ kind: 'bid', count: ldCount, face: ldFace }) }, 'Cược'),
          v.bid && h('button', { onclick: () => send({ kind: 'call' }) }, 'Bắt nói dối!'))),
      v.reveal && h('div', { class: 'box' }, h('p', { class: 'muted' }, `Lần lật trước: có ${v.reveal.have} con ${DIEFACE[v.reveal.bid.face]}, ${you(v.reveal.loser)} ${v.traps ? (v.reveal.caught ? 'bóp cò và trúng đạn, bị loại.' : `bóp cò và thoát, còn ${v.reveal.left} ổ.`) : 'mất 1 xúc xắc.'}`),
        Object.entries(v.reveal.dice).map(([u, ds]) => h('div', { class: 'row' }, h('strong', {}, name(u)), h('span', { class: 'dice small' }, ds.map((d) => DIEFACE[d]).join(' '))))),
    ];
  }

  const SEATCOL = ['#e5484d', '#3e7bfa', '#2fb37a', '#f0b429'];
  function dots(v, me) {
    const n = v.n, cells = [];
    for (let r = 0; r <= 2 * n; r++) for (let c = 0; c <= 2 * n; c++) {
      if (r % 2 === 0 && c % 2 === 0) { cells.push(h('span', { class: 'dd-dot' })); continue; }
      if (r % 2 === 1 && c % 2 === 1) {
        const o = v.boxes[`${(r - 1) / 2},${(c - 1) / 2}`];
        cells.push(h('span', { class: 'dd-box' + (o ? ' won' : ''), style: o ? `--pc:${SEATCOL[v.order.indexOf(o)]}` : null }, o ? name(o).slice(0, 1).toUpperCase() : ''));
        continue;
      }
      const key = r % 2 === 0 ? `h,${r / 2},${(c - 1) / 2}` : `v,${(r - 1) / 2},${c / 2}`;
      const who = v.lines[key];
      cells.push(who != null ? h('span', { class: `dd-edge ${r % 2 ? 'dd-v' : 'dd-h'} on`, style: `--pc:${SEATCOL[who]}` })
        : h('button', { class: `dd-edge ${r % 2 ? 'dd-v' : 'dd-h'}`, disabled: !me?.waiting, 'aria-label': `Nối đường ${key}`, onclick: () => send({ kind: 'line', line: key }) }));
    }
    return [h('div', { class: 'dd-board', style: `--n:${n}` }, cells)];
  }

  // Up to 15 pebbles drawn loose in a cell; the number beside them gives the exact count.
  const pebbles = (n) => h('span', { class: 'pebbles', 'aria-hidden': 'true' }, Array.from({ length: Math.min(n, 15) }, (_, k) => h('i', { style: `--a:${(k * 137) % 360}deg;--r:${k ? 6 + (k % 3) * 6 : 0}px` })));
  // Plays the last move back stone by stone: a hand carries the stones and drops one per cell. Moves queue up if they come faster.
  let oaqSeen, oaqQueue = [], oaqNow = null;
  const oaqBusy = (v) => {
    const no = v.last?.no ?? 0;
    if (oaqSeen !== undefined && no > oaqSeen && !matchMedia('(prefers-reduced-motion: reduce)').matches) oaqQueue.push(oaqReplay(v.last));
    oaqSeen = no;
    if (!oaqNow && oaqQueue.length) oaqStep(oaqQueue.shift(), 0);
    return !!oaqNow;
  };
  function oaqStep(frames, k) {
    const ms = Math.max(110, Math.min(330, 6500 / frames.length)); // long chains go faster, a whole move stays under about 7 seconds
    if (k >= frames.length) {
      oaqNow = null;
      if (oaqQueue.length) return oaqStep(oaqQueue.shift(), 0);
      oaqTell();
      return void (root.isConnected && render());
    }
    const f = frames[k], hold = f.kind === 'drop' ? ms : ms * 2;
    oaqNow = { ...f, prev: frames[k - 1]?.cell ?? f.cell, ms: hold, at: performance.now() };
    play([f.kind === 'take' ? 'save' : 'tick']);
    setTimeout(() => { if (root.isConnected) oaqStep(frames, k + 1); else oaqNow = null; }, hold);
    if (k) render();
  }
  const HAND = '<svg viewBox="0 0 48 44"><path d="M6 22q1-6 7-7l3-9q1-3 4-2t2 4l-1 6 3-10q1-3 4-2t2 4l-2 9 4-8q2-3 4-1.5t1 4l-3 8 4-4q3-2 4 .5t-1 4l-7 11q-4 8-13 8-13 0-15-14z" fill="#e8b98c" stroke="#5a3416" stroke-width="2" stroke-linejoin="round"/></svg>';
  function oanquan(v, me) {
    const QUAN_VALUE = 10; // OQ1
    const busy = oaqBusy(v), fr = oaqNow;
    if (busy) { v = { ...v, stones: fr.stones, big: fr.big, totals: fr.score }; me = me && { ...me, waiting: false }; }
    const side = v.order.indexOf(ctx.uid), flip = side === 1;
    const top = flip ? [1, 2, 3, 4, 5].reverse() : [11, 10, 9, 8, 7], bottom = flip ? [7, 8, 9, 10, 11] : [1, 2, 3, 4, 5];
    const [L, R] = flip ? [6, 0] : [0, 6];
    const mine = me?.waiting ? new Set(side === 0 ? [1, 2, 3, 4, 5] : [7, 8, 9, 10, 11]) : new Set();
    const at = (i) => (i === L ? [-1, 0.5] : i === R ? [5, 0.5] : top.includes(i) ? [top.indexOf(i), 0] : [bottom.indexOf(i), 1]);
    const carried = (i) => { // the hand glides in from the cell before; the delay keeps it in step when the screen redraws
      if (!busy || fr.cell !== i) return null;
      const [x0, y0] = at(fr.prev), [x, y] = at(i);
      const el = h('span', { class: `oaq-hand ${fr.kind}`, 'aria-hidden': 'true', style: `--dx:${(x0 - x) * 100}%;--dy:${(y0 - y) * 100}%;animation-duration:${Math.min(220, fr.ms * 0.8)}ms;animation-delay:-${Math.round(performance.now() - fr.at)}ms` });
      el.innerHTML = HAND; // fixed markup above
      if (fr.hand) el.append(h('b', {}, String(fr.hand)));
      return el;
    };
    const hole = (i) => h(mine.has(i) && v.stones[i] ? 'button' : 'div', {
      class: 'hole' + (busy && fr.cell === i ? ' now' : '') + (pickHole === i ? ' on' : '') + (v.last?.i === i ? ' last' : ''), 'aria-label': `Ô dân có ${v.stones[i]} sỏi`,
      onclick: mine.has(i) && v.stones[i] ? () => { pickHole = pickHole === i ? null : i; render(); } : null,
    }, pebbles(v.stones[i]), h('b', { class: 'cnt' }, String(v.stones[i])), carried(i));
    // A quan cell: half-moon end of the board with its big stone (worth 10) while not yet taken.
    const quan = (i) => h('div', { class: 'quan' + (busy && fr.cell === i ? ' now' : ''), 'aria-label': `Ô quan: ${v.big[i === 0 ? 0 : 1] ? 'còn viên quan, ' : ''}${v.stones[i]} sỏi` },
      v.big[i === 0 ? 0 : 1] && h('span', { class: 'mandarin', 'aria-hidden': 'true' }), pebbles(v.stones[i]), h('b', { class: 'cnt' }, String(v.stones[i] + (v.big[i === 0 ? 0 : 1] ? QUAN_VALUE : 0))), carried(i));
    return [
      h('div', { class: 'oaq-score' }, (flip ? [1, 0] : [0, 1]).map((k) => h('div', { class: !busy && pub.phase === 'play' && v.turn === v.order[k] ? 'on' : '' }, h('span', {}, you(v.order[k])), h('strong', {}, String(v.totals[k])), h('small', {}, 'điểm')))),
      h('div', { class: 'oaq' }, quan(L), h('div', { class: 'holes' }, top.map(hole), bottom.map(hole)), quan(R)),
      coach(me?.waiting ? (pickHole == null ? 'Tới lượt bạn: chạm một ô dân bên mình (hàng dưới) để bốc sỏi.' : 'Chọn hướng rải sỏi.') : busy ? (fr.kind === 'take' ? 'Ăn!' : 'Đang rải sỏi...') : 'Chờ bên kia rải sỏi...', !!me?.waiting),
      me?.waiting && (pickHole == null ? null
        : h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => { const i = pickHole; pickHole = null; send({ kind: 'sow', i, dir: -1 }); } }, '◀ Rải sang trái'),
          h('button', { class: 'primary', onclick: () => { const i = pickHole; pickHole = null; send({ kind: 'sow', i, dir: 1 }); } }, 'Rải sang phải ▶'))),
    ];
  }

  // Real-looking dice, shared by Cá ngựa and Tỷ phú. Tappable when it is the player's roll.
  const dice3d = (faces, ready, rolled) => h(ready ? 'button' : 'div', { class: 'dice2' + (ready ? ' ready' : ''), 'aria-label': ready ? 'Đổ xúc xắc' : `Xúc xắc ra ${faces.join(' và ')}`, onclick: ready ? () => send({ kind: 'roll' }) : null },
    faces.map((face) => {
      const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][face] ?? [];
      return h('span', { class: 'die3d' + (rolled ? ' rolling' : '') }, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => h('i', { class: pips.includes(i) ? 'on' : '' })));
    }));
  let tpDice = '';

  // Cờ cá ngựa: cross board like the real one. LPATH is the 52-cell loop from red's start, clockwise.
  const LPATH = (() => {
    const p = [], seg = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) p.push([r + dr * i, c + dc * i]); };
    seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); seg(0, 7, 0, 1, 2); seg(1, 8, 1, 0, 5); seg(6, 9, 0, 1, 6); seg(7, 14, 1, 0, 2);
    seg(8, 13, 0, -1, 5); seg(9, 8, 1, 0, 6); seg(14, 7, 0, -1, 2); seg(13, 6, -1, 0, 5); seg(8, 5, 0, -1, 6); seg(7, 0, -1, 0, 2);
    return p;
  })();
  const LANE = [[7, 1, 0, 1], [1, 7, 1, 0], [7, 13, 0, -1], [13, 7, -1, 0]]; // each colour's 5 home cells, from the loop inwards
  const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]];
  const ldShown = {};
  let ldTimer = null, ldRolls = 0;
  const ldCell = (k, p) => {
    if (p < 52) return LPATH[(k * 13 + 51 + p) % 52];
    const [r, c, dr, dc] = LANE[k], s = p - 52;
    return [r + dr * s, c + dc * s];
  };
  const ldBusy = (v) => v.order.some((u) => v.horses[u].some((p, x) => { const s = ldShown[`${u}:${x}`]; return s >= 0 && p > s && p - s <= 12; })); // a horse is still walking
  function ludo(v, me) {
    const my = me?.waiting, can = new Set(my && v.die != null ? [0, 1, 2, 3].filter((x) => movableLudo(v, ctx.uid, x)) : []);
    // CN8: a horse walks one cell at a time; a kicked horse or a new horse just appears.
    let walking = false;
    for (const u of v.order) v.horses[u].forEach((p, x) => {
      const key = `${u}:${x}`, s = ldShown[key];
      if (s == null || s < 0 || p < s || p - s > 12) ldShown[key] = p;
      else if (s < p) walking = true;
    });
    if (walking && !ldTimer) ldTimer = setTimeout(() => {
      ldTimer = null;
      for (const u of v.order) v.horses[u].forEach((p, x) => { const key = `${u}:${x}`; if (ldShown[key] < p) ldShown[key]++; });
      render();
    }, 140);
    const items = [];
    const place = (r, c, el) => { el.style.gridArea = `${r + 1} / ${c + 1}`; items.push(el); };
    LPATH.forEach(([r, c], i) => {
      const start = (i + 1) % 13 === 0 ? ((i + 1) / 13) % 4 : -1; // start cells: loop index 51, 12, 25, 38
      place(r, c, h('span', { class: 'lt' + (start >= 0 ? ' start' : ''), style: start >= 0 ? `--hc:${SEATCOL[start]}` : null }));
    });
    LANE.forEach(([r, c, dr, dc], k) => { for (let s = 0; s < 5; s++) place(r + dr * s, c + dc * s, h('span', { class: 'lt lane', style: `--hc:${SEATCOL[k]}` }, String(s + 1))); });
    YARD.forEach(([r, c], k) => {
      const u = v.order.find((x) => v.corner[x] === k);
      const y = h('div', { class: 'yard', style: `grid-area:${r + 1} / ${c + 1} / span 6 / span 6;--hc:${SEATCOL[k]}` },
        h('div', { class: 'stable' }, [0, 1, 2, 3].map((x) => h('span', { class: 'slot' }, u && v.horses[u][x] < 0 ? horse(u, x, k) : null))),
        u && h('small', {}, name(u)));
      items.push(y);
    });
    items.push(h('div', { class: 'ldgoal' }, v.order.map((u) => v.horses[u].filter((p) => p === 57).map((_, x) => h('i', { style: `--hc:${SEATCOL[v.corner[u]]}` }, '♞')))));
    function horse(u, x, k) {
      const mine = u === ctx.uid && can.has(x);
      return h(mine ? 'button' : 'span', { class: 'horse' + (mine ? ' can' : ''), style: `--hc:${SEATCOL[k]}`, 'aria-label': `Ngựa ${x + 1} của ${name(u)}`,
        onclick: mine ? () => send({ kind: 'move', h: x }) : null }, '♞');
    }
    const stacks = {};
    for (const u of v.order) v.horses[u].forEach((_, x) => {
      const s = ldShown[`${u}:${x}`];
      if (s < 0 || s >= 57) return;
      const [r, c] = ldCell(v.corner[u], s);
      (stacks[`${r},${c}`] ??= { r, c, list: [] }).list.push([u, x]);
    });
    for (const { r, c, list } of Object.values(stacks)) {
      const el = h('div', { class: 'hcell' + (list.length > 1 ? ' many' : '') }, list.map(([u, x]) => horse(u, x, v.corner[u])));
      place(r, c, el);
    }
    const rolled = v.rolls !== ldRolls;
    ldRolls = v.rolls;
    const faces = v.pair ?? (Array.isArray(v.lastDie) ? v.lastDie : v.lastDie ? [v.lastDie] : Array(v.two ? 2 : 1).fill(0));
    const ready = my && v.die == null;
    const die = dice3d(faces, ready, rolled);
    const hint = !my ? `${name(v.turn)} đang đi` : v.die == null ? 'Chạm xúc xắc để đổ' : can.size ? 'Chạm con ngựa đang sáng để đi' : '';
    return [
      h('div', { class: 'ldwrap' }, h('div', { class: 'ludo2' }, items)),
      h('div', { class: 'ldbar' }, die, h('div', {}, h('strong', {}, hint),
        h('div', { class: 'ldwho' }, v.order.map((u) => h('span', { class: u === v.turn ? 'turn' : '' }, h('i', { style: `--hc:${SEATCOL[v.corner[u]]}` }), `${name(u)} ${v.horses[u].filter((p) => p === 57).length}/4`))))),
    ];
  }

  // ---------- Tỷ phú đất Việt ----------
  const ECOL = ['#e5484d', '#3e7bfa', '#2fb37a', '#f0b429', '#a35bf0', '#ff7a45'];
  let estSel = null, tradeDraft = null, estZoom = false, estLastPos = null;
  // 40 cells around an 11x11 grid, clockwise from the top-left corner
  const cellRC = (k) => (k <= 10 ? [0, k] : k <= 20 ? [k - 10, 10] : k <= 30 ? [10, 30 - k] : [40 - k, 0]);
  function estate(v, me) {
    const my = ctx.uid, col = (u) => ECOL[v.seats.indexOf(u)];
    const isTurn = v.cur === my && (v.phase === 'roll' || v.phase === 'end');
    const canManage = isTurn || (v.phase === 'debt' && v.debt.u === my);
    const groupBusy = (k) => BOARD[k].type === 'land' && BOARD.some((c, j) => c.type === 'land' && c.group === BOARD[k].group && (v.houses[j] || 0) > 0);
    const tradeable = (u) => BOARD.map((_, k) => k).filter((k) => v.owner[k] === u && !groupBusy(k));
    const listCells = (cells) => cells.map((k) => BOARD[k].name).join(', ');
    const side = (s) => [s.cells.length && listCells(s.cells), s.cash && `${s.cash} tiền`].filter(Boolean).join(' và ') || 'không gì';

    const cells = BOARD.map((c, k) => {
      const [r, cc] = cellRC(k), o = v.owner[k], hs = v.houses[k] || 0;
      const tokens = v.seats.filter((u) => !v.out.includes(u) && v.pos[u] === k);
      return h('button', { class: `ec t-${c.type}${v.mort[k] ? ' mort' : ''}${estSel === k ? ' on' : ''}${v.hot.includes(k) ? ' hot' : ''}${v.fair?.cell === k ? ' fair' : ''}`, style: `grid-row:${r + 1};grid-column:${cc + 1}`,
        'aria-label': `${c.name}${o ? `, của ${name(o)}` : ''}`, onclick: () => { estSel = estSel === k ? null : k; render(); } },
        c.type === 'land' && h('span', { class: 'band', style: `background:${GROUPS[c.group].color}` }),
        h('span', { class: 'nm' }, c.name),
        c.price && !o && h('span', { class: 'pr' }, String(priceOf(v, k))),
        v.fair?.cell === k && h('span', { class: 'fairtag' }, pic('🎪'), `×${v.fair.mult}`),
        hs > 0 && h('span', { class: 'hs' }, hs === 5 ? pic('🏨') : Array.from({ length: hs }, () => pic('🏠'))),
        o && h('span', { class: 'own', style: `background:${col(o)}` }),
        tokens.length > 0 && h('span', { class: 'tok' }, tokens.map((u) => h('i', { style: `background:${col(u)}`, title: name(u) }))));
    });

    const a = v.auction, d = v.debt, t = v.trade, here = BOARD[v.pos[v.cur]];
    const status = {
      roll: `${you(v.cur)} tới lượt đổ xúc xắc${v.jailed[v.cur] != null ? ' (đang kẹt xe)' : ''}.`,
      buy: `${you(v.cur)} dừng ở ${here.name}, giá ${here.price && priceOf(v, v.pos[v.cur])}.`,
      fair: `${you(v.cur)} ghé chợ quê, đang chọn đất mở hội chợ.`,
      fly: `${you(v.cur)} ở Sân bay nội địa, đang chọn nơi bay tới.`,
      auction: a && `Đấu giá ${BOARD[a.cell].name}: ${a.by ? `${name(a.by)} đang trả ${a.bid}` : 'chưa ai trả'}. Tới lượt ${name(a.active[a.at])}.`,
      trade: t && `${name(t.from)} đề nghị đổi đất với ${name(t.to)}.`,
      debt: d && `${you(d.u)} đang nợ ${d.amount}${d.to === 'bank' ? '' : ` cho ${name(d.to)}`}.`,
      end: `${you(v.cur)} đã đi xong.`,
    }[v.phase];
    const rollNow = !!me?.waiting && v.phase === 'roll', diceKey = JSON.stringify(v.dice ?? null), rolled = diceKey !== tpDice;
    tpDice = diceKey;
    const center = h('div', { class: 'ecenter' },
      h('div', { class: 'tp-title', 'aria-hidden': 'true' }, 'TỶ PHÚ ĐẤT VIỆT'),
      h('div', { class: 'tp-decks', 'aria-hidden': 'true' }, h('span', { class: 'tp-deck v' }, pic('🍀'), h('small', {}, 'Vận may')), h('span', { class: 'tp-deck t' }, pic('📰'), h('small', {}, 'Tin làng'))),
      (pub.opts?.rules?.pot || v.maxRounds < 300) && h('p', { class: 'tp-meta' }, [pub.opts?.rules?.pot && `Quỹ chợ quê: ${v.pot ?? 0}`, v.maxRounds < 300 && `Vòng ${Math.min(v.rounds, v.maxRounds)}/${v.maxRounds}`].filter(Boolean).join(' · ')),
      dice3d(v.dice ?? [0, 0], rollNow, rolled && !!v.dice),
      rollNow && h('p', { class: 'tp-tap' }, 'Chạm xúc xắc để đổ'),
      v.last && h('p', { class: 'tp-note' + (v.last.deck === 'V' ? ' v' : ' t') }, h('strong', {}, v.last.deck === 'V' ? 'Vận may: ' : 'Tin làng: '), v.last.t),
      h('p', { class: 'tp-status' }, status));

    const tradeBtn = isTurn && !v.proposed && h('button', { onclick: () => { tradeDraft = { to: v.seats.find((u) => u !== my && !v.out.includes(u)), give: [], get: [], giveCash: 0, getCash: 0 }; render(); } }, 'Đề nghị đổi đất');
    let actions = [];
    if (me?.waiting) {
      if (v.phase === 'roll') actions = [h('button', { class: 'primary', onclick: () => send({ kind: 'roll' }) }, 'Đổ xúc xắc'),
        v.jailed[my] != null && h('button', { onclick: () => send({ kind: 'payJail' }), disabled: v.cash[my] < 50 }, 'Trả 50 để ra khỏi Kẹt xe'),
        v.jailed[my] != null && v.tickets?.[my] > 0 && h('button', { onclick: () => send({ kind: 'useTicket' }) }, `Dùng vé ra khỏi Kẹt xe (có ${v.tickets[my]})`), tradeBtn];
      if (v.phase === 'fair') actions = [h('p', {}, `Mở hội chợ: tiền thuê nhân ${v.fair ? Math.min(4, v.fair.mult + 0.5) : 2}. Chọn đất:`),
        ...fairChoices(v, my).map((k) => h('button', { onclick: () => send({ kind: 'fair', cell: k }) }, BOARD[k].name))];
      if (v.phase === 'fly') actions = [h('p', {}, 'Chạm vào một ô trên bàn để bay tới. Bay qua Xuất phát vẫn được 200.'),
        estSel != null && estSel !== v.pos[my] && h('button', { class: 'primary', onclick: () => { const c = estSel; estSel = null; send({ kind: 'fly', cell: c }); } }, `Bay tới ${BOARD[estSel].name}`),
        h('button', { onclick: () => send({ kind: 'pass' }) }, 'Ở lại')];
      if (v.phase === 'buy') actions = [h('button', { class: 'primary', disabled: v.cash[my] < priceOf(v, v.pos[my]), onclick: () => send({ kind: 'buy' }) }, `Mua ${here.name} giá ${priceOf(v, v.pos[my])}`),
        h('button', { onclick: () => send({ kind: 'pass' }) }, 'Không mua, cho đấu giá')];
      if (v.phase === 'auction') {
        const min = Math.max(10, a.bid + 10), bidIn = h('input', { type: 'number', min, step: 10, value: Math.min(min, v.cash[my]), inputmode: 'numeric', class: 'num', 'aria-label': 'Số tiền trả' });
        actions = [h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); send({ kind: 'bid', amount: Number(bidIn.value) }); } },
          bidIn, h('button', { class: 'primary', disabled: v.cash[my] < min }, 'Trả giá')), h('button', { onclick: () => send({ kind: 'pass' }) }, 'Bỏ')];
      }
      if (v.phase === 'trade') actions = [h('div', { class: 'box' }, h('p', {}, `${name(t.from)} đưa: ${side(t.give)}.`), h('p', {}, `Đổi lấy của bạn: ${side(t.get)}.`)),
        h('button', { class: 'primary', onclick: () => send({ kind: 'answer', ok: true }) }, 'Đồng ý'), h('button', { onclick: () => send({ kind: 'answer', ok: false }) }, 'Từ chối')];
      if (v.phase === 'debt') actions = [h('p', { class: 'warn' }, `Bạn cần ${d.amount}, đang có ${v.cash[my]}. Chạm vào đất của bạn trên bàn để bán nhà hoặc cầm cố.`),
        h('button', { class: 'primary', disabled: v.cash[my] < d.amount, onclick: () => send({ kind: 'pay' }) }, `Trả ${d.amount}`),
        h('button', { class: 'danger', onclick: () => send({ kind: 'bankrupt' }) }, 'Tuyên bố phá sản')];
      if (v.phase === 'end') actions = [h('button', { class: 'primary', onclick: () => send({ kind: 'endTurn' }) }, 'Kết thúc lượt'), tradeBtn];
    }

    // details and land actions for the tapped cell
    let info = null;
    if (estSel != null) {
      const k = estSel, c = BOARD[k], o = v.owner[k], hs = v.houses[k] || 0, sum = v.dice ? v.dice[0] + v.dice[1] : 7;
      const btn = (label, act, why) => !why && h('button', { onclick: () => send({ ...act, cell: k }) }, label);
      info = h('div', { class: 'box einfo' },
        h('h3', {}, c.type === 'land' && h('span', { class: 'band inline', style: `background:${GROUPS[c.group].color}` }), c.name),
        c.type === 'land' && h('p', { class: 'muted' }, `Vùng ${GROUPS[c.group].name}. Giá ${priceOf(v, k)}${v.hot.includes(k) ? ' (đất giá cao)' : ''}, mỗi nhà ${houseCost(k)}. Thuê gốc ${priceOf(v, k) / 10}.`),
        v.fair?.cell === k && h('p', {}, `Đang có hội chợ, tiền thuê nhân ${v.fair.mult}.`),
        c.type === 'airport' && h('p', { class: 'muted' }, 'Dừng ở đây thì được chọn một ô bất kỳ để bay tới.'),
        c.type === 'free' && h('p', { class: 'muted' }, 'Dừng ở đây thì chọn một mảnh đất của bạn để mở hội chợ.'),
        c.type === 'station' && h('p', { class: 'muted' }, 'Giá 200. Thuê 25, 50, 100, 200 theo số bến của chủ.'),
        c.type === 'util' && h('p', { class: 'muted' }, 'Giá 150. Thuê bằng tổng xúc xắc nhân 4, có cả hai công ty thì nhân 10.'),
        c.tax && h('p', { class: 'muted' }, `Trả ${c.tax} cho ngân hàng.`),
        o && h('p', {}, `Chủ: ${you(o)}${v.mort[k] ? ' (đang cầm cố)' : ''}${hs ? `, ${hs === 5 ? 'khách sạn' : `${hs} nhà`}` : ''}. Thuê bây giờ: ${rentOf(v, k, sum)}.`),
        o === my && canManage && h('div', { class: 'row' },
          btn(`Xây ${hs === 4 ? 'khách sạn' : 'nhà'} (-${houseCost(k)})`, { kind: 'build' }, canBuild(v, my, k)),
          btn(`Bán nhà (+${houseCost(k) / 2})`, { kind: 'sell' }, canSell(v, my, k)),
          btn(`Cầm cố (+${priceOf(v, k) / 2})`, { kind: 'mortgage' }, canMortgage(v, my, k)),
          v.mort[k] && btn(`Chuộc (-${unmortgageCost(v, k)})`, { kind: 'unmortgage' }, v.cash[my] < unmortgageCost(v, k) && 'no')));
    }

    // trade offer form
    let tradeBox = null;
    if (tradeDraft && isTurn && !v.proposed) {
      const td = tradeDraft, others = v.seats.filter((u) => u !== my && !v.out.includes(u));
      const pickList = (cells, key) => cells.length ? h('div', { class: 'picks' }, cells.map((k) => h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: td[key].includes(k), onchange: (e) => { td[key] = e.target.checked ? [...td[key], k] : td[key].filter((x) => x !== k); } }), BOARD[k].name)))
        : h('p', { class: 'muted' }, 'Không có đất đổi được.');
      const cashIn = (key, max) => h('input', { type: 'number', min: 0, max, step: 10, value: td[key], inputmode: 'numeric', class: 'num', onchange: (e) => { td[key] = Math.max(0, Math.min(max, Number(e.target.value) || 0)); } });
      tradeBox = h('div', { class: 'box etrade' },
        h('h3', {}, 'Đề nghị đổi đất'),
        h('label', {}, 'Đổi với', h('select', { onchange: (e) => { td.to = e.target.value; td.get = []; td.getCash = 0; render(); } }, others.map((u) => h('option', { value: u, selected: u === td.to }, name(u))))),
        h('p', {}, h('strong', {}, 'Bạn đưa')), pickList(tradeable(my), 'give'), h('label', {}, 'Thêm tiền', cashIn('giveCash', v.cash[my])),
        h('p', {}, h('strong', {}, `${name(td.to)} đưa`)), pickList(tradeable(td.to), 'get'), h('label', {}, 'Thêm tiền', cashIn('getCash', v.cash[td.to])),
        h('div', { class: 'row' },
          h('button', { class: 'primary', onclick: () => { send({ kind: 'propose', to: td.to, give: { cells: td.give, cash: td.giveCash }, get: { cells: td.get, cash: td.getCash } }); tradeDraft = null; } }, 'Gửi đề nghị'),
          h('button', { onclick: () => { tradeDraft = null; render(); } }, 'Hủy')));
    }

    // zoomed on a phone, keep the board scrolled to your own token when it moves
    const wrap = h('div', { class: `ewrap${estZoom ? ' zoom' : ''}` }, h('div', { class: 'eboard' }, cells, center));
    if (estZoom && v.pos[my] !== estLastPos) {
      estLastPos = v.pos[my];
      queueMicrotask(() => wrap.querySelectorAll('.ec')[v.pos[my]]?.scrollIntoView({ block: 'nearest', inline: 'center' }));
    }
    return [h('div', { class: 'elayout' },
      h('div', {},
        h('button', { class: 'zoom-btn', 'aria-pressed': String(estZoom), onclick: () => { estZoom = !estZoom; estLastPos = null; render(); } }, estZoom ? 'Thu nhỏ bàn' : 'Phóng to bàn'),
        wrap),
      h('div', { class: 'eside' },
        h('div', { class: 'row eacts' }, actions.filter(Boolean)),
        tradeBox,
        info ?? h('p', { class: 'muted' }, 'Chạm vào một ô trên bàn để xem giá, tiền thuê và xây nhà. Ô viền đỏ là đất giá cao.')))];
  }

  // ---------- cờ nhảy ----------
  let hSel = null;
  // turn the star so the viewer's home camp is at the bottom (camp 2, r > 4); one step is 60 degrees
  const rot = ([q, r, s]) => [-r, -s, -q];
  function halma(v, me) {
    const my = ctx.uid, k = v.seats.indexOf(my);
    let turns = 0;
    if (k >= 0) { let p = HPTS[HCAMPS[v.camp[my]][0]]; while (!(p[1] > 4) && turns < 6) { p = rot(p); turns++; } }
    const place = (i) => { let p = HPTS[i]; for (let t = 0; t < turns; t++) p = rot(p); const x = p[0] + p[1] / 2, y = p[1] * 0.866; return `left:${((x + 6.6) / 13.2) * 100}%;top:${((y + 7.5) / 15) * 100}%`; };
    const campOf = HCAMPS.map((c, ci) => v.seats.find((u) => v.camp[u] === ci));
    const mine = me?.waiting && k >= 0;
    const targets = mine && hSel != null ? new Set(halmaReach(v, hSel)) : new Set();
    const holes = HPTS.map((_, i) => {
      const owner = v.at[i], ci = HCAMPS.findIndex((c) => c.includes(i)), campU = ci >= 0 ? campOf[ci] : null;
      const cls = ['hh', owner != null && 'on', hSel === i && 'sel', targets.has(i) && 'tg', (v.last?.from === i || v.last?.to === i) && 'last'].filter(Boolean).join(' ');
      const bg = owner != null ? `--c:${ECOL[owner]}` : campU ? `--camp:${ECOL[v.seats.indexOf(campU)]}` : '';
      return h('button', { class: cls, style: `${place(i)};${bg}`, 'aria-label': owner != null ? `Quân của ${name(v.seats[owner])}` : 'Lỗ trống',
        onclick: () => {
          if (!mine) return;
          if (targets.has(i)) { const from = hSel; hSel = null; return send({ kind: 'move', from, to: i }); }
          hSel = owner === k && hSel !== i ? i : null; render();
        } });
    });
    return [
      h('div', { class: 'hstar' }, holes),
      coach(mine ? (hSel == null ? 'Tới lượt bạn: chạm một bi của bạn (màu bên dưới), rồi chạm lỗ sáng xanh để đi.' : 'Chạm lỗ sáng xanh để đi, hoặc chạm bi khác.') : `Chờ ${name(v.turn)} đi...`, !!mine),
      k >= 0 && h('p', { class: 'muted center' }, 'Bi của bạn: ', h('i', { class: 'hball', style: `--c:${ECOL[k]}` }), ` Đưa hết sang cánh sao đối diện. Đã đi ${v.turns[my]} lượt. Sau 30 lượt phải rời hết cánh nhà.`),
    ];
  }

  // ---------- mạt chược ----------
  const WINDS = ['Đông', 'Nam', 'Tây', 'Bắc'];
  const mjFace = (k) => mjSuit(k) ? [String((k % 9) + 1), ['Vạn', 'Đồng', 'Sách'][Math.floor(k / 9)]] : k < 31 ? [WINDS[k - 27], 'gió'] : k < 34 ? [['Trung', 'Phát', 'Bạch'][k - 31], 'rồng'] : [k < 38 ? 'Hoa' : 'Mùa', String(((k - 34) % 4) + 1)];
  const mjCls = (k) => (mjSuit(k) ? `s${Math.floor(k / 9)}` : k < 31 ? 'wind' : k < 34 ? `dr${k - 31}` : 'flower');
  // The face as printed on real tiles: 萬 characters, circles, bamboo sticks, wind and dragon characters, flowers.
  const CN = '一二三四五六七八九';
  const mjArt = (k) => {
    if (mjSuit(k)) {
      const n = (k % 9) + 1, s = Math.floor(k / 9);
      if (s === 0) return [h('b', { class: 'cn' }, CN[n - 1]), h('b', { class: 'wan' }, '萬')];
      return [h('span', { class: `pips n${n}` }, Array.from({ length: n }, () => h('i', {})))];
    }
    if (k < 31) return [h('b', { class: 'big' }, '東南西北'[k - 27])];
    if (k < 34) return [h('b', { class: 'big' }, '中發　'[k - 31])];
    return [h('b', { class: 'big' }, pic(k < 38 ? '🌸' : '🍂'))];
  };
  const tileEl = (k, extra = {}) => { const [a, b] = mjFace(k); return h(extra.onclick ? 'button' : 'span', { class: `mj ${mjCls(k)}${extra.cls ?? ''}`, 'aria-label': mjName(k), title: `${a} ${b}`, ...extra, cls: null }, ...mjArt(k), h('small', { class: 'idx' }, mjSuit(k) ? a : a.slice(0, 4))); };
  const meldEl = (m) => h('span', { class: 'meld' + (m.open ? '' : ' closed') }, m.tiles.map((k) => tileEl(k, { cls: ' sm' })));
  let mSel = null;
  function mahjong(v, me) {
    const mine = v.hand != null, my = me?.waiting;
    const others = v.seats.filter((u) => u !== ctx.uid);
    const seatBox = (u) => h('div', { class: 'mjseat' + (v.turn === u && v.phase === 'discard' ? ' turn' : '') },
      h('div', { class: 'muted' }, `${you(u)} · gió ${WINDS[v.seatWinds[u]]}${v.dealer === u ? ' · nhà cái' : ''} · ${v.counts[u]} quân`),
      h('div', { class: 'mjrow' }, v.melds[u].map(meldEl), v.flowers[u].map((k) => tileEl(k, { cls: ' sm' }))),
      h('div', { class: 'mjrow pond' }, v.discards[u].map((k) => tileEl(k, { cls: ' xs' }))));
    const c = v.claim;
    const claimBar = c && c.mine && !c.answered && h('div', { class: 'box' },
      h('p', { class: 'center' }, `${you(c.from)} đánh `, tileEl(c.tile, { cls: ' sm' })),
      h('div', { class: 'row center wrap' },
        c.mine.includes('win') && h('button', { class: 'primary', onclick: () => send({ kind: 'win' }) }, 'Ù'),
        c.mine.includes('pung') && h('button', { onclick: () => send({ kind: 'pung' }) }, 'Phỗng'),
        c.mine.includes('kong') && h('button', { onclick: () => send({ kind: 'kong' }) }, 'Kháng'),
        (c.chows ?? []).map((use) => h('button', { onclick: () => send({ kind: 'chow', use }) }, 'Ăn ', ...[...use, c.tile].sort((a, b) => a - b).map((k) => tileEl(k, { cls: ' xs' })))),
        h('button', { onclick: () => send({ kind: 'pass' }) }, 'Bỏ qua')));
    const discard = my && v.phase === 'discard';
    const l = v.last;
    return [
      h('p', { class: 'muted center' }, `Ván ${v.handNo + 1}/${v.hands} · gió vòng ${WINDS[v.roundWind]} · còn ${v.wall} quân`),
      l && h('p', { class: 'muted center' }, l.winner ? `Ván trước: ${you(l.winner)} ${l.payer ? `ù quân của ${you(l.payer)}` : 'tự bốc ù'} (${l.notes.join(', ')}).` : 'Ván trước hòa.'),
      h('div', { class: 'mjseats' }, others.map(seatBox)),
      claimBar,
      mine && h('div', { class: 'mjseat me' },
        h('div', { class: 'muted' }, `Bạn · gió ${WINDS[v.seatWinds[ctx.uid]]}${v.dealer === ctx.uid ? ' · nhà cái' : ''}`),
        h('div', { class: 'mjrow' }, v.melds[ctx.uid].map(meldEl), v.flowers[ctx.uid].map((k) => tileEl(k, { cls: ' sm' }))),
        h('div', { class: 'mjrow pond' }, v.discards[ctx.uid].map((k) => tileEl(k, { cls: ' xs' }))),
        h('div', { class: 'mjhand' }, v.hand.map((k, i) => tileEl(k, {
          cls: (mSel === i ? ' sel' : '') + (k === v.drawn && v.hand.indexOf(k) === i ? ' new' : ''),
          onclick: () => { if (!discard) return; if (mSel === i) { mSel = null; send({ kind: 'discard', tile: k }); } else { mSel = i; render(); } },
        }))),
        coach(discard ? (v.canTsumo ? 'Bạn ù được! Bấm Ù, hoặc đánh một quân để chơi tiếp.' : mSel == null ? 'Tới lượt bạn: chạm một quân để chọn, chạm lần nữa để đánh ra.' : 'Chạm lại quân đang nhô lên để đánh, hoặc chạm quân khác.') : claimBar ? 'Có quân vừa đánh ra: chọn Ăn, Phỗng, Kháng, Ù hoặc Bỏ qua.' : 'Chờ người khác đánh...', discard || !!claimBar),
        discard && h('div', { class: 'row center wrap' },
          v.canTsumo && h('button', { class: 'primary', onclick: () => send({ kind: 'tsumo' }) }, 'Ù (tự bốc)'),
          v.kongs.map((k) => h('button', { onclick: () => send({ kind: 'kong', tile: k }) }, 'Kháng ', tileEl(k, { cls: ' xs' }))))),
    ];
  }

  // ---------- lô tô ----------
  let spoken = -1;
  const say = (n) => {
    if (isMuted() || !window.speechSynthesis) return;
    const voice = speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith('vi'));
    if (!voice) return; // no Vietnamese voice: stay silent rather than read the number in English
    const u = new SpeechSynthesisUtterance(`Số ${n}`); u.voice = voice; u.lang = voice.lang;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  };
  function loto(v, me) {
    if (spoken < 0) spoken = v.calls.length;
    else if (v.calls.length > spoken) { spoken = v.calls.length; say(v.calls.at(-1)); }
    const cur = v.calls.at(-1), marks = new Set(v.marks), called = new Set(v.calls), won = v.winners.includes(ctx.uid);
    const card = (cd, ci) => h('div', { class: 'lt-sheet', 'aria-label': `Tờ ${ci + 1}` }, cd.flat().map((n) => {
      if (!n) return h('span', { class: 'lx blank' });
      const on = marks.has(n);
      if (v.auto || !me) return h('span', { class: 'lx' + (on ? ' on' : '') }, String(n));
      return h('button', { class: 'lx' + (on ? ' on' : '') + (called.has(n) && !on ? ' hint' : ''), 'aria-pressed': String(on),
        onclick: () => (called.has(n) ? send({ kind: 'mark', n }) : toast('Số này chưa được xướng')) }, String(n));
    }));
    return [
      h('div', { class: 'lcall', 'aria-live': 'polite' }, cur ? String(cur) : '…'),
      h('p', { class: 'muted center' }, `Đã xướng ${v.calls.length}/90: ${v.calls.slice(-8).reverse().join(', ')}`),
      v.winners.length > 0 && h('p', { class: 'center' }, `Kinh: ${v.winners.map(you).join(', ')}`),
      ...(v.cards ?? []).map(card),
      v.cards && !v.auto && !won && h('button', { class: 'primary big', disabled: v.locked, onclick: () => send({ kind: 'kinh' }) }, v.locked ? 'Kinh sai, chờ số sau' : 'Kinh!'),
    ];
  }

  // ---------- đập nhanh ----------
  let slapSeen = {};
  function slap(v, me) {
    const [under, top] = [v.mid.at(-2), v.mid.at(-1)];
    if (slapSeen.flips !== v.flips) slapSeen = { flips: v.flips, at: performance.now() };
    // DN4: nobody reads a new card within a quarter second, so such a tap was meant for the card before.
    const hit = () => { const late = performance.now() - slapSeen.at < 250; if (late) root.querySelector('.slapsay').textContent = 'Chậm một nhịp, không bị phạt.'; send({ kind: 'slap', at: v.flips - (late ? 1 : 0) }); };
    const card = (c, label) => h('figure', { class: 'slapcard' }, h('span', { class: 'scard' + (c ? '' : ' none'), 'aria-label': c ? `${label}: ${c}` : `${label}: chưa có` }, c && pic(c)), h('figcaption', {}, label));
    return [
      h('div', { class: 'slapmid' + (v.last ? (v.last.ok ? ' won' : ' miss') : '') },
        card(under, 'Lá trước'), card(top, 'Lá mới')),
      h('p', { class: 'center slapsay' }, v.last ? `${you(v.last.u)} đập ${v.last.ok ? 'đúng' : 'sai'}: ${v.last.why}.` : `Chồng giữa ${v.midCount} lá`),
      me && h('button', { class: 'primary slapbtn', onpointerdown: hit, onclick: (e) => { if (!e.detail) hit(); } }, 'ĐẬP!'),
    ];
  }

  // ---------- tìm hình chung ----------
  const SIZES = [2.1, 1.5, 2.5, 1.7, 1.4, 2.3, 1.6, 1.9];
  const spotCard = (syms, onTap, cls, label) => h('div', { class: 'spotcard ' + cls, 'aria-label': label }, syms.map((s, k) =>
    h(onTap ? 'button' : 'span', { class: 'sym', style: `font-size:${SIZES[k]}rem;transform:rotate(${(k * 47) % 360}deg)`, 'aria-label': SPOT[s], onclick: onTap && (() => onTap(s)) }, pic(SPOT[s]))));
  function spot(v, me) {
    const tap = me && !v.locked && v.mid ? (s) => send({ kind: 'tap', sym: s, at: v.at }) : null;
    return [
      h('p', { class: 'muted center' }, `${v.reverse ? `Chồng của bạn còn ${v.scores?.[ctx.uid] ?? 0} lá` : `Còn ${v.left} lá`}${v.last?.ok ? `. ${you(v.last.u)} vừa tìm ra ` : ''}`, v.last?.ok && pic(SPOT[v.last.sym])),
      v.mid && spotCard(v.mid, tap, 'mid', 'Lá giữa'),
      v.mine && spotCard(v.mine, tap, 'mine', 'Lá của bạn'),
      v.locked && h('p', { class: 'warn center' }, 'Chạm sai, chờ lá sau nhé.'),
      me && !v.locked && h('p', { class: 'muted center' }, 'Chạm vào hình có ở cả hai lá.'),
    ];
  }

  // ---------- đào vàng ----------
  const ACT = { break: ['⛏️', 'Gãy cuốc'], fix: ['🔧', 'Sửa cuốc'], peek: ['🔦', 'Đèn soi'], collapse: ['💣', 'Sập hầm'] };
  const tunnel = (cell) => h('span', { class: 'tun' + (cell.dead ? ' dead' : '') }, ['n', 'e', 's', 'w'].map((d, k) => cell.s[k] === '1' && h('i', { class: d })), h('b'));
  let gSel = null, gFlip = false;
  function gold(v, me) {
    const hand = v.hand, my = me?.waiting, card = my && gSel != null ? hand[gSel] : null;
    const flipS = (s) => s[2] + s[3] + s[0] + s[1];
    const spots = card?.t === 'path' && !v.broken[ctx.uid] ? goldPlaces(v, card).filter((p) => p.flip === gFlip || (!p.flip && flipS(card.s) === card.s)) : [];
    const done = (act) => { gSel = null; gFlip = false; send(act); };
    const cells = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const cell = v.board[r * 9 + c], gi = GOLD_GOALS.findIndex(([a, b]) => a === r && b === c);
      const spotHere = spots.find((p) => p.r === r && p.c === c);
      const peek = gi >= 0 && v.peeks.find((p) => p.goal === gi);
      let body = cell ? (cell.start ? h('span', { class: 'gstart' }, pic('🚪')) : cell.goal ? h('span', { class: 'ggoal ' + (cell.gold ? 'gold' : 'rock') }, pic(cell.gold ? '💰' : '🪨')) : tunnel(cell))
        : gi >= 0 ? h('span', { class: 'ggoal hid' + (peek ? (peek.gold ? ' gold' : ' rock') : '') }, pic(peek ? (peek.gold ? '💰' : '🪨') : '❓')) : null;
      if (spotHere) body = tunnel({ s: gFlip ? flipS(card.s) : card.s, dead: card.dead });
      const pick = spotHere ? () => done({ kind: 'path', i: gSel, r, c, flip: gFlip })
        : card?.t === 'collapse' && cell && !cell.start && !cell.goal ? () => done({ kind: 'collapse', i: gSel, r, c })
          : card?.t === 'peek' && gi >= 0 && !v.revealed[gi] ? () => done({ kind: 'peek', i: gSel, goal: gi }) : null;
      cells.push(h(pick ? 'button' : 'span', { class: 'gc' + (pick ? ' can' : '') + (spotHere ? ' ghost' : ''), onclick: pick, 'aria-label': pick ? 'Chọn ô này' : null }, body));
    }
    const res = v.result;
    return [
      h('p', { class: 'center' }, `Vòng ${v.round}/3 · còn ${v.deck} lá để bốc`),
      v.role && h('p', { class: 'center role-' + v.role }, v.role === 'bad' ? 'Bạn là kẻ phá ngầm. Đừng để ai tới vàng.' : 'Bạn là thợ đào. Nối đường tới vàng.'),
      res && res.round === v.round - 1 && h('p', { class: 'muted center' }, `Vòng ${res.round}: ${res.minersWin ? 'thợ đào thắng' : 'kẻ phá ngầm thắng'}. Kẻ phá ngầm là ${Object.entries(res.roles).filter(([, x]) => x === 'bad').map(([u]) => you(u)).join(', ')}.`),
      h('div', { class: 'gboard' }, cells),
      card?.t === 'path' && v.broken[ctx.uid] && h('p', { class: 'warn center' }, 'Cuốc của bạn đang gãy, chưa đào được.'),
      card?.t === 'path' && !v.broken[ctx.uid] && h('div', { class: 'row center wrap' }, h('button', { onclick: () => { gFlip = !gFlip; render(); } }, 'Xoay lá'), h('span', { class: 'muted' }, spots.length ? 'Chạm ô sáng để đặt.' : 'Không có chỗ đặt lá này.')),
      (card?.t === 'break' || card?.t === 'fix') && h('div', { class: 'row center wrap' }, v.seats.filter((u) => (card.t === 'break' ? !v.broken[u] && u !== ctx.uid : v.broken[u]))
        .map((u) => h('button', { onclick: () => done({ kind: card.t, i: gSel, target: u }) }, pic(ACT[card.t][0]), ` ${you(u)}`))),
      card?.t === 'peek' && h('p', { class: 'muted center' }, 'Chạm một ô ❓ để soi.'),
      card?.t === 'collapse' && h('p', { class: 'muted center' }, 'Chạm một đoạn hầm để làm sập.'),
      hand && h('div', { class: 'ghand' }, hand.map((c, i) => h('button', { class: 'gcard' + (gSel === i ? ' sel' : ''), disabled: !my, onclick: () => { gSel = gSel === i ? null : i; gFlip = false; render(); } },
        c.t === 'path' ? tunnel(c) : h('span', { class: 'gact' }, pic(ACT[c.t][0])), h('small', {}, c.t === 'path' ? (c.dead ? 'Cụt' : 'Đường hầm') : ACT[c.t][1])))),
      card && h('button', { onclick: () => done({ kind: 'discard', i: gSel }) }, 'Bỏ lá này'),
      my && !card && h('p', { class: 'muted center' }, 'Chọn một lá trên tay.'),
    ];
  }

  // ---------- đoán chữ ----------
  function quiz(v, me) {
    if (!v.q) return [];
    const l = v.last;
    return [
      h('p', { class: 'muted' }, `Câu ${v.at + 1}/${v.total}. Đã trả lời ${v.answered.length}/${pub.seats.length}.`),
      h('div', { class: 'box center' }, h('h2', { class: 'bigq' }, v.q.q)),
      h('div', { class: 'answers' }, v.q.a.map((a, i) => h('button', { class: 'ans' + (v.mine === i ? ' on' : ''), disabled: !me?.waiting, onclick: () => send({ kind: 'answer', i }) },
        h('b', { 'aria-hidden': 'true' }, 'ABCD'[i]), a))),
      me && v.mine != null && h('p', { class: 'muted' }, 'Đã chốt. Chờ mọi người.'),
      l && h('p', { class: 'muted' }, `Câu trước: ${l.q} Đáp án: ${l.a[l.ok]}.${l.first ? ` Đúng nhanh nhất: ${you(l.first)}.` : ' Không ai đúng.'}`),
    ];
  }

  let slide = 50;
  function wave(v, me) {
    if (!v.pair) return [];
    const isGiver = v.giver === ctx.uid, l = v.last;
    const scale = (marks) => h('div', { class: 'scale' }, h('span', { class: 'end l' }, v.pair[0]), h('span', { class: 'end r' }, v.pair[1]),
      marks.map(([x, t, cls]) => h('span', { class: `mark ${cls}`, style: `left:${x}%`, title: t }, t)));
    const marks = [];
    if (v.target != null) marks.push([v.target, 'Đích', 'target']);
    if (me?.waiting && v.phase === 'guess') marks.push([slide, 'Bạn', 'me']);
    return [
      h('p', { class: 'muted' }, `Lượt ${v.round + 1}/${v.total}. Người gợi ý: ${you(v.giver)}.`),
      v.clue && h('div', { class: 'box center' }, h('p', { class: 'muted' }, 'Gợi ý'), h('h2', { class: 'bigq' }, v.clue)),
      scale(marks),
      isGiver && v.phase === 'clue' && h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); const c = e.target.elements.clue.value.trim(); if (c) send({ kind: 'clue', clue: c }); } },
        h('input', { name: 'clue', maxlength: 40, placeholder: 'Một từ hay một câu ngắn chỉ tới chỗ Đích', 'aria-label': 'Gợi ý', autocomplete: 'off' }), h('button', { class: 'primary' }, 'Gửi gợi ý')),
      !isGiver && v.phase === 'clue' && h('p', { class: 'muted' }, `Chờ ${name(v.giver)} nghĩ gợi ý.`),
      me?.waiting && v.phase === 'guess' && h('div', { class: 'box' },
        h('input', { type: 'range', min: 0, max: 100, value: slide, 'aria-label': 'Vị trí bạn đoán', class: 'wide', oninput: (e) => { slide = Number(e.target.value); const m = root.querySelector('.mark.me'); if (m) m.style.left = `${slide}%`; } }),
        h('button', { class: 'primary', onclick: () => send({ kind: 'guess', x: slide }) }, 'Chốt vị trí')),
      v.phase === 'guess' && !me?.waiting && h('p', { class: 'muted' }, `Đã chốt ${v.guessed.length}/${pub.seats.length - 1}.`),
      l && h('div', { class: 'box' }, h('p', { class: 'muted' }, `Lượt trước (${l.pair[0]} - ${l.pair[1]}), gợi ý "${l.clue}": đích ở ${l.target}.`),
        Object.entries(l.pts).map(([u, p]) => h('div', { class: 'row' }, h('strong', {}, name(u)), h('span', { class: 'muted' }, u === l.giver ? 'người gợi ý' : l.guesses[u] == null ? 'không đoán' : `đoán ${l.guesses[u]}`), h('span', {}, `+${p}`)))),
    ];
  }

  function codes(v, me) {
    const myTeam = v.team[ctx.uid], isCap = v.captain.includes(ctx.uid), cur = v.turn, capNow = v.captain[cur];
    const canPick = me?.waiting && v.phase === 'guess';
    const COLOR = { 0: 'red', 1: 'blue', n: 'neutral', x: 'bomb' };
    return [
      h('p', {}, h('strong', { class: `team t${cur}` }, `Lượt đội ${TEAMS[cur]}`), ` · Đỏ còn ${v.remaining[0]}, Xanh còn ${v.remaining[1]}`,
        myTeam != null && h('span', { class: 'muted' }, ` · Bạn ở đội ${TEAMS[myTeam]}${isCap ? ', là đội trưởng' : ''}`)),
      v.clue && h('div', { class: 'box center' }, h('p', { class: 'muted' }, 'Gợi ý'), h('h2', { class: 'bigq' }, `${v.clue.word} · ${v.clue.n}`), h('p', { class: 'muted' }, `Còn ${v.left} lần chọn`)),
      me?.waiting && v.phase === 'clue' && h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); const f = e.target.elements; const w = f.word.value.trim(); if (w) send({ kind: 'clue', word: w, n: Number(f.n.value) }); } },
        h('input', { name: 'word', maxlength: 24, placeholder: 'Một từ gợi ý', 'aria-label': 'Từ gợi ý', autocomplete: 'off' }),
        h('select', { name: 'n', 'aria-label': 'Số chữ liên quan' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((x) => h('option', { value: x }, String(x)))),
        h('button', { class: 'primary' }, 'Gửi')),
      !me?.waiting && v.phase === 'clue' && h('p', { class: 'muted' }, `Chờ đội trưởng ${name(capNow)} gợi ý.`),
      isCap && h('p', { class: 'muted' }, 'Bạn thấy màu của mọi chữ. Đừng để người khác nhìn màn hình.'),
      h('div', { class: 'cgrid' }, v.words.map((w, i) => {
        const c = v.shown[i];
        return h('button', { class: `cw ${c != null ? COLOR[c] : ''}${v.open[i] ? ' open' : ''}`, disabled: !canPick || v.open[i], onclick: () => send({ kind: 'pick', i }) }, w);
      })),
      canPick && v.left <= v.clue.n && h('button', { onclick: () => send({ kind: 'stop' }) }, 'Dừng đoán'),
    ];
  }

  // Vẽ đoán: one canvas kept across renders so a stroke in progress survives updates from others.
  const canvas = h('canvas', { class: 'pad', width: 800, height: 600, 'aria-label': 'Khung vẽ' });
  let pen = { c: 0, w: 4 }, cur = null, pending = [], shownStrokes = 0, drawView = null;
  // kept across renders too, so a half-typed guess survives a new stroke from the drawer
  const guessIn = h('input', { name: 'g', maxlength: 40, placeholder: 'Gõ từ bạn đoán rồi bấm Enter', 'aria-label': 'Từ bạn đoán', autocomplete: 'off' });
  const toPt = (e) => { const r = canvas.getBoundingClientRect(); return [Math.round(Math.min(1000, Math.max(0, ((e.clientX - r.left) / r.width) * 1000))), Math.round(Math.min(1000, Math.max(0, ((e.clientY - r.top) / r.height) * 1000)))]; };
  function paint() {
    const x = canvas.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 600);
    x.lineCap = x.lineJoin = 'round';
    for (const s of [...(drawView?.strokes ?? []), ...pending, ...(cur ? [cur] : [])]) {
      x.strokeStyle = COLORS[s.c]; x.lineWidth = s.w; x.beginPath();
      s.pts.forEach(([px, py], k) => (k ? x.lineTo : x.moveTo).call(x, px * 0.8, py * 0.6));
      if (s.pts.length === 1) x.lineTo(s.pts[0][0] * 0.8 + 0.1, s.pts[0][1] * 0.6);
      x.stroke();
    }
  }
  const move = (e) => { if (!cur) return; const p = toPt(e), q = cur.pts[cur.pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 6 && cur.pts.length < MAX_POINTS) { cur.pts.push(p); paint(); } };
  const up = () => { if (!cur) return; const s = cur; cur = null; pending.push(s); send({ kind: 'stroke', ...s }); removeEventListener('pointermove', move); removeEventListener('pointerup', up); paint(); };
  canvas.addEventListener('pointerdown', (e) => {
    if (!drawView || drawView.drawer !== ctx.uid) return;
    e.preventDefault();
    cur = { c: pen.c, w: pen.w, pts: [toPt(e)] };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
    paint();
  });
  function draw(v, me) {
    drawView = v;
    if ((v.strokes?.length ?? 0) !== shownStrokes) { pending = pending.slice(Math.max(0, v.strokes.length - shownStrokes)); shownStrokes = v.strokes.length; }
    if (!v.strokes?.length && !cur) pending = [];
    const hadFocus = document.activeElement === guessIn;
    queueMicrotask(() => { paint(); if (hadFocus && guessIn.isConnected) guessIn.focus(); });
    if (v.drawer == null) return [];
    const isDrawer = v.drawer === ctx.uid, l = v.last;
    const blanks = v.hint ? v.hint.split(' ').map((n) => '_ '.repeat(Number(n)).trim()).join('   ') : '';
    return [
      h('p', { class: 'muted' }, `Lượt ${v.round + 1}/${v.total}. ${you(v.drawer)} đang vẽ.`),
      isDrawer ? h('div', { class: 'box center' }, h('p', { class: 'muted' }, 'Vẽ từ này, không viết chữ'), h('h2', { class: 'bigq' }, v.word))
        : h('p', { class: 'hint', 'aria-label': `Từ có ${v.hint} chữ cái` }, v.word ? `Bạn đoán đúng: ${v.word}` : blanks),
      padBox(canvas),
      isDrawer && h('div', { class: 'row tools' },
        COLORS.map((c, i) => h('button', { class: 'swatch' + (pen.c === i ? ' on' : ''), style: `background:${c}`, 'aria-label': i === 6 ? 'Tẩy (màu trắng)' : `Màu ${i + 1}`, onclick: () => { pen.c = i; render(); } })),
        [4, 10, 24].map((w) => h('button', { class: 'chip-btn' + (pen.w === w ? ' on' : ''), onclick: () => { pen.w = w; render(); } }, w === 4 ? 'Nét mảnh' : w === 10 ? 'Nét vừa' : 'Nét to'))),
      isDrawer && h('div', { class: 'row' }, h('button', { onclick: () => send({ kind: 'undo' }) }, 'Xóa nét cuối'), h('button', { onclick: () => send({ kind: 'clear' }) }, 'Xóa hết'),
        !v.swapped && !v.strokes.length && h('button', { onclick: () => send({ kind: 'swap' }) }, 'Đổi từ'), h('button', { class: 'link', onclick: () => send({ kind: 'skip' }) }, 'Bỏ lượt vẽ')),
      !isDrawer && me?.waiting && h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); const t = guessIn.value.trim(); if (t) { send({ kind: 'guess', text: t }); guessIn.value = ''; } } },
        guessIn, h('button', { class: 'primary' }, 'Đoán')),
      v.misses.length > 0 && h('p', { class: 'muted' }, `Đoán sai: ${v.misses.map((m) => `${name(m.u)} "${m.text}"`).join(', ')}`),
      l && h('p', { class: 'muted' }, `Lượt trước: ${name(l.drawer)} vẽ "${l.word}", ${l.got.length} người đoán đúng.`),
    ];
  }
  // One line telling the player what their turn is, for games whose screens do not already say it in a coach line.
  const TURN_TIP = {
    guess: 'Gõ một số nằm trong khoảng đang hiện rồi bấm Đoán.',
    memory: 'Lật hai ô. Hai hình giống nhau thì được giữ và lật tiếp.',
    oldmaid: 'Chạm một lá úp của người bên cạnh để rút. Có đôi thì tự hạ.',
    gofish: 'Chọn một người và hỏi một số mà bạn đang có trên tay.',
    bomb: 'Bom đang ở tay bạn: nói một từ đúng yêu cầu rồi chuyền đi thật nhanh.',
    whomost: 'Chạm người hợp với câu hỏi nhất.',
    twotruths: (v) => (v.phase === 'write' ? 'Viết hai câu thật và một câu giả về bạn.' : 'Chạm câu bạn nghĩ là câu giả.'),
    truthdare: 'Làm theo khung bên dưới.',
    faces: (v) => ({ hide: 'Chọn người bí mật của bạn. Bên kia không thấy.', answer: 'Trả lời câu hỏi theo người bí mật của bạn.', fold: 'Chạm những người không khớp để úp xuống, rồi bấm Xong lượt.', last: 'Bên kia đã đoán đúng. Bạn còn một lượt đoán cuối, đúng thì hòa.' })[v.phase] ?? (v.mode === 'free' ? 'Gõ một câu hỏi về đặc điểm, hoặc chạm một người để đoán.' : 'Chọn một đặc điểm để hỏi, hoặc chạm một người để đoán.'),
    ships: (v) => (v.phase === 'place' ? 'Kéo tàu tới chỗ bạn muốn. Chạm vào tàu để xoay. Ưng rồi thì bấm Sẵn sàng.' : v.salvo ? `Bắn loạt: chạm ${v.shotsLeft} ô trên biển đối thủ, mỗi ô một phát.` : 'Chạm một ô trên biển đối thủ để bắn.'),
    liardice: 'Cược cao hơn người trước, hoặc bắt người trước nói dối.',
    bluffpoker: 'Hô một tay poker cao hơn tay trước, hoặc bắt người vừa hô.',
    ice: 'Chạm một ô băng để gõ vỡ. Tránh để chim cánh cụt rơi.',
    tower: 'Chạm một thanh gỗ để rút. Thanh mờ là thanh không được rút.',
    croc: 'Chạm một răng để ấn.',
    pirate: 'Chạm một lỗ để cắm kiếm.',
    greed: (v) => (v.phase === 'target' ? 'Chọn người phải nhận lá vừa rút.' : 'Rút thêm nếu dám, hoặc dừng để giữ điểm vòng này.'),
    gunpoker: (v) => (v.phase === 'draw' ? 'Chạm các lá muốn đổi rồi bấm Đổi, hoặc giữ nguyên.' : 'Theo mức đạn hiện tại, tố lên, hoặc bỏ bài.'),
    roles: (v) => ({ act: 'Bấm một việc trong khung vàng bên dưới. Được nói dối mình là vai nào cũng được.', react: 'Để yên, bắt người vừa nói, hoặc chặn nếu được.', blockReact: 'Để yên hoặc bắt người vừa chặn.', lose: 'Chạm một lá của bạn để mất.', swap: 'Chọn các lá muốn giữ.' })[v.phase] ?? 'Làm theo khung bên dưới.',
    bluffdeck: (v) => (v.must ? 'Không ai còn bài, bạn phải bắt.' : 'Chạm 1-3 lá để úp và nói là lá bàn, hoặc bắt người vừa úp.'),
    gold: 'Đặt một lá đường hầm, đánh lá dụng cụ, soi ô đích, hoặc bỏ một lá.',
    dots: 'Chạm một đoạn giữa hai chấm để nối. Khép được ô vuông thì đi tiếp.',
    quiz: 'Chọn đáp án đúng thật nhanh.',
    jumble: 'Chạm các ô theo đúng thứ tự để xếp lại.',
    songs: (v) => (v.q ? 'Nghe nhạc rồi gõ câu bạn đoán.' : 'Bạn làm DJ: chọn bài, gõ đáp án rồi bấm Ra đề.'),
    witness: null, relay: null, forge: null, fakeart: null, champ: null, // these screens have their own coach line
    rebus: 'Các hình này là câu tục ngữ, thành ngữ hay ca dao nào?',
    loto: (v) => (v.auto ? 'Máy tự dò số cho bạn. Ngồi nghe xướng và chờ kinh.' : 'Nghe số được xướng, chạm số đó trên tờ dò. Đủ một hàng ngang thì bấm Kinh!'),
    slap: (v) => `Bấm ĐẬP! khi lá mới là bàn tay, hoặc hai lá giống nhau${v.ten ? ', hoặc hai lá cộng lại bằng 10' : ''}. Không có lượt, ai nhanh thì được.`,
    spot: (v) => (v.reverse ? 'Không có lượt: tìm hình chung giữa lá giữa và lá trên chồng của bạn, chạm trước thì bỏ được lá đó. Hết chồng trước thì thắng.' : 'Không có lượt: tìm hình có ở cả lá giữa và lá của bạn, chạm vào thật nhanh.'),
    wave: 'Làm theo khung bên dưới.',
    codes: 'Làm theo khung bên dưới.',
    draw: 'Làm theo khung bên dưới: vẽ từ được giao, hoặc gõ từ bạn đoán.',
  };
  const { screens: BAR, show: bar } = barScreens({ you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid, die: DIEFACE, done: () => { oaqTell(); render(); } });
  const greed = greedScreen({ you, send: (a) => send(a), uid: ctx.uid });
  const tusac = tusacScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const tamcuc = tamcucScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const xqmahjong = xqmahjongScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const casefile = caseScreen({ you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const ships = shipsScreen({ you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid, seats: () => pub.seats });
  const faces = facesScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid, round: () => pub.round });
  const padCtx = (kind) => ({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid, round: () => pub.round, left: () => (pub?.kind === kind && pub.phase === 'play' && pub.endsAt ? pub.endsAt - roomNow() : null) });
  const relayUi = relayScreen(padCtx('relay')), forgeUi = forgeScreen(padCtx('forge')), forgeTlUi = tienlenScreen(padCtx('forge')), fakeartUi = fakeartScreen(padCtx('fakeart')), champ = champScreen(padCtx('champ'));
  const forge = (v, _me, over) => (v.tl ? forgeTlUi : forgeUi)(v, over), fakeart = (v, _me, over) => fakeartUi(v, over);
  const relay = (v, me, over) => relayUi(v, me, over, ctx.isHost);
  const witness = witnessScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid, round: () => pub.round });
  const west = westScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const WORDS = wordScreens({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid, round: () => pub.round });
  const songs = songScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid, round: () => pub.round });
  const island = islandScreen({ you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const conquest = conquestScreen({ you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const land = landScreen({ you, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const split = () => ctx.isHost && !!pub?.seats?.includes(DUO), near = (u) => u === DUO && split();
  const wall = wallScreen({ you, name, uid: ctx.uid, timer, send: (a) => { if (mine?.round === pub.round) send(a); }, rerender: () => render(), side: () => (split() ? 'left' : null), near });
  const arcadeUi = arcadeScreen({ you, name, uid: ctx.uid, send: (a) => { if (mine?.round === pub.round) send(a); }, rerender: () => render(), key: () => (split() ? ['KeyA', 'Phím A'] : null), near });
  const second = { you: name, name, uid: DUO, send: (a) => net.set(`${base}/inbox/${DUO}`, JSON.stringify({ round: pub.round, n: Date.now(), act: a })), rerender: () => render(), near: () => true };
  const wall2 = wallScreen({ ...second, timer: timer2, side: () => 'right' }), arcade2 = arcadeScreen({ ...second, key: () => ['KeyL', 'Phím L'] });
  let table = null; // the two halves of a shared screen
  function drawBoth(log) {
    if (table?.parentNode !== root) {
      const half = (who) => h('section', {}, h('h3', {}, who), h('div', {}));
      show(root, table = h('div', { class: 'duo' }, half('Bên trái: Bạn'), half('Bên phải: Người thứ hai')));
    }
    const [a, b] = [...table.children].map((x) => x.lastChild);
    LIVE[pub.kind].draw(a, pub, log);
    (pub.kind === 'wall' ? wall2 : arcade2).draw(b, pub, null);
  }
  const tenzi = tenziScreen({ you, uid: ctx.uid, send: (a) => { if (mine?.round === pub.round) send(a); } });
  const tayBox = { you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid }, TAY = { ...tayScreens(tayBox), ...tay2Screens(tayBox) };
  const BONES = bonesScreens({ you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const DICE = diceScreens({ you, name, send: (a) => send(a), render: () => render(), uid: ctx.uid });
  const LIVE = { wall, tenzi, stack: arcadeUi, dash: arcadeUi, hop: arcadeUi }; // each device runs its own game and draws it by itself
  const TOYS = toyScreens({ you, send: (a) => send(a), render: () => render() });
  const RENDER = { ...TAY, ...BONES, ...DICE, faces, songs, conquest, island, land, ...BAR, ...TOYS, ...WORDS, witness, relay, forge, fakeart, champ, greed, tusac, tamcuc, xqmahjong, west, case: casefile, guess, memory, oldmaid, gofish, bomb, whomost, twotruths, truthdare, ships, liardice, dots, oanquan, ludo, quiz, wave, codes, draw, estate, halma, mahjong, loto, slap, spot, gold };

  function summary(v) {
    if (pub.kind === 'whomost') return (v.results ?? []).map((r) => {
      const best = Object.entries(r.counts).sort((a, b) => b[1] - a[1])[0];
      return h('div', { class: 'row' }, h('span', {}, r.q), h('strong', {}, `${name(best[0])} (${best[1]})`));
    });
    if (['ice', 'tower', 'croc', 'pirate', 'ships', 'faces', 'west', 'case', 'tusac', 'tamcuc', 'xqmahjong', 'oanquan', 'land', 'island', 'conquest', ...Object.keys(DICE), ...Object.keys(BONES), ...Object.keys(TAY)].includes(pub.kind)) return RENDER[pub.kind](v, null, true); // the last picture is the fun part
    if (['witness', 'relay', 'forge', 'fakeart', 'champ'].includes(pub.kind)) return RENDER[pub.kind](v, null, true);
    if (['jumble', 'rebus', 'songs'].includes(pub.kind)) return RENDER[pub.kind](v, null);
    if (LIVE[pub.kind]) return LIVE[pub.kind].summary(v, pub.kind, pub.seats);
    if (pub.kind === 'guess') return [h('p', {}, `Số bí mật: ${v.secret}`)];
    if (pub.kind === 'oldmaid' && v.reveal) return Object.entries(v.reveal).map(([u, cs]) => h('div', { class: 'row' }, h('strong', {}, name(u)), h('div', { class: 'hand small' }, cs.map((c) => cardEl(c)))));
    return [];
  }

  function render() {
    updateTimer();
    for (const s of new Set(Object.values(LIVE))) if (pub?.phase !== 'play' || LIVE[pub.kind] !== s) s.stop();
    for (const s of [wall2, arcade2]) if (pub?.phase !== 'play' || !split() || s !== (pub.kind === 'wall' ? wall2 : arcade2)) s.stop();
    if (!pub || pub.phase === 'lobby') return renderLobby();
    const me = mine && pub.seats.includes(ctx.uid) ? mine : null;
    const v = GAMES[pub.kind].shared ? pub.view : me?.view ?? pub.view;
    const logItems = (ls) => ls.map((l) => h('li', {}, `${l.uid ? `${name(l.uid)}: ` : ''}${l.text.replace(/\{([^{}]+)\}/g, (m, u) => (pub.seats.includes(u) ? you(u) : m))}`));
    const log = logBox(logItems(pub.lines.slice(-20)));
    if (SLOW.includes(pub.kind) && bar.take(pub.kind, v)) return show(root, h('p', { class: 'game-title' }, GAMES[pub.kind].name), ...bar.view(), logBox(logItems(pub.lines.slice(-20, -1))));
    if (pub.phase === 'over' && !(pub.kind === 'oanquan' && oaqBusy(v)) && !(pub.kind === 'ludo' && ldBusy(v))) { // let the last sowing or walk finish first
      const r = pub.result, won = r.winners.includes(ctx.uid), lost = r.losers.includes(ctx.uid);
      const title = v.boom ? `Bom nổ trong tay ${you(r.losers[0])}!` : !r.winners.length || GAMES[pub.kind].coop ? r.text
        : r.winners.length === pub.seats.length && pub.seats.length > 1 ? 'Hòa cả nhóm!' : `${r.winners.map(you).join(', ')} thắng`;
      return show(root,
        h('div', { class: 'card ' + (won ? 'win' : lost ? 'lose' : '') }, h('h2', {}, title), title !== r.text && h('p', { class: 'muted' }, r.text)),
        !['stack', 'dash', 'hop', 'tenzi', 'train', 'forty', 'witness', 'relay', 'forge', 'fakeart', 'champ'].includes(pub.kind) && !TAY[pub.kind] && players(v), ...summary(v),
        log,
        ctx.isHost && h('div', { class: 'row' }, h('button', { class: 'primary', onclick: start }, 'Chơi ván mới'), h('button', { onclick: backToLobby }, icon('home'), 'Về sảnh')));
    }
    if (LIVE[pub.kind] && split()) return drawBoth(log);
    if (LIVE[pub.kind]) return LIVE[pub.kind].draw(root, pub, log);
    const hidden = GAMES[pub.kind].hidden;
    return show(root, h('p', { class: 'game-title' }, GAMES[pub.kind].name), !DICE[pub.kind] && !TAY[pub.kind] && !['land', 'island', 'conquest', 'tamcuc', 'xqmahjong', 'train', 'forty', 'witness', 'relay', 'forge', 'fakeart', 'champ'].includes(pub.kind) && players(v),
      !me && h('p', { class: 'muted' }, 'Bạn đang xem ván này.'),
      me && !hidden && !['loto', 'slap', 'spot'].includes(pub.kind) && h('p', { class: me.waiting ? 'your-turn' : 'muted' }, me.waiting ? 'Tới lượt bạn. ' : 'Chờ người khác... ', timer),
      me && !hidden && TURN_TIP[pub.kind] && coach(me.waiting || ['loto', 'slap', 'spot'].includes(pub.kind) ? [TURN_TIP[pub.kind]].map((x) => (typeof x === 'function' ? x(v) : x))[0] : 'Chờ người khác làm xong lượt...', me.waiting),
      ...RENDER[pub.kind](v, me),
      ctx.isHost && pub.opts.rules?.endless && h('div', { class: 'row' }, h('button', { onclick: () => { if (game?.phase === 'play') { game = keep(stop(game)); publish(); } } }, 'Kết thúc ván, tính điểm')), // KG4
      log);
  }

  const unsubs = [
    net.watch(`${base}/public`, (v) => { const old = pub; pub = parse(v); if (SLOW.includes(pub?.kind) && pub.view) bar.take(pub.kind, pub.view); const cues = funCues(old, pub, ctx.uid); if ((pub?.kind === 'oanquan' && pub.phase === 'over') || bar.busy()) oaqNews.push(() => play(cues)); else play(cues); tell(old, pub, (a, b) => tableNews(a, b, ctx.uid, you, { title: GAMES[b.kind]?.name })); render(); oaqTell(); }),
    net.watch(`${base}/private/${ctx.uid}`, (v) => { mine = parse(v); render(); }),
  ];
  if (ctx.isHost) {
    net.get(`${base}/hostState`).then((v) => { game ??= parse(v); });
    unsubs.push(net.watch(`${base}/inbox`, onInbox));
  }
  render();
  return { rerender: render, again: start, busy: () => !!oaqNow || oaqQueue.length > 0 || (pub?.kind === 'ludo' && ldBusy(pub.view)) || bar.busy(), // still playing the last move back
    kind: () => (pub?.kind && pub.phase !== 'lobby' ? pub.kind : setup.kind), unmount: () => { bar.stop(); for (const s of [wall, arcadeUi, wall2, arcade2]) s.stop(); tenzi.stop(); clearInterval(tick); bots.stop(); unsubs.forEach((f) => f()); } };
}
