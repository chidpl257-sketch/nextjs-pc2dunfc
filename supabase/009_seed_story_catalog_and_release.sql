-- Seed the authored 36 evidence items and 33 missions from the approved GP-04/GP-06 prototypes.
-- GM truth stays in master content; player RPCs return only player-safe fields.
alter table public.missions add column if not exists act_label text;
alter table public.missions add column if not exists act_end integer not null default 5 check (act_end between 1 and 5);

insert into public.evidence(evidence_code,title,act,visibility,assigned_character,content)
values
('E01','Ảnh gia đình năm 2000',1,'public',null,'{"description":"Ảnh chụp tại biệt thự sau ngày sinh của hai đứa trẻ. Một vùng ở mép trái bị xé mất.","type":"Ảnh tư liệu","location":"Phòng khách tầng hai","hint":"Nhìn kỹ số người và vị trí đứng trong ảnh.","truth":"Ảnh gốc từng có thêm một người đứng cạnh bà Mai."}'::jsonb),
('E02','Đồng hồ dừng lúc 22:17',1,'public',null,'{"description":"Chiếc đồng hồ để bàn trong phòng luật sư dừng ở 22:17. Kim giây bị kẹt, mặt kính không vỡ.","type":"Hiện trường","location":"Phòng làm việc Duy","hint":"Thời gian hiển thị chưa chắc là thời điểm tử vong.","truth":"Diệp chỉnh đồng hồ sau khi gây án."}'::jsonb),
('E03','Ly nước trên bàn luật sư',1,'public',null,'{"description":"Một ly nước còn dấu son rất nhạt ở miệng ly.","type":"Hiện trường","location":"Phòng làm việc Duy","hint":"Cần đối chiếu người đã gặp Duy tối hôm đó.","truth":"Dấu son không đủ để xác định người uống; tránh kết luận chỉ từ dấu vết này."}'::jsonb),
('E04','Lịch hẹn ngày 11/12',1,'public',null,'{"description":"Lịch làm việc ghi bốn cuộc hẹn riêng trước khi Duy tử vong.","type":"Lịch trình","location":"Bàn thư ký","hint":"Đối chiếu với lời khai của bốn người.","truth":"Cuộc hẹn với Diệp là cuộc gặp cuối cùng được ghi nhận."}'::jsonb),
('E05','Bản nháp di chúc',1,'public',null,'{"description":"Một bản nháp có ghi chú bằng mực xanh: “đối chiếu hồ sơ gốc trước khi công bố”.","type":"Tài liệu pháp lý","location":"Ngăn kéo bàn Duy","hint":"Luật sư chưa định công bố bản di chúc ngay.","truth":"Bản nháp không phải bản di chúc có hiệu lực."}'::jsonb),
('E06','Dấu vết truy cập phòng làm việc',1,'public',null,'{"description":"Bảng kiểm soát cửa ghi nhận thẻ khách mở cửa lúc 21:41 và 22:40.","type":"Dữ liệu điện tử","location":"Bộ phận an ninh","hint":"Thẻ khách không đồng nghĩa người đứng tên đã trực tiếp sử dụng.","truth":"Thẻ được mượn; dữ liệu cần ghép với camera."}'::jsonb),
('E07','Ảnh camera hành lang',1,'public',null,'{"description":"Một người rời hành lang lúc 22:40, hình ảnh bị lóa ở vùng mặt.","type":"Ảnh camera","location":"Phòng an ninh","hint":"Dáng người và thời điểm có thể giúp kiểm tra lời khai.","truth":"Không đủ độ phân giải để nhận diện khuôn mặt."}'::jsonb),
('E08','Mảnh giấy “đối chiếu huyết thống”',1,'public',null,'{"description":"Một mảnh giấy ghi bốn cái tên: Minh, An, Diệp, Châu.","type":"Ghi chú","location":"Thùng rác văn phòng","hint":"Luật sư đang rà soát quan hệ giữa những người thừa kế.","truth":"Duy đang chuẩn bị một bảng đối chiếu huyết thống."}'::jsonb),
('E09','Giấy khai sinh của Minh',2,'public',null,'{"description":"Bản sao giấy khai sinh ghi Nam và Thu Hà là cha mẹ.","type":"Hộ tịch","location":"Hồ sơ gia đình","hint":"Đây là giấy tờ pháp lý hiện hành, chưa chứng minh toàn bộ lịch sử sinh.","truth":"Thông tin về Minh là đúng."}'::jsonb),
('E10','Giấy khai sinh của An',2,'public',null,'{"description":"Bản sao cấp lại sáu tháng sau ngày sinh, ghi Nam và Thu Hà là cha mẹ.","type":"Hộ tịch","location":"Hồ sơ gia đình","hint":"Ngày cấp lại và cơ quan cấp là điểm cần xác minh.","truth":"An là con ruột của Hải và Lệ; hồ sơ đã bị sửa."}'::jsonb),
('E11','Sổ sinh bệnh viện A',2,'public',null,'{"description":"Trang ghi nhận Thu Hà sinh một bé trai ngày 18/05/2000.","type":"Hồ sơ y tế","location":"Kho lưu trữ bệnh viện","hint":"Số hồ sơ sinh của Minh khớp với giấy khai sinh.","truth":"Minh là con của Nam và Thu Hà."}'::jsonb),
('E12','Sổ sinh bệnh viện B',2,'public',null,'{"description":"Trang ghi nhận Lệ sinh một bé trai cùng ngày, nhưng tên trẻ bị tẩy xóa.","type":"Hồ sơ y tế","location":"Kho lưu trữ bệnh viện","hint":"Cùng ngày sinh không có nghĩa cùng mẹ hoặc sinh đôi.","truth":"Đứa trẻ là An."}'::jsonb),
('E13','Phiếu thanh toán hộ tịch',2,'public',null,'{"description":"Một khoản thanh toán bất thường được ghi cho dịch vụ “điều chỉnh hồ sơ”.","type":"Tài chính","location":"Kế toán cũ","hint":"Cần xác định ai chi tiền và ai hưởng lợi.","truth":"Khoản tiền do bà Mai chi trả."}'::jsonb),
('E14','Thư của bà Tâm',2,'public',null,'{"description":"Thư viết tay yêu cầu bà Mai gặp riêng, nhắc đến “hồ sơ của hai đứa trẻ”.","type":"Thư từ","location":"Hộp giấy tờ cũ","hint":"Bà Tâm biết một bí mật liên quan đến giấy khai sinh.","truth":"Bà Tâm đã tham gia sửa hồ sơ của An."}'::jsonb),
('E15','Ảnh hai chiếc vòng sơ sinh',2,'public',null,'{"description":"Hai vòng sơ sinh có cùng ngày nhưng mã bệnh viện khác nhau.","type":"Vật phẩm","location":"Tủ lưu niệm","hint":"Đối chiếu mã vòng với sổ sinh.","truth":"Hai trẻ sinh tại hai cơ sở có liên kết, không phải một ca sinh đôi."}'::jsonb),
('E16','Bản ghi cuộc gọi giữa Mai và Tâm',2,'assigned','an','{"description":"Đoạn ghi âm ngắn đề cập đến việc “đứa bé phải ở đúng nhà”.","type":"Ghi âm","location":"Tài khoản lưu trữ của GM","hint":"Nội dung gợi ý có sự can thiệp vào nơi nuôi dưỡng.","truth":"Bản ghi này được gửi riêng cho An trong bản game đầy đủ."}'::jsonb),
('E17','Thư chưa gửi của Hải',3,'public',null,'{"description":"Hải viết cho An: “Cha không bỏ con, cha chỉ không được phép nhận con”.","type":"Thư từ","location":"Ngăn bí mật tầng hầm","hint":"Người nhận thư có thể không biết cha ruột là ai.","truth":"Hải là cha ruột của An."}'::jsonb),
('E18','Hồ sơ mất tích của Hải',3,'public',null,'{"description":"Hồ sơ ghi Hải tự nguyện rời khỏi Việt Nam năm 2018.","type":"Hành chính","location":"Công an lưu trữ bản sao","hint":"Không có vé xuất cảnh đi kèm.","truth":"Nam dựng câu chuyện Hải bỏ trốn."}'::jsonb),
('E19','Hóa đơn sửa tầng hầm',3,'public',null,'{"description":"Hóa đơn sửa nền tầng hầm được lập hai ngày sau cuộc gặp Hải và Nam.","type":"Tài chính","location":"Kho lưu trữ bất động sản","hint":"Đối chiếu ngày sửa chữa với sự kiện năm 2018.","truth":"Việc sửa chữa che giấu vị trí thi thể Hải."}'::jsonb),
('E20','Ảnh hiện trường khu đất cũ',3,'public',null,'{"description":"Ảnh chụp một khu vực nền bị thay mới so với phần còn lại.","type":"Ảnh tư liệu","location":"Kho ảnh công trình","hint":"Dấu hiệu sửa chữa không tự chứng minh có thi thể.","truth":"Khu vực này liên quan nơi Nam giấu Hải."}'::jsonb),
('E21','Bản sao giấy tờ của Hải',3,'public',null,'{"description":"Một bản sao giấy tờ có tên cha là Nguyễn Văn Thành.","type":"Hộ tịch","location":"Hồ sơ riêng của Hải","hint":"Tài liệu chứng minh quan hệ giữa Hải và Thành.","truth":"Hải là con ngoài giá thú của Thành."}'::jsonb),
('E22','Kết quả đối chiếu mẫu huyết thống',3,'public',null,'{"description":"Bản kết quả cũ bị thiếu trang kết luận và không có chữ ký phòng xét nghiệm.","type":"Giám định","location":"Hồ sơ Duy","hint":"Không thể dùng bản này làm kết luận cuối cùng.","truth":"Đây là bản sao chưa xác thực, cố ý để mở hướng điều tra."}'::jsonb),
('E23','Sổ tay của Châu',3,'assigned','chau','{"description":"Châu ghi: “Cha nói mình không phải người duy nhất”.","type":"Ghi chép cá nhân","location":"Tài khoản Châu","hint":"Châu có thể biết về một người con khác của Hải.","truth":"Người con đó là An."}'::jsonb),
('E24','Bản đồ tầng hầm',3,'public',null,'{"description":"Sơ đồ cũ có một khoang kỹ thuật bị loại khỏi bản vẽ mới.","type":"Bản vẽ","location":"Phòng kỹ thuật","hint":"So sánh hai phiên bản để tìm thay đổi.","truth":"Khoang kỹ thuật là nơi che giấu thi thể Hải."}'::jsonb),
('E25','Hồ sơ bà Tâm',4,'public',null,'{"description":"Hồ sơ tai nạn năm 2000 ghi nhận bà Tâm tử vong do ngã cầu thang.","type":"Hồ sơ tử vong","location":"Kho lưu trữ y tế","hint":"Biên bản khám nghiệm thiếu ảnh hiện trường.","truth":"Cái chết của bà Tâm do Mai dàn dựng thành tai nạn."}'::jsonb),
('E26','Bản nháp thư đòi tiền',4,'public',null,'{"description":"Bà Tâm viết rằng sẽ công bố “sự thật về đứa trẻ thứ hai” nếu không được trả tiền.","type":"Thư từ","location":"Hộp thư cũ","hint":"Bà Tâm có động cơ tống tiền và nắm bí mật.","truth":"Bà Tâm là người tham gia làm giả hồ sơ An."}'::jsonb),
('E27','Sổ chi tiêu của Mai',4,'public',null,'{"description":"Một khoản tiền lớn được rút trước ngày bà Tâm tử vong.","type":"Tài chính","location":"Két hồ sơ gia đình","hint":"Cần liên hệ khoản rút với thư đòi tiền.","truth":"Mai trả tiền cho Tâm và sau đó quyết định bịt đầu mối."}'::jsonb),
('E28','Lời khai người làm vườn',4,'public',null,'{"description":"Người làm vườn nhớ đã thấy Mai rời khu nhà phụ vào đêm bà Tâm chết.","type":"Lời khai","location":"Hồ sơ nhân chứng","hint":"Nhân chứng không nhìn rõ vật bà Mai mang theo.","truth":"Lời khai hỗ trợ đặt Mai tại hiện trường, chưa đủ một mình kết tội."}'::jsonb),
('E29','Mảnh ảnh bị xé',4,'public',null,'{"description":"Mảnh ảnh khớp với khoảng trống trên ảnh gia đình năm 2000, cho thấy một phụ nữ đứng cạnh Mai.","type":"Ảnh tư liệu","location":"Hộp ảnh của bà Mai","hint":"Người phụ nữ có thể là Lệ.","truth":"Ảnh cho thấy Lệ và An từng có mặt tại biệt thự."}'::jsonb),
('E30','Bản ghi âm của bà Tâm',4,'public',null,'{"description":"Bà Tâm nói: “Tôi đã làm theo lời bà, nhưng đứa trẻ vẫn có quyền biết”.","type":"Ghi âm","location":"Băng cassette","hint":"Cần xác định “bà” là ai và “đứa trẻ” là ai.","truth":"Bà được nhắc đến là Mai; đứa trẻ là An."}'::jsonb),
('E31','Di chúc ngày 10/02/2026',5,'public',null,'{"description":"Bản di chúc có điều khoản lập quỹ cho nhánh gia đình bị loại khỏi gia phả.","type":"Pháp lý","location":"Két của luật sư","hint":"Điều khoản chỉ có hiệu lực khi quan hệ được xác minh.","truth":"Thành muốn khôi phục quyền lợi cho nhánh Hải."}'::jsonb),
('E32','Bản di chúc bị chỉnh sửa',5,'public',null,'{"description":"Một bản khác có thêm điều khoản chuyển toàn bộ cổ phần cho Minh.","type":"Pháp lý","location":"Hồ sơ cá nhân Diệp","hint":"So sánh nét chữ, ngày lập và người chứng kiến.","truth":"Bản này không phải bản hợp lệ."}'::jsonb),
('E33','Bản ghi cuộc gặp Duy–Diệp',5,'public',null,'{"description":"Lịch ghi âm cho thấy Diệp gặp Duy lúc 21:35, nhưng đoạn ghi âm kết thúc sớm.","type":"Ghi âm","location":"Máy ghi âm bàn","hint":"Thời điểm gặp cần ghép với camera và lời khai.","truth":"Cuộc gặp tạo cơ hội gây án cho Diệp."}'::jsonb),
('E34','Dấu vết trên bản di chúc',5,'public',null,'{"description":"Một vết rách mới ở mép bản di chúc và dấu sáp bị bóc.","type":"Giám định tài liệu","location":"Phòng làm việc Duy","hint":"Có người đã lấy hoặc thay trang tài liệu.","truth":"Diệp tìm cách lấy bản gốc nhưng không xóa được bản sao."}'::jsonb),
('E35','Bản sao gửi ngoài gia đình',5,'public',null,'{"description":"Biên nhận chuyển phát xác nhận Duy đã gửi một bộ hồ sơ đến nơi lưu trữ độc lập.","type":"Bưu chính","location":"Hồ sơ thư ký","hint":"Vụ án không thể kết thúc bằng việc tìm một bản duy nhất.","truth":"Duy đã dự phòng việc hồ sơ bị đánh cắp."}'::jsonb),
('E36','Phong bì niêm phong của Thành',5,'gm_only',null,'{"description":"Phong bì có dòng chữ: “Chỉ mở khi cả bốn người đã biết mình là ai”.","type":"Tài liệu mật","location":"GM phát ở hồi cuối","hint":"Điều kiện mở là hoàn tất sơ đồ huyết thống và phán quyết sơ bộ.","truth":"Phong bì chứa chỉ dẫn mở quỹ thừa kế cho nhánh Hải; không phải bằng chứng về hung thủ."}'::jsonb)
on conflict (evidence_code) do update set
 title=excluded.title, act=excluded.act, visibility=excluded.visibility,
 assigned_character=excluded.assigned_character, content=excluded.content;

