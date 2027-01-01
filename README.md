# Tiếng Trống Sân Trường

Webgame quản lý và nhập vai một trường THPT tư thục ở Việt Nam, nhìn cắt lớp từ bên hông như nhà búp bê. Vite + React + TypeScript, cảnh vẽ bằng Canvas 2D. Chạy hoàn toàn trên trình duyệt, không cần mạng.

Bắt đầu ngày 01/09/2026 với 180 triệu đồng, một dãy nhà ba tầng: Tầng 1 có sảnh và hai nhà xe; Tầng 2 có phòng Hiệu trưởng, phòng giáo viên và nhà vệ sinh của thầy, của cô; Tầng 3 có lớp 10A1 và nhà vệ sinh của học sinh nam, học sinh nữ. Thầy cô cũng có nhu cầu Ăn uống, Vệ sinh, Nghỉ ngơi: thiếu thì hồi sức chậm và kém gắn bó. Đích đến là Cấp 20: tòa nhà 15 tầng × 20 ô, mỗi khối tới 15 lớp.

## Lối chơi

1. **Mở trường qua từng hộp thoại, xong hộp này mới sang hộp kia:** đặt tên và chọn huy hiệu; chọn miền, tỉnh thành rồi phường xã trên bản đồ; may lần lượt ba bộ đồng phục; xét hồ sơ học sinh; mời giáo viên; xem dự toán rồi khai giảng.
2. **Trong năm học:** xếp thời khóa biểu, chỗ ngồi, ban cán sự, nội quy, họp phụ huynh, chọn chủ đề nói dưới cờ mỗi tháng. Điểm miệng, 15 phút, 45 phút và cuối kỳ được ghi vào học bạ theo thang 10.
3. **Thời tiết** theo ba miền ảnh hưởng tới chào cờ, sân chơi, sức học buổi chiều và số em nghỉ ốm. Hôm nào dưới 20°C cả trường mặc đồng phục mùa đông.
4. **Mùa hè:** phải có đủ phòng học trước 05/08. Kịp thì mở tuyển sinh khối 10; trễ thì lớp không có phòng phải chuyển trường và năm đó không có khối 10. Từ Cấp 6 trường tổ chức thi tuyển.
5. **Học bạ** ba năm được giữ cả sau khi học sinh ra trường.
6. **Lớp học:** ba chức cán sự; từ Cấp 2 chốt nội quy đầu mỗi học kỳ; từ Cấp 3 mở hai nhóm sinh hoạt chiều, thêm một nhóm ở Cấp 7 và Cấp 12; sơ đồ quan hệ lớp, hội bạn thân. Họp phụ huynh ngày 28/12 và 30/05, Hiệu trưởng chọn câu trả lời. Từ Cấp 5 có ngày hội tuyển sinh.
7. **Hội thoại:** thầy cô giảng bài và học sinh trò chuyện bằng bong bóng chữ trên cảnh. Bấm Dự giờ để nghe trọn tiết, Nghe trò chuyện vào giờ nghỉ, hoặc mời một em lên phòng Hiệu trưởng. Lời giảng ở `data/lectures.ts`, `lecturesMore.ts`, `lecturesThird.ts`, `lecturesFourth.ts`, bài ôn thi khối 12 ở `lecturesReview.ts`; câu mở bài, nói thầm, trò hỏi thầy cô đáp ở `lessonTalk.ts`, `lessonTalkMore.ts` (theo môn); chuyện trò ở `dialogues.ts`, `placeChats.ts` (theo nơi chốn, giờ giấc, môn vừa học), `examChats.ts`; họp phụ huynh ở `meeting.ts`.
8. **Xây dựng:** lán xe và Cổng phụ chỉ đặt được ở Tầng 1, Vườn sinh học ở tầng trên cùng, các phòng khác đặt tầng nào cũng được. Cứ thêm 5 ô về bên phải thì phải xây một cầu thang rồi mới mở rộng tiếp. Mỗi phòng có 10 bậc, mỗi bậc đổi hình; vết nứt chỉ có ở Bậc 1.

## Uy tín, thành tích, truyền miệng

- **Uy tín** bắt đầu ở 10 và nhích rất chậm về mức mà kết quả thi, hạnh phúc và truyền miệng xứng đáng. Sự kiện, họp phụ huynh chỉ cộng vài phần mười điểm, xử lý dở thì mất nhiều hơn.
- **Thành tích** là điểm trung bình các môn của toàn trường, thang 10, công bố sau kỳ thi cuối kỳ tháng 12 và tháng 5. Trước đó là "Chưa thi".
- **Truyền miệng** bắt đầu ở 0, chỉ tăng khi có học sinh đỗ đại học top (từ 8,5 điểm tốt nghiệp) hoặc đoạt giải Nhất, Nhì Học sinh Giỏi. Mỗi năm học mới phai 10%.

