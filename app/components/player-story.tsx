'use client';

import { useState } from 'react';

const CHAPTERS: Record<number, {title:string; intro:string; scene:string; goal:string; steps:string[]}> = {
  1: { title:'Đêm luật sư Duy qua đời', intro:'Ngày 12/12, gia đình tập trung tại biệt thự để nghe công bố hồ sơ thừa kế. Nhưng luật sư Phan Đức Duy được phát hiện đã chết trong phòng làm việc. Chiếc đồng hồ dừng ở 22:17, camera mất tín hiệu, còn những người cuối cùng gặp ông đều có điều muốn giấu.', scene:'Một bức ảnh gia đình bị xé mất góc. Một bản nháp di chúc chưa được ký. Và bốn cái tên xuất hiện trên mảnh giấy: Minh, An, Diệp, Châu.', goal:'Tìm xem ai gặp Duy, chuyện gì xảy ra trong đêm đó và manh mối nào thực sự đáng tin. Đừng vội kết luận người gặp nạn nhân cuối cùng là hung thủ.', steps:['Đọc hồ sơ nhân vật và bí mật riêng của mình.','Mở từng vật chứng và lời khai được phát cho bạn.','Bấm “Nhận nhiệm vụ” để bắt đầu việc của mình.','Trao đổi với hai người còn lại, ghép các mốc thời gian.','Khi hoàn thành, bấm “Gửi GM xác nhận”.'] },
  2: { title:'Những cái tên không thuộc về gia phả', intro:'Các giấy tờ hộ tịch bắt đầu mâu thuẫn. Có người được ghi nhận là con của một gia đình, nhưng ngày cấp lại và nguồn hồ sơ cho thấy câu chuyện có thể đã bị sắp đặt từ trước.', scene:'Một bản khai sinh không nói hết sự thật. Những mối quan hệ ruột thịt từng bị che giấu đang làm lung lay vị trí của từng người trong gia đình.', goal:'Đối chiếu giấy khai sinh, hồ sơ gốc và lời khai. Phân biệt giấy tờ hợp lệ hiện tại với lịch sử huyết thống thực sự.', steps:['Đọc vật chứng mới của Hồi 2.','Chọn manh mối liên quan đến quan hệ cha mẹ, anh chị em.','Đối chiếu ít nhất hai nguồn độc lập.','Hoàn thành nhiệm vụ cá nhân hoặc nhiệm vụ nhóm đang mở.'] },
  3: { title:'Người biến mất năm 2018', intro:'Cuộc điều tra rời khỏi biệt thự và quay về một khu nhà cũ. Một người tên Hải đã biến mất nhiều năm trước. Lời khai về chuyến xe, khoang kỹ thuật và một thi thể khiến vụ việc không còn chỉ là câu chuyện thừa kế.', scene:'Có người nhớ sai thời điểm. Có người đã đến khu nhà cũ. Nhưng sự hiện diện tại hiện trường không tự động chứng minh một vụ giết người.', goal:'Xác định Hải là ai, chuyện gì đã xảy ra và đâu là điều chứng cứ chưa đủ để khẳng định.', steps:['Mở các vật chứng và lời khai Hồi 3.','Bấm chọn các nhiệm vụ đang mở để nhận.','Ghép lời khai với hồ sơ thời gian và pháp y.','Không kết luận danh tính chỉ từ một lời kể.'] },
  4: { title:'Bí mật của bà Tâm', intro:'Một cái chết cũ từ năm 2000 được xem xét lại. Hồ sơ tai nạn, thư đòi tiền, sổ chi tiêu và bản ghi âm hé lộ việc làm giả hồ sơ về một đứa trẻ.', scene:'Người ra lệnh, người làm giả giấy tờ và người trực tiếp gây ra cái chết có thể không phải cùng một người.', goal:'Tách bạch vai trò của Mai, Tâm và Hạnh. Xác định ai khởi xướng, ai tiếp tay và điều gì được chứng minh bằng tài liệu.', steps:['Đọc hồ sơ vụ bà Tâm.','Chọn nhiệm vụ phân biệt vai trò từng người.','Đối chiếu thư từ, tài chính, ghi âm và lời khai.','Chỉ kết luận trong giới hạn chứng cứ.'] },
  5: { title:'Di chúc cuối cùng', intro:'Những mảnh ghép về ba cái chết, hồ sơ huyết thống và quyền thừa kế được đặt cạnh nhau. Luật sư Duy đã gửi một bản sao ra ngoài trước khi qua đời. Phong bì của ông Thành chỉ được mở khi mọi người biết mình thực sự là ai.', scene:'Người có quyền thừa kế không nhất thiết là người gây án. Và một cái chết chưa được chứng minh là án mạng thì không thể bị đưa vào cùng một kết luận.', goal:'Đưa ra phán quyết có căn cứ, phân biệt từng vụ việc và ghi rõ điều gì vẫn chưa thể xác minh.', steps:['Đọc toàn bộ chứng cứ đã mở.','Hoàn thành nhiệm vụ tổng kết nhóm.','Chọn kết luận cuối về nghi phạm, động cơ, diễn biến và chứng cứ.','Nộp phán quyết để GM khóa ván.'] }
};

export function PlayerStory({ act, onJump }: { act:number; onJump:(id:string)=>void }) {
  const [tab,setTab] = useState<'story'|'how'>('story');
  const chapter = CHAPTERS[Math.min(5,Math.max(1,act))];
  return <section className="story-hub">
    <div className="story-topline"><span className="eyebrow">HỒ SƠ VỤ ÁN · HỒI {act}/5</span><span className="story-chip">ĐANG ĐIỀU TRA</span></div>
    <h2>{chapter.title}</h2>
    <div className="story-tabs">
      <button className={tab==='story'?'active':''} onClick={()=>setTab('story')}>Cốt truyện</button>
      <button className={tab==='how'?'active':''} onClick={()=>setTab('how')}>Tôi phải làm gì?</button>
    </div>
    {tab==='story' ? <div className="story-copy"><p>{chapter.intro}</p><blockquote>{chapter.scene}</blockquote><strong>Mục tiêu hồi này</strong><p>{chapter.goal}</p></div> :
      <div className="story-steps"><p className="muted">Cứ làm theo từng bước. Không cần tự đoán phải bấm vào đâu.</p>{chapter.steps.map((step,i)=><div className="story-step" key={step}><span>{i+1}</span><p>{step}</p></div>)}<div className="story-shortcuts"><button onClick={()=>onJump('player-missions')}>Đi tới nhiệm vụ</button><button onClick={()=>onJump('player-evidence')}>Xem vật chứng</button><button onClick={()=>onJump('player-witnesses')}>Xem lời khai</button></div></div>}
  </section>;
}