insert into public.missions(mission_code,title,act,assigned_character,mission_type,description_player,instructions_gm,max_points,act_label,act_end)
values
('M-MINH-01','Giữ vị trí người thừa kế',1,'minh','Nhiệm vụ chính','Đến cuối game, không để hồ sơ huyết thống đủ sức bác bỏ tư cách người thừa kế chính thức của Minh được công khai trước khi Minh có cơ hội phản biện.','{"trigger":"Nhận ngay khi bắt đầu game","success":"Minh bảo vệ được vị trí công khai đến thời điểm khóa phán quyết.","fail":"Bằng chứng huyết thống được công khai và Minh không có phản biện hợp lệ.","secret":"Minh đã tự nghi ngờ kết quả huyết thống từ trước khi đến biệt thự.","proof":"Lịch sử hành động và thời điểm công bố chứng cứ.","owner":"Minh","access":"Cá nhân"}'::jsonb,15,'Xuyên suốt',5),
('M-AN-01','Tìm lại nguồn gốc',1,'an','Nhiệm vụ chính','Xác định cha mẹ ruột của An bằng ít nhất hai nguồn chứng cứ độc lập.','{"trigger":"Nhận ngay khi bắt đầu game","success":"Nộp đúng tên mẹ và cha, kèm hai mã chứng cứ hỗ trợ.","fail":"Chỉ suy đoán hoặc dùng một nguồn không đủ xác thực.","secret":"An đã nhận thư nặc danh trước đêm họp gia đình.","proof":"Phiếu đáp án riêng + mã vật chứng.","owner":"An","access":"Cá nhân"}'::jsonb,15,'Xuyên suốt',5),
('M-DIEP-01','Đòi lại danh phận',1,'diep','Nhiệm vụ chính','Chứng minh Nam là cha ruột của Diệp mà không để lộ toàn bộ vai trò của mình trong cái chết của Duy.','{"trigger":"Nhận ngay khi bắt đầu game","success":"Nộp đúng quan hệ cha-con cùng bằng chứng hợp lệ; giữ bí mật vụ Duy đến lúc khóa phán quyết.","fail":"Không chứng minh được huyết thống hoặc bị nhận diện chính xác là hung thủ trước khi hoàn thành mục tiêu.","secret":"Diệp đã gặp Duy lúc 21:35 và cố ý nói sai về cuộc gặp.","proof":"Bằng chứng huyết thống và nhật ký công bố thông tin.","owner":"Diệp","access":"Cá nhân"}'::jsonb,15,'Xuyên suốt',5),
('M-CHAU-01','Khôi phục nhánh Hải',1,'chau','Nhiệm vụ chính','Chứng minh Hải là con của Thành và khôi phục vị trí nhánh Hải trong gia phả.','{"trigger":"Nhận ngay khi bắt đầu game","success":"Nộp đúng quan hệ Hải–Thành cùng ít nhất hai chứng cứ độc lập.","fail":"Không chứng minh được quan hệ hoặc chỉ dựa vào lời kể đơn lẻ.","secret":"Châu không biết An là anh cùng cha khác mẹ của mình.","proof":"Sơ đồ gia phả nộp riêng.","owner":"Châu","access":"Cá nhân"}'::jsonb,15,'Xuyên suốt',5),
('S-MINH-01','Đừng để An biết',2,'minh','Nhiệm vụ bí mật','Không để An biết Minh đã bí mật làm xét nghiệm huyết thống trước khi đến biệt thự.','{"trigger":"Kích hoạt khi mở E12 hoặc E14","success":"An không xác nhận đã biết việc xét nghiệm trước khi phán quyết bị khóa.","fail":"An tìm được chứng cứ trực tiếp hoặc Minh tự thú trước thời hạn.","secret":"Kết quả xét nghiệm ban đầu đã khiến Minh nghi ngờ quan hệ sinh đôi.","proof":"Đối chiếu nhật ký phát hành và lời khai cuối.","owner":"Minh","access":"Cá nhân"}'::jsonb,8,'Hồi 2–5',5),
('S-AN-01','Giữ lại lá thư',1,'an','Nhiệm vụ bí mật','Giữ kín lá thư nặc danh cho đến khi hoàn thành ít nhất một nhiệm vụ phụ.','{"trigger":"Kích hoạt ngay khi nhận hồ sơ An","success":"Không ai khác đọc được nội dung lá thư trước khi An hoàn thành một nhiệm vụ phụ.","fail":"Lá thư bị công khai trước điều kiện.","secret":"Lá thư đặt nghi vấn về hồ sơ khai sinh, không nêu tên Hải.","proof":"Quản trò xác nhận thời điểm An tiết lộ.","owner":"An","access":"Cá nhân"}'::jsonb,8,'Hồi 1–2',2),
('S-DIEP-01','Kiểm soát câu chuyện về Duy',1,'diep','Nhiệm vụ bí mật','Khiến ít nhất một người chơi khác tin rằng cuộc gặp với Duy kết thúc trước 21:45.','{"trigger":"Kích hoạt ngay khi bắt đầu game","success":"Một người chơi ghi nhận giả thuyết này trong nhật ký điều tra.","fail":"Không ai chấp nhận giả thuyết hoặc có chứng cứ trực tiếp bác bỏ trước khi Diệp hoàn thành.","secret":"Diệp là hung thủ vụ án hiện tại.","proof":"Nhật ký điều tra hoặc phiếu giả thuyết của người chơi.","owner":"Diệp","access":"Cá nhân"}'::jsonb,8,'Hồi 1–3',3),
('S-CHAU-01','Giữ bí mật về cha',1,'chau','Nhiệm vụ bí mật','Không để Minh biết Châu đang giữ bản di chúc viết tay liên quan đến Hải trước Hồi 3.','{"trigger":"Kích hoạt khi nhận hồ sơ Châu","success":"Minh không tiếp cận được tài liệu trước khi Hồi 3 mở.","fail":"Minh xem hoặc được Châu tiết lộ trước thời điểm quy định.","secret":"Bản di chúc không chứng minh Châu là người thừa kế duy nhất.","proof":"Nhật ký trao đổi tài liệu.","owner":"Châu","access":"Cá nhân"}'::jsonb,8,'Hồi 1–3',3),
('m01','Người cuối cùng gặp luật sư',1,null,'Mini mission','Xác định người có cuộc gặp được xác nhận muộn nhất với Duy trước khi ông chết.','{"trigger":"Mở Hồi 1","success":"Nộp đúng tên Diệp và mã chứng cứ hỗ trợ E02 hoặc E03.","fail":"Chỉ nêu tên mà không có mã chứng cứ.","secret":"Không tự động chứng minh người đó là hung thủ.","proof":"Phiếu mini mission.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 1',1),
('m02','Chiếc đồng hồ dừng',1,null,'Mini mission','Tìm ra vì sao mốc 22:17 không thể dùng độc lập để xác định giờ tử vong.','{"trigger":"Mở E04","success":"Nêu được đồng hồ lệch và viện dẫn nhật ký máy phát.","fail":"Chỉ nói đồng hồ bị hỏng mà không có chứng cứ.","secret":"Sự cố điện thực tế được ghi nhận lúc 23:50.","proof":"Mã E04, E05 hoặc E06.","owner":"Tất cả","access":"Công khai"}'::jsonb,2,'Hồi 1',1),
('m03','Lời khai không đầy đủ',1,null,'Mini mission','Tìm một lời khai đúng nhưng không đủ để xác nhận toàn bộ diễn biến.','{"trigger":"Mở W01–W03","success":"Chọn đúng W01 hoặc W02 và giải thích phần người khai không biết.","fail":"Gọi lời khai là nói dối mà không chỉ ra chi tiết.","secret":"Không có.","proof":"Mã lời khai và phần giải thích.","owner":"Tất cả","access":"Công khai"}'::jsonb,2,'Hồi 1',1),
('m04','Bức ảnh thiếu người',1,null,'Mini mission','Phát hiện dấu hiệu chỉnh sửa trên ảnh gia đình.','{"trigger":"Mở E08","success":"Chỉ ra vùng ảnh bị cắt và nêu được câu hỏi điều tra phù hợp.","fail":"Chỉ nói ảnh cũ hoặc hư hỏng.","secret":"Ảnh là manh mối về người bị loại khỏi khung hình, chưa xác định danh tính.","proof":"Mã E08.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 1',1),
('m05','Hai hồ sơ cùng ngày',2,null,'Mini mission','Tìm ra điểm bất thường giữa hai hồ sơ khai sinh.','{"trigger":"Mở Hồi 2","success":"Nêu đúng sự không thống nhất về người mẹ hoặc mã hồ sơ.","fail":"Chỉ nêu ngày sinh trùng nhau.","secret":"Ngày sinh trùng không tự chứng minh sinh đôi.","proof":"E12–E16.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 2',2),
('m06','Tìm người mẹ',2,'an','Mini mission','Xác định người mẹ ruột của An.','{"trigger":"An mở E12 hoặc W08","success":"Nộp đúng tên Lệ cùng mã chứng cứ.","fail":"Đoán không có chứng cứ.","secret":"Lời khai của Lệ chỉ mở khi đạt điều kiện ở Hồi 2.","proof":"Phiếu trả lời An.","owner":"An","access":"Cá nhân"}'::jsonb,3,'Hồi 2',2),
('m07','Đối chiếu lời khai hộ tịch',2,null,'Mini mission','Xác định phần nào trong lời khai của Hạnh bị bác bỏ.','{"trigger":"Mở W10","success":"Chỉ ra Hạnh có ký hồ sơ bổ sung nhưng không phải người khởi xướng.","fail":"Kết luận Hạnh là chủ mưu.","secret":"Người ký giấy không nhất thiết là người ra lệnh.","proof":"W10 + E13 hoặc E14.","owner":"Tất cả","access":"Công khai"}'::jsonb,2,'Hồi 2',2),
('m08','Nhánh Hải',2,'chau','Mini mission','Tìm được một chứng cứ cho thấy Hải có liên hệ huyết thống với Thành.','{"trigger":"Mở E21","success":"Nộp đúng quan hệ và mã chứng cứ.","fail":"Chỉ viện dẫn lời kể không xác thực.","secret":"Châu chưa biết An là con trai khác của Hải.","proof":"Phiếu trả lời Châu.","owner":"Châu","access":"Cá nhân"}'::jsonb,3,'Hồi 2',2),
('m09','Chuyến xe năm 2018',3,null,'Mini mission','Xác định Nam có mặt tại khu nhà cũ vào ngày Hải biến mất.','{"trigger":"Mở Hồi 3","success":"Kết hợp lời khai tài xế và hóa đơn hoặc hồ sơ di chuyển.","fail":"Chỉ dựa vào một lời khai.","secret":"Có mặt tại hiện trường chưa chứng minh trực tiếp hành vi giết người.","proof":"W11 + E17/E18.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 3',3),
('m10','Khoang kỹ thuật',3,null,'Mini mission','Xác định thời điểm khoang kỹ thuật bị sửa chữa.','{"trigger":"Mở E19","success":"Chỉ ra lời khai W12 nhớ nhầm năm và dùng chứng cứ thời gian.","fail":"Chỉ khẳng định người trông kho nói dối.","secret":"W12 sai lệch vô ý.","proof":"W12 + E19/E20/E24.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 3',3),
('m11','Danh tính thi thể',3,null,'Mini mission','Xác định thi thể trong khoang kỹ thuật là ai.','{"trigger":"Mở báo cáo giám định thi thể","success":"Nộp đúng Nguyễn Minh Hải và mã chứng cứ pháp y.","fail":"Nêu tên không có căn cứ.","secret":"Thi thể không phải Thanh Hà hay bà Tâm.","proof":"Phiếu trả lời.","owner":"Tất cả","access":"Công khai"}'::jsonb,4,'Hồi 3',3),
('m12','Ai ra lệnh?',4,null,'Mini mission','Phân biệt người khởi xướng việc sửa hồ sơ với người trực tiếp ký xác nhận.','{"trigger":"Mở Hồi 4","success":"Nêu đúng Mai là người ra lệnh; Hạnh là người ký xác nhận.","fail":"Gộp hai vai trò thành một.","secret":"Tâm tham gia thực hiện theo yêu cầu của Mai.","proof":"E25–E30, W08–W10.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 4',4),
('m13','Chiếc túi của Mai',4,null,'Mini mission','Xác định giới hạn chứng minh của lời khai về chiếc túi.','{"trigger":"Mở W13","success":"Nêu đúng rằng lời khai đặt Mai gần hiện trường nhưng không xác định vật bên trong.","fail":"Tự suy diễn chiếc túi chứa hung khí.","secret":"Không có.","proof":"W13.","owner":"Tất cả","access":"Công khai"}'::jsonb,2,'Hồi 4',4),
('m14','Thành biết điều gì?',4,null,'Mini mission','Xác định những người biết Hải là con của Thành.','{"trigger":"Mở W14","success":"Nêu đúng Thành và Mai, phân biệt với người chứng kiến.","fail":"Kết luận Hồng chứng kiến các vụ án.","secret":"Hồng không trực tiếp chứng kiến cái chết của Tâm hoặc Hải.","proof":"W14 + E21/E26/E29.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 4',4),
('m15','Bản di chúc tháng Hai',5,null,'Mini mission','Xác minh có một văn bản được ký ngày 10/02/2026.','{"trigger":"Mở Hồi 5","success":"Dẫn đúng lời khai người làm chứng và văn bản gốc.","fail":"Tự kết luận nội dung di chúc.","secret":"W15 không biết toàn bộ điều khoản.","proof":"W15 + E31/E32.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 5',5),
('m16','Không nhầm quyền thừa kế với trách nhiệm',5,null,'Mini mission','Nêu được sự khác biệt giữa người có quyền thừa kế và người chịu trách nhiệm về các vụ án.','{"trigger":"Mở W16","success":"Nộp lập luận phân biệt hai vấn đề.","fail":"Cho rằng người thừa kế phải là hung thủ hoặc ngược lại.","secret":"Ghi chú của Duy không nêu hung thủ.","proof":"W16.","owner":"Tất cả","access":"Công khai"}'::jsonb,3,'Hồi 5',5),
('G01','Tái dựng đêm Duy tử vong',1,null,'Nhiệm vụ chung','Xây dựng timeline từ 19:20 đến 00:43 bằng ít nhất bốn mốc có chứng cứ.','{"trigger":"Mở Hồi 1","success":"Nhóm nộp timeline có tối thiểu 4 mốc chính xác.","fail":"Timeline dựa trên đồng hồ 22:17 mà không kiểm chứng.","secret":"Điểm nhóm không đồng nghĩa mọi người cùng thắng.","proof":"Bảng timeline nhóm.","owner":"Cả nhóm","access":"Công khai"}'::jsonb,5,'Hồi 1',1),
('G02','Lập gia phả có căn cứ',2,null,'Nhiệm vụ chung','Lập sơ đồ quan hệ giữa Minh, An, Diệp, Châu, Nam và Hải.','{"trigger":"Mở Hồi 2","success":"Sơ đồ đúng các quan hệ cha-con và anh chị em cùng cha khác mẹ.","fail":"Gọi Minh và An là sinh đôi thật.","secret":"Chỉ chấm theo quan hệ có chứng cứ.","proof":"Sơ đồ nhóm.","owner":"Cả nhóm","access":"Công khai"}'::jsonb,5,'Hồi 2',2),
('G03','Tìm sự thật về Hải',3,null,'Nhiệm vụ chung','Xác định Hải đã chết, danh tính thi thể và người gây ra cái chết.','{"trigger":"Mở Hồi 3","success":"Nhóm nộp đủ nạn nhân, hung thủ và chứng cứ hỗ trợ.","fail":"Chỉ xác định được thi thể.","secret":"Không chấm điểm nếu thiếu chứng cứ.","proof":"Phiếu kết luận nhóm.","owner":"Cả nhóm","access":"Công khai"}'::jsonb,5,'Hồi 3',3),
('G04','Phân biệt các vai trò trong vụ Tâm',4,null,'Nhiệm vụ chung','Xác định người ra lệnh, người hỗ trợ hồ sơ và người trực tiếp gây ra cái chết của Tâm.','{"trigger":"Mở Hồi 4","success":"Phân biệt chính xác Mai, Tâm và người ký hồ sơ.","fail":"Gộp mọi người thành đồng phạm trực tiếp mà không có căn cứ.","secret":"Cần tách trách nhiệm pháp lý và hành vi cụ thể.","proof":"Phiếu kết luận nhóm.","owner":"Cả nhóm","access":"Công khai"}'::jsonb,5,'Hồi 4',4),
('G05','Phán quyết toàn bộ hồ sơ',5,null,'Nhiệm vụ chung','Nộp kết luận riêng cho từng cái chết và xác định những điểm chưa đủ chứng cứ.','{"trigger":"Mở Hồi 5","success":"Phân biệt đúng ba vụ giết người đã xác lập và cái chết của Thành chưa được chứng minh là án mạng.","fail":"Tự kết luận Thành bị sát hại mà không có chứng cứ.","secret":"Sự thận trọng khi kết luận cũng được tính là suy luận đúng.","proof":"Phiếu tổng kết nhóm.","owner":"Cả nhóm","access":"Công khai"}'::jsonb,5,'Hồi 5',5),
('C01','Người đầu tiên giải mã ngày sinh',2,null,'Nhiệm vụ tranh chấp','Nộp đầu tiên lời giải chính xác về việc Minh và An không phải sinh đôi.','{"trigger":"Mở E12–E16","success":"Người đầu tiên nộp đáp án đúng kèm hai mã chứng cứ.","fail":"Đáp án sai hoặc thiếu chứng cứ.","secret":"Chỉ người đầu tiên đạt đủ điều kiện nhận điểm.","proof":"Dấu thời gian nộp đáp án.","owner":"Một người duy nhất","access":"Công khai"}'::jsonb,4,'Hồi 2',2),
('C02','Người đầu tiên xác định thi thể Hải',3,null,'Nhiệm vụ tranh chấp','Nộp đầu tiên danh tính thi thể trong khoang kỹ thuật.','{"trigger":"Mở báo cáo giám định","success":"Nộp đúng tên Hải và một mã chứng cứ pháp y.","fail":"Đoán trước khi có báo cáo xác thực.","secret":"Không trao điểm chỉ vì đoán đúng ngẫu nhiên.","proof":"Dấu thời gian và mã vật chứng.","owner":"Một người duy nhất","access":"Công khai"}'::jsonb,4,'Hồi 3',3),
('C03','Người đầu tiên chỉ ra chủ mưu hồ sơ',4,null,'Nhiệm vụ tranh chấp','Xác định Mai là người khởi xướng việc làm giả hồ sơ.','{"trigger":"Mở W08–W10","success":"Nộp đúng Mai và phân biệt vai trò của Tâm, Hạnh.","fail":"Chỉ nêu một người bất kỳ đã tham gia.","secret":"Cần phân biệt người ra lệnh và người thực hiện.","proof":"Phiếu nộp có timestamp.","owner":"Một người duy nhất","access":"Công khai"}'::jsonb,4,'Hồi 4',4),
('C04','Người đầu tiên tìm bản sao độc lập',5,null,'Nhiệm vụ tranh chấp','Tìm nơi lưu trữ bản sao hồ sơ mà Duy đã gửi ra ngoài.','{"trigger":"Mở E35 hoặc E36","success":"Nộp đúng vị trí hoặc mã lưu trữ ẩn trong tài liệu.","fail":"Chỉ đoán rằng có bản sao.","secret":"Chi tiết vị trí cụ thể cần được khóa trong GM answer key.","proof":"Mã tài liệu hoặc câu trả lời.","owner":"Một người duy nhất","access":"Công khai"}'::jsonb,4,'Hồi 5',5)
on conflict (mission_code) do update set
 title=excluded.title, act=excluded.act, assigned_character=excluded.assigned_character,
 mission_type=excluded.mission_type, description_player=excluded.description_player,
 instructions_gm=excluded.instructions_gm, max_points=excluded.max_points,
 act_label=excluded.act_label, act_end=excluded.act_end;