Các con số nằm ở `src/config/gameConfig.ts` (`daily.reputation`, `reputationShare`, `wordOfMouth`), danh sách đại học top ở `src/data/universities.ts`.

## Chạy

```bash
npm install
npm run dev
```

Thư mục `art/` không nằm trong git vì nặng hơn 100 MB. Tạo lại bằng `npm run sprites`, `npm run kho` và `npm run aseprite` (lệnh cuối cần máy có Aseprite).

| Lệnh | Việc |
| --- | --- |
| `npm run build` | Kiểm tra kiểu rồi build ra `dist/` |
| `npm test` | Kiểm thử dữ liệu, thời gian, thời tiết, địa phương, kinh tế, xây dựng, tuyển sinh, học bạ, thời khóa biểu, lưu trữ, nhân vật, camera |
| `npx vite build --mode single` | Gộp cả game vào một file `dist-single/index.html` |
| `npm run sprites` | Xuất hình của game thành sheet PNG + JSON (kiểu Aseprite) trong `art/` |
| `npm run kho` | Dựng trang xem kho đồ họa `art/kho_do_hoa.html`: 368 món có tên và chuyển động |
| `npm run aseprite` | Dựng file `.aseprite` nhiều lớp trong `art/aseprite/`, cần máy có Aseprite |

## Điều khiển

`Space` tạm dừng, `1`–`5` đổi tốc độ (1x–16x), `Esc` đóng bảng. Cuộn chuột để phóng, kéo hoặc phím mũi tên để di chuyển. Bấm vào người, phòng hoặc ô trống để mở chi tiết.

Ở 1x, mỗi giây ngoài đời là một phút trong trường, nên một ngày (6:15–21:00) dài khoảng 15 phút; ở 16x là gần một phút. Nút Ngày mới khép lại hôm nay và mở sáng hôm sau, Sự kiện chạy thẳng tới mốc kế tiếp. Thanh dưới có Trường, Xây dựng, Lịch dạy, Học bạ và Thêm. Nút Trường mở một cửa sổ năm thẻ: Thông tin, Lớp học, Nhân sự, Tuyển sinh, Nâng cấp.

Hướng dẫn và chú thích nằm trong nút (i) của từng màn hình, lộ trình 20 cấp nằm trong (i) của thẻ Nâng cấp. Nội dung sửa ở `src/data/guide.ts`.

Game tự lưu cuối mỗi ngày vào localStorage (`thpt_vn_save_v1`). Mục Cài đặt và bản lưu (trong nút Thêm) có xuất và nhập tệp bản lưu. Bản lưu của các phiên bản trước vẫn mở được và tự chuyển sang dữ liệu mới.

## Cấu trúc

```
src/
  config/gameConfig.ts   mọi con số cân bằng
  types/                 interface dùng chung
  data/                  20 cấp trường, 26 loại phòng, sự kiện, Góc tâm sự học đường, lịch; `provinces34.ts` 34 tỉnh thành và bản đồ phường xã, `subjects.ts` môn học, `uniforms.ts` đồng phục, `classLife.ts` ban cán sự, nội quy, họp phụ huynh; `namesVN.ts` họ và tên, `ethnicities.ts` dân tộc, `looks.ts` danh mục tóc, đồng phục, phụ kiện, `logos.ts` huy hiệu trường
  engine/                luật chơi thuần: thời gian, học tập, kinh tế, xây dựng, năm học, NPC, xe đưa đón, trò chơi giờ ra chơi, lưu trữ; `naming.ts` ghép họ tên, `appearance.ts` chọn ngoại hình, `wardrobe.ts` trang phục theo ngày, `weather.ts` thời tiết, `place.ts` địa phương, `scheduler.ts` thời khóa biểu, `learning.ts` và `grades.ts` học và điểm, `classLife.ts` việc của lớp, `summer.ts` hạn 05/08, `academicYear.ts` tuyển sinh và chuyển năm
  art/                   hình pixel vẽ bằng mã: nhân vật (`hair.ts` tóc, `outfits.ts` trang phục, `character.ts` tư thế), nội thất, phòng, sân trường, xe cộ, đồ chơi, biểu tượng
  render/                xếp lớp cảnh, camera, ánh sáng ngày đêm, kho hình
  state/store.ts         nối engine với giao diện
  ui/                    HUD, bảng quản lý, hồ sơ, hộp thoại; `pixelFrames.ts` vẽ khung pixel
tools/export-sprites.mjs xuất sheet PNG + JSON
tools/build-gallery.mjs  dựng trang xem kho đồ họa
tools/build-aseprite.*   dựng file .aseprite bằng Aseprite dòng lệnh
art/                     sheet đã xuất (PNG + JSON)
art/aseprite/            file nguồn .aseprite: nhân vật, tủ đồ, phòng, cảnh, xe, đồ chơi
public/sprites/          sprite thay thế
```

