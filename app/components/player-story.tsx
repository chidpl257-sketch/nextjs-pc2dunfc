'use client';

import { useState } from 'react';

const CHAPTERS: Record<number, {title:string; intro:string; scene:string; goal:string; steps:string[]}> = {
  1: {
    title:'Đêm hồ sơ bị đánh tráo',
    intro:'Ngày 12/12/2026, bốn người được mời đến Dinh Bạch Tùng để nghe công bố hồ sơ thừa kế của Vũ Bách. Trước giờ công bố, luật sư Trịnh Gia Bảo được phát hiện đã chết trong phòng lưu trữ. Đồng hồ dừng ở 22:43, camera mất tín hiệu, còn nhật ký cửa ghi nhận một lượt ra vào muộn bất thường.',
    scene:'Một bức ảnh gia đình bị xé mất góc. Một bản di chúc có dấu sáp bị bóc. Trên mảnh giấy nhàu là bốn cái tên: Khải, Khang, Yên và Lam.',
    goal:'Tái dựng những gì xảy ra trong đêm, xác định ai có cơ hội tiếp cận Gia Bảo và phân biệt chứng cứ thật với dấu vết bị dàn dựng.',
    steps:['Đọc hồ sơ nhân vật và mục tiêu riêng của mình.','Mở các vật chứng và lời khai được phát cho bạn.','Nhận nhiệm vụ cá nhân hoặc nhiệm vụ chung.','Trao đổi với ba người còn lại, ghép các mốc thời gian.','Khi hoàn thành nhiệm vụ, đánh dấu hoàn thành để hệ thống ghi nhận điểm.']
  },
  2: {
    title:'Hai đứa trẻ, hai hồ sơ',
    intro:'Những giấy tờ hộ tịch tại Vạn Khang Group không khớp với sổ sinh của hai bệnh viện. Khải và Khang được cả gia đình tin là anh em sinh đôi, nhưng các dấu vết về ngày cấp lại, người ký và nơi sinh đang kể một câu chuyện khác.',
    scene:'Một giấy khai sinh có thể hợp lệ trên giấy tờ mà vẫn che giấu một lịch sử khác. Một khoản thanh toán cũ và lá thư chưa gửi có thể làm đảo lộn cả gia phả.',
    goal:'Tìm nguồn gốc của Khang, xác định ai đã can thiệp vào hồ sơ và dựng lại quan hệ huyết thống bằng ít nhất hai nguồn độc lập.',
    steps:['Đọc vật chứng và lời khai mới của Hồi 2.','Đối chiếu giấy khai sinh với sổ sinh gốc.','Kiểm tra khoản thanh toán và người có quyền yêu cầu sửa hồ sơ.','Chia sẻ kết luận nhưng cân nhắc thời điểm tiết lộ bí mật riêng.']
  },
  3: {
    title:'Người mất tích dưới nền nhà',
    intro:'Một hồ sơ cũ dẫn cả nhóm đến khu nhà phụ bỏ hoang ở Việt Quang. Vũ Trọng, người được cho là đã rời khỏi gia đình năm 2019, có thể chưa từng rời đi. Một chuyến xe, hóa đơn sửa nền và khoang kỹ thuật bị xóa khỏi bản vẽ khiến vụ mất tích mang dáng dấp của một vụ án.',
    scene:'Tài xế xác nhận chuyến đi nhưng không chứng kiến cuộc gặp. Người trông kho nhớ sai năm sửa chữa. Dưới nền bê tông có một khoảng trống không xuất hiện trên bản vẽ mới.',
    goal:'Xác định thi thể, dựng lại lần cuối Trọng được nhìn thấy và chỉ ra giới hạn của từng lời khai.',
    steps:['Mở các vật chứng và lời khai Hồi 3.','Ghép lịch trình chuyến xe với hóa đơn sửa chữa.','Đối chiếu sơ đồ cũ với ảnh hiện trường và hồ sơ pháp y.','Phân biệt người có mặt tại hiện trường với người trực tiếp gây án.']
  },
  4: {
    title:'Người phụ nữ trong bức ảnh rách',
    intro:'Một cái chết được ghi nhận là tai nạn vào năm 2000 bị xem xét lại. Hồ sơ của bà Ngọc Hòa, khoản tiền rút trước ngày bà chết và mảnh ảnh vừa tìm thấy cho thấy bà từng biết chuyện một đứa trẻ bị đổi danh tính.',
    scene:'Người khởi xướng việc sửa hồ sơ, người giúp hoàn thiện giấy tờ và người có mặt trong đêm xảy ra cái chết không nhất thiết là cùng một người.',
    goal:'Làm rõ vai trò của Cúc, Ngọc Hòa và người ký xác nhận hồ sơ; đồng thời xác định ai được lợi từ việc xóa một nhánh gia đình.',
    steps:['Đọc hồ sơ vụ bà Ngọc Hòa.','Đối chiếu thư đòi tiền, sổ chi tiêu và bản ghi âm.','Tách biệt người ra lệnh, người tiếp tay và người trực tiếp gây án.','Không biến một lời khai chưa đầy đủ thành kết luận chắc chắn.']
  },
  5: {
    title:'Bốn người, một gia phả bị xóa',
    intro:'Bản sao hồ sơ được gửi ra ngoài gia đình đã quay trở lại. Di chúc tháng Hai có hai phiên bản, còn phong bì niêm phong của Vũ Bách chỉ được mở khi cả bốn người hiểu mình thực sự thuộc về nhánh nào.',
    scene:'Quyền thừa kế không đồng nghĩa với vô tội. Bí mật huyết thống không tự động chứng minh động cơ giết người. Và một cái chết chưa đủ chứng cứ vẫn phải được để ngỏ.',
    goal:'Đưa ra phán quyết cho từng vụ việc, xác định trách nhiệm dựa trên chứng cứ và quyết định những bí mật nào sẽ được công khai.',
    steps:['Đọc lại toàn bộ vật chứng và lời khai đã mở.','Hoàn thành nhiệm vụ tổng kết của nhóm.','Cùng thống nhất kết luận cuối về nghi phạm, động cơ và diễn biến.','Mỗi người bỏ phiếu chuyển hồi; cần ít nhất 3/4 phiếu để mở bước tiếp theo.']
  }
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
      <div className="story-steps"><p className="muted">Bốn người tự điều tra và tự thống nhất kết luận. Không có quản trò đứng ngoài cuộc.</p>{chapter.steps.map((step,i)=><div className="story-step" key={step}><span>{i+1}</span><p>{step}</p></div>)}<div className="story-shortcuts"><button onClick={()=>onJump('player-missions')}>Đi tới nhiệm vụ</button><button onClick={()=>onJump('player-evidence')}>Xem vật chứng</button><button onClick={()=>onJump('player-witnesses')}>Xem lời khai</button></div></div>}
  </section>;
}