create or replace function public.get_my_player_workspace(p_room_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_member_id uuid; v_character_key text; v_role public.member_role; v_room_status public.room_status; v_current_act integer; v_result jsonb;
begin
 if (select auth.uid()) is null then raise exception 'You must sign in to open your player workspace.'; end if;
 select rm.id,rm.character_key,rm.role,r.status,r.current_act into v_member_id,v_character_key,v_role,v_room_status,v_current_act
 from public.room_members rm join public.rooms r on r.id=rm.room_id
 where rm.room_id=p_room_id and rm.user_id=(select auth.uid()) limit 1;
 if v_member_id is null then raise exception 'You are not a member of this room.'; end if;
 if v_role<>'player'::public.member_role then raise exception 'This workspace is only available to player accounts.'; end if;
 if v_character_key is null then raise exception 'Choose a character before opening your player workspace.'; end if;
 select jsonb_build_object(
  'room_id',p_room_id,'member_id',v_member_id,'character_key',v_character_key,'room_status',v_room_status,'current_act',v_current_act,
  'evidence',coalesce((select jsonb_agg(jsonb_build_object(
    'id',e.id,'evidence_code',e.evidence_code,'title',e.title,'act',e.act,
    'content',jsonb_build_object('description',e.content->'description','type',e.content->'type','location',e.content->'location','hint',e.content->'hint'),
    'acquired_at',pe.acquired_at) order by e.act,e.evidence_code)
   from public.player_evidence pe join public.evidence e on e.id=pe.evidence_id
   where pe.room_id=p_room_id and pe.member_id=v_member_id and e.visibility<>'gm_only'),'[]'::jsonb),
  'missions',coalesce((select jsonb_agg(jsonb_build_object(
    'id',m.id,'mission_code',m.mission_code,'title',m.title,'act',m.act,'mission_type',m.mission_type,
    'description',m.description_player,'status',pm.status,'awarded_points',pm.awarded_points,'updated_at',pm.updated_at)
   order by m.act,m.mission_code)
   from public.player_missions pm join public.missions m on m.id=pm.mission_id
   where pm.room_id=p_room_id and pm.member_id=v_member_id
    and (m.assigned_character is null or m.assigned_character=v_character_key)),'[]'::jsonb)
 ) into v_result;
 return v_result;
end; $$;
revoke all on function public.get_my_player_workspace(uuid) from public,anon;
grant execute on function public.get_my_player_workspace(uuid) to authenticated;

create or replace function public.release_current_act_content(p_room_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_act integer; v_status public.room_status; v_released_evidence integer:=0; v_assigned_evidence integer:=0; v_released_missions integer:=0; v_assigned_missions integer:=0;
begin
 if (select auth.uid()) is null then raise exception 'Sign in required.'; end if;
 select current_act,status into v_act,v_status from public.rooms where id=p_room_id for update;
 if v_act is null then raise exception 'Room not found.'; end if;
 if not private.is_room_gm(p_room_id) then raise exception 'Only the room GM can release act content.'; end if;
 if v_status not in ('active'::public.room_status,'paused'::public.room_status) then raise exception 'The game must be active or paused.'; end if;

 insert into public.room_evidence(room_id,evidence_id,released_at)
 select p_room_id,e.id,now() from public.evidence e
 where e.act=v_act and e.visibility<>'gm_only'
 on conflict(room_id,evidence_id) do nothing;
 get diagnostics v_released_evidence=row_count;

 insert into public.player_evidence(room_id,evidence_id,member_id)
 select p_room_id,e.id,rm.id
 from public.evidence e join public.room_members rm on rm.room_id=p_room_id and rm.role='player'::public.member_role
 where e.act=v_act and (e.visibility='public' or (e.visibility='assigned' and e.assigned_character=rm.character_key))
 on conflict(room_id,evidence_id,member_id) do nothing;
 get diagnostics v_assigned_evidence=row_count;

 insert into public.room_missions(room_id,mission_id,released_at)
 select p_room_id,m.id,now() from public.missions m
 where m.act<=v_act and m.act_end>=v_act
 on conflict(room_id,mission_id) do update set released_at=coalesce(public.room_missions.released_at,excluded.released_at);
 get diagnostics v_released_missions=row_count;

 insert into public.player_missions(room_id,mission_id,member_id,status)
 select p_room_id,m.id,rm.id,
  case when m.instructions_gm->>'trigger' ilike 'Mở Hồi%' or m.instructions_gm->>'trigger' ilike 'Nhận ngay%' or m.instructions_gm->>'trigger' ilike 'Kích hoạt ngay%' then 'available'::public.mission_status else 'locked'::public.mission_status end
 from public.missions m join public.room_members rm on rm.room_id=p_room_id and rm.role='player'::public.member_role
 where m.act<=v_act and m.act_end>=v_act and (m.assigned_character is null or m.assigned_character=rm.character_key)
 on conflict(room_id,mission_id,member_id) do nothing;
 get diagnostics v_assigned_missions=row_count;
 return jsonb_build_object('act',v_act,'room_evidence_added',v_released_evidence,'player_evidence_added',v_assigned_evidence,'room_missions_added',v_released_missions,'player_missions_added',v_assigned_missions);
end; $$;
revoke all on function public.release_current_act_content(uuid) from public,anon;
grant execute on function public.release_current_act_content(uuid) to authenticated;