## Tên, tóc và trang phục

- Thêm họ, đệm, tên: sửa danh sách trong `src/data/namesVN.ts`. Người Kinh có bốn dạng tên (họ + đệm + tên, họ + họ + đệm + tên, họ + đệm + đệm + tên, họ + tên); các dân tộc khác chỉ có họ + đệm + tên hoặc họ + tên.
- Thêm kiểu tóc: khai báo một dòng trong `HAIR_STYLES` (`src/data/looks.ts`) và một dòng hình dáng trong `CUTS` (`src/art/hair.ts`).
- Ba bộ đồng phục (chính khóa, thể dục, mùa đông) do người chơi chọn riêng áo, quần nam, quần hoặc váy nữ và màu; danh mục ở `src/data/uniforms.ts`, cách vẽ ở `src/art/outfits.ts`. Đổi được vào mỗi dịp hè trong Trường, thẻ Thông tin.
- Sáng Thứ 2 nữ mặc áo dài nếu chọn (chín màu, đổi lúc nào cũng được), ngày có Thể dục mặc đồ thể dục, Thứ 6 áo lớp, Thứ 6 đầu tháng và tuần 26/3 áo xanh thanh niên, dưới 20°C mặc bộ mùa đông. Quy tắc nằm ở `src/engine/wardrobe.ts`.

## Tổ bộ môn

Bảy tổ: Toán, Khoa học tự nhiên, Ngữ văn, Khoa học xã hội, Ngoại ngữ, Tin học – Công nghệ, Thể chất – Quốc phòng. Toán và Khoa học tự nhiên dạy kèm được cho nhau, Ngữ văn và Khoa học xã hội cũng vậy, hiệu quả còn 93%; dạy khác hẳn chuyên môn còn 75%. Khai báo ở `src/data/subjects.ts`.

## Đi lại trong trường

`ActorSystem.route` (`src/engine/actors.ts`) đưa mọi người qua sảnh, hành lang và cầu thang. Mỗi vế thang có hai làn, người sau bước cách người trước một nhịp (`STAIRS`). Khi hàng ở chân thang còn dài (`QUEUE_WAIT`), các em khác ở yên trong lớp hoặc ngoài sân đợi vãn. Trường đông (`CROWD`) thì mọi người rảo bước, lớp có tiết đầu ngoài sân đứng đợi luôn dưới sân, gần hết giờ nghỉ thì lên lớp sớm vài phút, nên vào tiết là ngồi đủ. Trường có nhiều cầu thang thì mọi người tự chia nhau đi.

Xe đạp, xe máy vào nhà gửi xe bằng cửa sau (`SHED_DOOR` ở `src/engine/worldLayout.ts`), tan học ra lại lối đó, không chạy qua sân hay vỉa hè.

## Luật chơi và dữ liệu thực tế

| Phần | Nội dung | Tệp chính |
|---|---|---|
| Ở trọ | Em ở tỉnh khác hoặc xã xa trên 35 km thuê trọ gần trường, tốn tiền phòng, dễ muộn học hơn; có Ký túc xá (Cấp 12) thì xếp giường theo năm hạng | `data/lodging.ts`, `engine/lodging.ts` |
| Cá tính | Sinh theo ba bước: tính cách nền và gia cảnh, năng lực và điểm, rồi chọn trong 38 cá tính hợp với cả hai. Mỗi tháng xét lại một lần, đổi chậm | `data/traitFit.ts`, `engine/nature.ts` |
| Tiềm năng | Chưa bộc lộ → có dấu hiệu nổi trội → lộ rõ môn giỏi nhất, bậc và định hướng. Ngưỡng nằm ở `GAME_CONFIG.insight` | `data/insight.ts`, `engine/insight.ts` |
| Điểm thi lớp 10 | Toán + Ngữ văn + Ngoại ngữ + điểm ưu tiên (2 hoặc 1) + điểm khuyến khích (không quá 1,5). Năm diện tuyển thẳng được xếp chỗ trước. Điểm sàn tính trên thang 30, bản lưu cũ thang 10 tự đổi. Tỉ lệ gặp từng diện ở `GAME_CONFIG.entrance.claims` | `data/entry.ts`, `engine/entry.ts` |
| Trường cạnh tranh | Mỗi tỉnh có tổng số trường, số đối thủ trực tiếp và cơ cấu Chuyên, tốp đầu, đại trà, tư thục riêng. Con số là ước lượng, sửa ở `PROVINCE_SCALE` | `data/provinceScale.ts`, `engine/localSchools.ts`, `engine/region.ts` |

Tầng 1 có hành lang như các tầng trên: nền nhà ở `WORLD.baseY`, mép ngoài hành lang trùng đường rào cổng `WORLD.groundY`, lan can nối vào trụ cuối hàng rào và chỉ chừa lối ở cổng phụ. Mọi người ra vào trường đều qua cổng. Lịch tối mỗi khối một lớp mỗi buổi.

Bản lưu cũ tự nâng cấp khi mở: em ở xa chuyển sang ở trọ, cá tính trái hẳn được thay, tiềm năng chỉ giữ cho em từng có giải hoặc học nổi bật lâu dài, bảng xếp hạng tính lại trên toàn tỉnh.

## Bản 5

| Phần | Tệp |
| --- | --- |
| Mặt bằng mới: Tầng 1 chỉ còn sảnh và hai nhà xe, phòng rộng 256 và 384, chuyển bản lưu cũ | `src/engine/worldLayout.ts`, `src/engine/storage.ts` |
| Chi tiết trong lớp; ba lô, cặp, túi treo nghiêng ở hông bàn (24 món trong kho, cách đeo và độ nghiêng ở `BAG_SPECS`) | `src/art/classroom.ts`, `src/art/stowed.ts`, `src/art/bags.ts`, `src/art/library/bags.ts` |
| 27 món cảnh trí mua cho trường | `src/data/sights.ts`, `src/art/sights.ts` |
| Đồ và nghề của bảo vệ, căng tin, lao công, y tế | `src/engine/crew.ts`, `src/art/staffGear.ts` |
| 49 cảnh sinh hoạt của học sinh, khai báo bằng dữ liệu | `src/data/moments.ts`, `src/engine/moments.ts`, `src/art/props.ts` |
| Bóng lá, bụi nắng, sân ngập soi bóng, nước chảy trên kính, mối cánh | `src/render/airEffects.ts` |
| Album kỷ yếu, 14 kiểu ảnh lớp | `src/data/yearbook.ts`, `src/engine/yearbook.ts`, `src/art/yearbook.ts` |

Ảnh kỷ yếu không nằm trong bản lưu: kiểu ảnh suy ra từ khóa và tên lớp, người trong ảnh lấy từ Sổ Cựu học sinh, cả tấm được vẽ khi mở album.

## Bản 9: Cấp 16 đến 20

Mọi việc của giai đoạn này gọi từ `engine/summit.ts` vào đầu ngày, phần nặng chỉ chạy sáng Thứ 2, đầu tháng hoặc ngày cố định. Số liệu cân bằng ở `config/summitConfig.ts`.

| Phần | Tệp trong `src/engine` |
| --- | --- |
| Lớp Chuyên, áp lực, Học bổng Chuyên, chuyển lớp | `chuyen.ts`, `strain.ts` |
| Phân hiệu, xe trung chuyển, cân bằng hai cơ sở | `branch.ts`, `branchCore.ts` |
| Vòng 2, Olympic khu vực và Quốc tế, KHKT Quốc tế | `olympiad.ts`, `research.ts` |
| Bản sắc, THCS và Tiểu học mô phỏng theo khối, bán trú, xe tuyến | `identity.ts`, `juniors.ts` |
| Trường kết nghĩa, du học, đăng cai | `abroad.ts`, `hosting.ts` |
| Truyền nghề, Tuyển tập Tài liệu, Nhà giáo Ưu tú, săn chất xám | `mentoring.ts`, `mentorCore.ts` |
| Khủng hoảng dư luận, Đại lễ 5 năm | `storm.ts`, `jubilee.ts` |
| Kiểm định cấp Quốc gia, Tổng kết Di sản | `nationalInspection.ts`, `legacy.ts` |
| Học viện Tinh Hoa (Cấp 20): học phí, hồ sơ, người dạy, thư du học, chuyện riêng | `academy.ts`, `data/eventsAcademy.ts` |
| Gia đình học sinh Học viện: họ, công ty, cơ nghiệp, bố mẹ (tên đặt ra, suy từ mã của em) | `data/academyHouses.ts`, `data/academyNames.ts`, `academyHouse.ts` |
| Cảnh Học viện: mặt bằng lâu đài, xe đưa đón, ai ở đâu lúc nào | `academyPlan.ts`, `academyScene.ts` |
| Nâng cấp bản lưu cũ | `summitState.ts` |

Học viện là một khu riêng (`ACADEMY_AREA`), học sinh ở đây không nằm trong `state.students`. Hình vẽ ở `src/art/academy`: `manor.ts` (lâu đài, vườn), `salons.ts` (phòng, năm bậc), `cars.ts` (xe), `wear.ts` (ba kiểu may, bốn màu vải). Thêm loại xe: khai báo ở `src/data/familyCars.ts` rồi vẽ trong `cars.ts`.

Thẻ **Cấp 16–20** trong bảng Thử nghiệm dựng nhanh các tình huống trên một bản tạm (`trial.ts`); trong lúc thử, trường thật không bị ghi đè.

## Gói chuyện đời thường, đồng phục, thi lại, thai sản

Việc nặng chỉ chạy ở mốc ngày hoặc tiết nên tốc độ x16 vẫn mượt. Số liệu cân bằng ở `config/gameConfig.ts` (`events.daily`, `policies.dress`, `retake`, `maternity`).

| Phần | Tệp trong `src/engine` | Dữ liệu trong `src/data` |
| --- | --- | --- |
| 66 chuyện đời thường, gợn ảnh hưởng nhiều ngày | `dailyLife.ts`, `dailyCast.ts`, `ripples.ts`, `lifeActs.ts` | `dailyEvents.ts`, `dailyQuick.ts` |
| Quy định mặc đồng phục | `policies.ts` | `confessionsDress.ts` |
| Xét lên lớp, thi lại hè, ở lại lớp, sa sút | `verdict.ts`, `retake.ts`, `slump.ts` | `retakeEvents.ts` |
| Nghỉ thai sản, người tạm quyền, nuôi con nhỏ | `maternity.ts`, `maternityCore.ts` | `maternityEvents.ts` |
| Nâng cấp bản lưu cũ | `lifeState.ts` | |

Lịch thi lại: 27/05 hỏi về em mấp mé điểm, bế giảng xét ba ngưỡng, 01/07 chọn cách kèm, 28/07 có kết quả. Bảng Thử nghiệm, thẻ **Cấp 16–20**, có nút dựng nhanh từng tình huống.

## Bản 7: Cấp 11 đến 15

| Phần | Tệp |
| --- | --- |
| 16 câu lạc bộ, phòng câu lạc bộ | `data/societies.ts`, `engine/societies.ts`, `societyCore.ts` |
| Quỹ đất, năm hạng Ký túc xá, khu chung, xét duyệt, xe buýt | `data/campus.ts`, `engine/campus*.ts`, `render/campusRenderer.ts` |
| Đội tuyển ba cấp, chỉ tiêu, đặc cách, kiểm tra bù | `data/teams.ts`, `engine/teamCore.ts`, `teams.ts` |
| Lớp chọn mũi nhọn, đề tài Khoa học Kỹ thuật, Chứng chỉ Ngoại ngữ | `data/elite.ts`, `engine/elite.ts`, `research.ts`, `language.ts` |
| Tuyển thẳng, điểm cộng xét tuyển kết hợp | `engine/direct.ts`, `advantage.ts`, `wishes.ts` |
| Quỹ Học bổng Cựu học sinh, cựu học sinh về dạy | `engine/alumniNet.ts` |
| Kiểm định cấp Tỉnh, Cờ Thi đua, điều kiện lên Cấp 15 | `engine/inspection.ts` |
| Nâng cấp bản lưu cũ cho các phần trên | `engine/v4State.ts` |

## Bản 4

| Phần | Tệp trong `src/engine` |
| --- | --- |
| Lịch thi cuối kỳ (sáng thi tối đa 2 môn, chiều nghỉ), chia phòng thi | `exams.ts`, `bells.ts` |
| Hậu quả thật của lựa chọn sự kiện: sửa điểm, cho nghỉ, đổi chỗ, cấm bóng | `consequences.ts`, `lasting.ts` |
| Sổ đầu bài, lịch trực nhật, đổi phòng cho lớp: mở khi bấm vào phòng học | `classBook.ts`, `activities.ts`, `building.ts` |
| Đội hình theo lớp dưới sân, biển lớp, ghế nhựa | `lineup.ts`, `festivalScene.ts` |
| Hành lang và lan can trước các phòng | `worldLayout.ts` (`WALKWAY`, `hallLine`) |
| Buổi trống tự chạy x100, dừng đúng lúc có việc | `autoSpeed.ts` |
| Buổi lao động: giờ làm, chia việc, sân sạch dần | `labour.ts`, `labourPlan.ts` |

## Bản 3

| Phần | Tệp trong `src/engine` |
| --- | --- |
| Giờ học theo tỉnh và mùa | `bells.ts` |
| Thi lớp 10, trường đối thủ, xếp hạng toàn tỉnh | `academicYear.ts`, `localSchools.ts`, `region.ts` |
| Tổ hợp môn, thi thử, ba nguyện vọng lớp 12, Bảng Vàng | `wishes.ts`, `fame.ts` |
| Đoàn trường, lao động, Sổ đầu bài, nội quy, kỷ luật | `union.ts`, `classBook.ts`, `policies.ts` |
| Thời khóa biểu theo từng tuần: ngày nghỉ, thi học kỳ, 45 phút, sự kiện; đổi tiết riêng một tuần | `weekPlan.ts`, `timetable.ts`, `ui/TimetablePanel.tsx` |
| Khối 12 ôn thi đại học: từ sau thi Học kỳ II tới hết 10/06, khối 10 và 11 nghỉ hè từ 01/06 | `review.ts`, `data/review.ts`, `weekPlan.ts` |
| Lịch riêng của đội tuyển, chọn phòng, lập đội, Phòng Đội tuyển | `teams.ts`, `teamTable.ts`, `ui/TeamsPanel.tsx` |
| Nhận xét Sổ đầu bài theo môn, khối và chuyện trong ngày; lời giảng, lời thoại theo khối | `data/lessonNotes.ts`, `data/lecturesThird.ts`, `data/gradeTalk.ts` |
| Mốc giải, số suất và thí sinh trường khác của từng kỳ thi | `data/contests.ts`, `contests.ts` |
| Giao lưu liên trường, lộ trình Học sinh Giỏi | `friendly.ts`, `contests.ts` |
| Ngày nghỉ, lớp học thêm tối, tự chỉnh tốc độ | `dayOff.ts`, `night.ts`, `autoSpeed.ts` |
| Dồn ứ cổng trường, Cổng phụ | `gates.ts` |

- **Cổng phụ** mở từ Cấp 6, thêm cổng thứ hai khi nhà rộng từ 16 ô. Ai cũng đi cổng gần chỗ mình hơn. Mỗi cổng cần một Bảo vệ, thiếu người trực thì học sinh trốn tiết nhiều hơn.
- **Điều hòa** có ở mọi phòng trong nhà từ bậc 6: nắng trên 35°C không làm giảm sức học, tiền điện mùa hè cao hơn chút.
- **Sân thể dục** từ bậc 7, trường Cấp 16 thì nâng thành Nhà Thể chất Đa năng, học thể dục không sợ mưa nắng.
- Trường mới của bản lưu nằm ở `v3State.ts`; bản lưu cũ thiếu trường nào thì được thêm giá trị mặc định khi mở.
- Mô phỏng luôn chạy từng bước 1/30 giây và mọi việc gắn với mốc phút, nên x1 hay x16 cho cùng một kết quả.

## Hiện tượng thời tiết

`src/engine/phenomena.ts` suy ra 19 hiện tượng (sương mù, cầu vồng, sân ngập, chuồn chuồn báo mưa, vũng nước, sấm sét, mưa đá, trời nồm, gió Lào, ráng chiều…) từ thời tiết trong ngày, không lưu vào bản lưu và không cộng trừ chỉ số. Tên, ghi chú và câu buột miệng nằm ở `src/data/phenomena.ts`, phần vẽ ở `src/render/weatherEffects.ts` và `src/render/airEffects.ts`. Ô vẽ ở `src/art/umbrella.ts`, tách mặt trong và mặt ngoài để đầu người nằm giữa; tư thế cầm ô là `umbrella`, `umbrella_walk`.

## Phông chữ

Tiêu đề, nút và con số dùng VT323; chữ thường dùng Space Mono, chỗ nhấn dùng nét đậm 700. Khai báo ở đầu `src/styles.css`.

Biển phòng, biển tầng, tên trường ở cổng và băng chữ đỏ vẽ bằng VT323 theo độ nét của màn hình (`src/render/signs.ts`). Mỗi phòng học treo một câu tục ngữ, nhà gửi xe treo lời nhắc; sửa câu chữ ở `src/data/proverbs.ts`.

## Bản đồ 34 tỉnh thành

Tên và ranh giới 3.321 phường, xã, đặc khu lấy từ [thanglequoc/vietnamese-provinces-database](https://github.com/thanglequoc/vietnamese-provinces-database) (giấy phép MIT), đã thu nhỏ thành lưới pixel. Số trường THPT ở từng phường xã và mức cạnh tranh là do trò chơi mô phỏng, không phải số liệu thật.

## Huy hiệu trường

Hai mươi bốn mẫu, chọn ở màn hình mở đầu, đổi được trong Trường, thẻ Thông tin. Thêm mẫu mới: khai báo tên trong `src/data/logos.ts` và hình vẽ 32×32 trong `src/art/logo.ts`.

## Độ mịn của hình

Phòng, tòa nhà, cảnh vật và xe vẽ ở lưới mịn: mỗi đơn vị cảnh có 2 × 2 điểm ảnh (`DETAIL` và `finePx` trong `src/art/px.ts`). Tọa độ khi vẽ vẫn tính bằng đơn vị cảnh. Nhân vật vẽ ở lưới thường rồi làm mịn bằng `smoothDouble`.

Hai cây trên sân và cây vỉa hè nằm ở `src/art/trees.ts`: `limb` vẽ thân, cành, rễ theo đường cong, `crown` ghép tán từ nhiều chùm lá. Cây và cột cờ đứng ở hàng `BACK_ROW` trong `schoolRenderer.ts`, sát hàng rào cuối sân, cân giữa sân nhờ `BACK_LEFT`. Hàng rào mặt tiền chạy từ cổng tới sát tường tòa nhà (`paintGate`).

Tên và mô tả 20 cấp trường nằm ở `src/data/schoolLevels.ts`, tục ngữ treo ở lớp học nằm ở `src/data/proverbs.ts`.

## Hàng rong trước cổng

23 hàng quán thay nhau bán ở ba khoảng vỉa hè trước hàng rào (trường dưới Cấp 4 thì hai). Danh sách, thực đơn và lời rao nằm ở `src/data/vendors.ts`; `src/engine/vendors.ts` chọn ai bán hôm nào từ ngày và thời tiết nên không phải lưu vào bản lưu.

- Bán trước giờ vào học, nghỉ trưa, lúc tan trường và buổi tối có lớp học thêm, giờ dọn hàng theo mùa. Có Cổng phụ thì quầy chia bớt sang đó. Hàng đã bán buổi sáng thì trưa và chiều nhường chỗ cho hàng khác (`sold` trong `postsOf`). Ngày bão không có ai bán.
- Trời nóng nhiều nước mía, kem, chè; trời lạnh nhiều khoai nướng, bánh bao; mưa thì có áo mưa và người bán khoác áo mưa; ngày lễ có bóng bay, kẹo bông.
- Học sinh đi bộ hoặc được bố mẹ thả sớm ghé mua, cầm quà trên tay, vẫn kịp giờ vào lớp. Nghỉ trưa thì ra cổng mua rồi quay vào.
- Trường ở miền Bắc thì người bán nói giọng Bắc.
- Bấm vào quầy để hỏi thăm và mời một lớp ăn quà: trừ tiền quỹ theo số em có mặt, thêm chút hạnh phúc, mỗi lớp cách 14 ngày.

## Lễ hội trong năm

Mười bốn dịp mỗi năm học: Khai giảng, Trung thu (rằm tháng Tám), 20/10, 20/11, 22/12, Giáng sinh, Rung chuông vàng, Hội chợ Xuân, hội xuân trước Tết, 8/3, hội trại 26/3, Giỗ Tổ, lễ 30/4 và Bế giảng.

- `src/data/festivals.ts`: băng rôn, chữ phấn, đồ trang trí và chỗ đặt, lời Hiệu trưởng, tiếng reo. `src/data/festivalChats.ts`: chuyện học sinh và thầy cô nói với nhau dịp đó.
- `src/engine/festive.ts` tính ngày và chọn đồ trang trí từ lịch; bản lưu chỉ giữ mức chuẩn bị của dịp gần nhất (`festivity`). Đào ở miền Bắc, mai ở miền Trung và miền Nam.
- `src/engine/festivalScene.ts` chia vai cho tiết mục ngoài sân: văn nghệ, múa lân, rung chuông vàng, kéo co, chụp ảnh kỷ yếu. Trời mưa thì không diễn.
- Trước mỗi dịp có thẻ chọn ba mức chuẩn bị. Số tiền và phần thưởng nằm ở `GAME_CONFIG.festival`.
- Bảng ngày rằm tháng Tám có sẵn tới năm 2050, sau đó lấy tạm ngày 20/9.

## Sinh hoạt trong ngày

Ngoài trò chơi và lễ hội, mỗi khung giờ có những việc quen thuộc của trường. Tất cả suy ra từ ngày, thời khóa biểu và học sinh thật, không thêm gì vào bản lưu và không cộng trừ chỉ số.

- **Trước giờ học:** hai bạn trực nhật tới sớm quét lớp, lau bảng, lớp đông thì thêm một bạn kê bàn; một thầy cô trực cổng. Em bị ghi đi muộn hôm đó chạy vào sát giờ.
- **Ra chơi, nghỉ trưa:** đọc bảng tin, rửa tay, xếp hàng ở căng tin, ngồi ghế nhựa ăn quà, quét lại lớp, đổ rác. Thêm trò ném bóng rổ và oẳn tù tì. Thứ 3, Thứ 5 trời khô thì tập thể dục giữa giờ. Chủ nhiệm gọi riêng em vừa đi muộn hoặc ngủ gật.
- **Trong tiết:** thầy cô trống tiết chấm bài, soạn bài, đi một vòng hành lang, chuẩn bị thí nghiệm; vài ngày có một phụ huynh ghé gặp chủ nhiệm. Tiết Thể dục luân phiên khởi động, chạy bấm giờ và tập tự do.
- Tên việc, lời thoại nằm ở `src/data/activities.ts`; chọn người ở `src/engine/activities.ts`; chia chỗ ở `src/engine/actors.ts`; đồ cầm tay ở `src/art/tools.ts`, điểm cầm ở `GRIP` trong `src/render/festive.ts`.

## Kho đồ họa cho các bản sau

`src/art/library/` có 368 món đã vẽ sẵn: hàng rong, sinh hoạt của học sinh và giáo viên, thời tiết, lễ hội, tóc và trang phục giáo viên, áo khoác mùa đông, cặp sách, xe tới trường. Nhóm hàng rong, sinh hoạt và lễ hội đã có mặt trong game, các nhóm còn lại dành cho bản sau. Xem tất cả bằng cách mở `art/kho_do_hoa.html`.

- Đưa một món vào cảnh: `asset('kho/xe_day/banh_mi/0', () => libraryItem('xe_day', 'banh_mi').paint(0))`. Món có nhiều khung thì đổi số khung theo `fps`.
- Thời tiết là lớp phủ trong suốt 160 × 100, lặp liền mạch, chồng được lên cảnh bất kỳ.
- Thêm kiểu tóc giáo viên: một dòng trong `src/data/looksAdult.ts` và một dòng trong `src/art/hairAdult.ts`. Thêm bộ đồ: một dòng trong `src/data/tailored.ts`.
- Chữ trên biển, phông, băng rôn dùng `caption` trong `glyphs.ts`, tự co để cả dấu nằm gọn trong khung.

## Sửa hình bằng Aseprite

Có hai loại file:

- `art/aseprite/**/*.aseprite` là file nhiều lớp để xem và vẽ tiếp. Nhân vật tách lớp tóc, mặt, thân, tay, chân, mỗi tư thế một tag. Phòng tách từng món đồ, mỗi khung là một bậc. `tu_do/` là bảng mẫu tóc, mái, trang phục, phụ kiện: mỗi kiểu một tag, khung đầu nhìn trước, khung sau nhìn từ lưng. Game không đọc trực tiếp các file này.
- `art/*.png` + `.json` là sheet mà game nhận làm hình thay thế.

Để đưa hình đã sửa vào game:

1. Mở một file trong `art/`, ví dụ `phong_lan_xe.png`, sửa rồi lưu đè. Giữ nguyên kích thước ảnh và vị trí từng khung.
2. Chép cả cặp `.png` và `.json` vào `public/sprites/`.
3. Khai báo trong `public/sprites/manifest.json`:

```json
{ "sheets": [{ "image": "phong_lan_xe.png", "json": "phong_lan_xe.json" }] }
```

Khung nào trùng tên sẽ thay hình gốc khi mở lại game. Áp dụng cho phòng, đồ đạc, cảnh sân trường và biểu tượng. `nhan_vat.png` và `tu_do.png` chỉ để tham khảo: nhân vật trong game được ghép từ tóc, da, đồng phục và phụ kiện của từng người bằng mã trong `src/art`.

File gộp `dist-single` không kèm sprite thay thế; hãy dùng bản `npm run build`.
