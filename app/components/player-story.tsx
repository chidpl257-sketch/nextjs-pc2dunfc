'use client';

import { useState } from 'react';

type DecisionState = {
  results: Array<{act:number;choice_key:string;vote_count:number;consequence:string}>;
  my_votes: Record<string,string>;
  counts: Record<string,Record<string,number>>;
  branch_clues: Array<{act:number;title:string;text:string}>;
};

const CHAPTERS: Record<number, {title:string; intro:string; scene:string; goal:string; steps:string[]}> = {
  1:{title:'Đêm hồ sơ bị đánh tráo',intro:'Ngày 12/12/2026, bốn người được mời đến Dinh Bạch Tùng để nghe công bố hồ sơ thừa kế của Vũ Bách. Trước giờ công bố, luật sư Trịnh Gia Bảo được phát hiện đã chết trong phòng lưu trữ. Đồng hồ dừng ở 22:43, camera mất tín hiệu, còn nhật ký cửa ghi nhận một lượt ra vào muộn bất thường.',scene:'Một bức ảnh gia đình bị xé mất góc. Một bản di chúc có dấu sáp bị bóc. Trên mảnh giấy nhàu là bốn cái tên: Khải, Khang, Yên và Lam.',goal:'Tái dựng những gì xảy ra trong đêm, xác định ai có cơ hội tiếp cận Gia Bảo và phân biệt chứng cứ thật với dấu vết bị dàn dựng.',steps:['Đọc hồ sơ nhân vật và mục tiêu riêng của mình.','Mở các vật chứng và lời khai được phát cho bạn.','Nhận nhiệm vụ cá nhân hoặc nhiệm vụ chung.','Trao đổi với ba người còn lại, ghép các mốc thời gian.','Khi hoàn thành nhiệm vụ, đánh dấu hoàn thành để hệ thống ghi nhận điểm.']},
  2:{title:'Hai đứa trẻ, hai hồ sơ',intro:'Những giấy tờ hộ tịch tại Vạn Khang Group không khớp với sổ sinh của hai bệnh viện. Khải và Khang được cả gia đình tin là anh em sinh đôi, nhưng các dấu vết về ngày cấp lại, người ký và nơi sinh đang kể một câu chuyện khác.',scene:'Một giấy khai sinh có thể hợp lệ trên giấy tờ mà vẫn che giấu một lịch sử khác. Một khoản thanh toán cũ và lá thư chưa gửi có thể làm đảo lộn cả gia phả.',goal:'Tìm nguồn gốc của Khang, xác định ai đã can thiệp vào hồ sơ và dựng lại quan hệ huyết thống bằng ít nhất hai nguồn độc lập.',steps:['Đọc vật chứng và lời khai mới của Hồi 2.','Đối chiếu giấy khai sinh với sổ sinh gốc.','Kiểm tra khoản thanh toán và người có quyền yêu cầu sửa hồ sơ.','Chia sẻ kết luận nhưng cân nhắc thời điểm tiết lộ bí mật riêng.']},
  3:{title:'Người mất tích dưới nền nhà',intro:'Một hồ sơ cũ dẫn cả nhóm đến khu nhà phụ bỏ hoang ở Việt Quang. Vũ Trọng, người được cho là đã rời khỏi gia đình năm 2019, có thể chưa từng rời đi. Một chuyến xe, hóa đơn sửa nền và khoang kỹ thuật bị xóa khỏi bản vẽ khiến vụ mất tích mang dáng dấp của một vụ án.',scene:'Tài xế xác nhận chuyến đi nhưng không chứng kiến cuộc gặp. Người trông kho nhớ sai năm sửa chữa. Dưới nền bê tông có một khoảng trống không xuất hiện trên bản vẽ mới.',goal:'Xác định thi thể, dựng lại lần cuối Trọng được nhìn thấy và chỉ ra giới hạn của từng lời khai.',steps:['Mở các vật chứng và lời khai Hồi 3.','Ghép lịch trình chuyến xe với hóa đơn sửa chữa.','Đối chiếu sơ đồ cũ với ảnh hiện trường và hồ sơ pháp y.','Phân biệt người có mặt tại hiện trường với người trực tiếp gây án.']},
  4:{title:'Người phụ nữ trong bức ảnh rách',intro:'Một cái chết được ghi nhận là tai nạn vào năm 2000 bị xem xét lại. Hồ sơ của bà Ngọc Hòa, khoản tiền rút trước ngày bà chết và mảnh ảnh vừa tìm thấy cho thấy bà từng biết chuyện một đứa trẻ bị đổi danh tính.',scene:'Người khởi xướng việc sửa hồ sơ, người giúp hoàn thiện giấy tờ và người có mặt trong đêm xảy ra cái chết không nhất thiết là cùng một người.',goal:'Làm rõ vai trò của Cúc, Ngọc Hòa và người ký xác nhận hồ sơ; đồng thời xác định ai được lợi từ việc xóa một nhánh gia đình.',steps:['Đọc hồ sơ vụ bà Ngọc Hòa.','Đối chiếu thư đòi tiền, sổ chi tiêu và bản ghi âm.','Tách biệt người ra lệnh, người tiếp tay và người trực tiếp gây án.','Không biến một lời khai chưa đầy đủ thành kết luận chắc chắn.']},
  5:{title:'Bốn người, một gia phả bị xóa',intro:'Bản sao hồ sơ được gửi ra ngoài gia đình đã quay trở lại. Di chúc tháng Hai có hai phiên bản, còn phong bì niêm phong của Vũ Bách chỉ được mở khi cả bốn người hiểu mình thực sự thuộc về nhánh nào.',scene:'Quyền thừa kế không đồng nghĩa với vô tội. Bí mật huyết thống không tự động chứng minh động cơ giết người. Và một cái chết chưa đủ chứng cứ vẫn phải được để ngỏ.',goal:'Đưa ra phán quyết cho từng vụ việc, xác định trách nhiệm dựa trên chứng cứ và quyết định những bí mật nào sẽ được công khai.',steps:['Đọc lại toàn bộ vật chứng và lời khai đã mở.','Hoàn thành nhiệm vụ tổng kết của nhóm.','Cùng thống nhất kết luận cuối về nghi phạm, động cơ và diễn biến.','Đối chiếu lựa chọn của nhóm với hậu quả đã tích lũy qua các hồi.']}
};

const DECISIONS: Record<number,{question:string;context:string;options:Array<{key:string;label:string;detail:string}>}> = {
  1:{question:'Giữ hồ sơ trong nhà hay gửi bản sao ra ngoài?',context:'Gia Bảo đã chuẩn bị một bộ hồ sơ có thể bị thu hồi. Nhóm chỉ kịp chọn một hướng trước khi gia đình kiểm soát kho lưu trữ.',options:[{key:'protect_records',label:'Giữ bản gốc tại Dinh Bạch Tùng',detail:'Ưu tiên tiếp cận hồ sơ bệnh viện và tài liệu nội bộ. Đổi lại, gia đình biết nhóm đang điều tra.'},{key:'publish_records',label:'Gửi bản sao cho bên lưu trữ độc lập',detail:'Có nguồn đối chiếu bên ngoài, nhưng hồ sơ nội bộ có nguy cơ bị thu hồi.'}]},
  2:{question:'Tin vào dữ liệu bệnh viện hay đối chất người trong nhà?',context:'Hai nguồn đều có thể mở ra sự thật, nhưng nhóm không đủ thời gian theo đuổi cả hai.',options:[{key:'trust_hospital',label:'Theo dấu hồ sơ bệnh viện',detail:'Ưu tiên chứng cứ khách quan. Một số nhân chứng gia đình có thể khép lại.'},{key:'trust_family',label:'Đối chất người trong gia đình',detail:'Có cơ hội lấy lời khai trực tiếp, nhưng nhân chứng có thể rút lại hợp tác.'}]},
  3:{question:'Công khai hiện trường hay giữ kín để điều tra?',context:'Khu nền nhà có thể chứa bằng chứng quan trọng. Cách xử lý sẽ quyết định ai biết nhóm đã tìm ra nơi này.',options:[{key:'expose_site',label:'Công khai và bảo toàn hiện trường',detail:'Ưu tiên giám định độc lập, nhưng người liên quan sẽ biết bí mật đã bị phát hiện.'},{key:'preserve_site',label:'Giữ kín hiện trường',detail:'Có thêm cơ hội lấy lời khai kín, nhưng một phần giám định độc lập có thể bị bỏ lỡ.'}]},
  4:{question:'Công khai nghi vấn về Cúc ngay lúc này?',context:'Nhóm đã có nhiều dấu hiệu nhưng chưa đủ để kết luận. Một lời buộc tội sớm có thể khiến người khác hành động trước.',options:[{key:'accuse_cuc',label:'Đối chất và công khai nghi vấn',detail:'Tạo áp lực buộc Cúc phản ứng, nhưng Yên sẽ biết nhóm đang tiến gần bí mật.'},{key:'wait_for_proof',label:'Chờ thêm chứng cứ rồi mới đối chất',detail:'Giữ được yếu tố bất ngờ và cơ hội tìm bản ghi gốc, nhưng mất thời gian.'}]}
};

const LABELS:Record<string,string> = {protect_records:'Giữ hồ sơ tại nhà',publish_records:'Gửi bản sao ra ngoài',trust_hospital:'Theo hồ sơ bệnh viện',trust_family:'Đối chất gia đình',expose_site:'Công khai hiện trường',preserve_site:'Giữ kín hiện trường',accuse_cuc:'Công khai nghi vấn về Cúc',wait_for_proof:'Chờ thêm chứng cứ',stalemate:'Không đạt đồng thuận'};

export function PlayerStory({act,onJump,decisions,onDecision,busy}:{act:number;onJump:(id:string)=>void;decisions:DecisionState;onDecision:(key:string)=>void;busy:boolean}) {
  const [tab,setTab]=useState<'story'|'how'>('story');
  const chapter=CHAPTERS[Math.min(5,Math.max(1,act))];
  const decision=DECISIONS[act];
  const resolved=decisions.results.find(x=>x.act===act);
  const myVote=decisions.my_votes[String(act)];
  const counts=decisions.counts[String(act)]??{};
  return <section className="story-hub">
    <div className="story-topline"><span className="eyebrow">HỒ SƠ VỤ ÁN · HỒI {act}/5</span><span className="story-chip">ĐANG ĐIỀU TRA</span></div>
    <h2>{chapter.title}</h2>
    <div className={`story-scene-image act-${Math.min(5,Math.max(1,act))}`} role="img" aria-label={chapter.title}><span>{['Đêm ở Dinh Bạch Tùng','Những hồ sơ không khớp','Dưới nền nhà cũ','Bức ảnh bị xé','Gia phả bị xóa'][Math.min(5,Math.max(1,act))-1]}</span></div>
    <div className="estate-floorplan" aria-label="Sơ đồ khu vực điều tra">
      <div className="floorplan-heading"><span>SƠ ĐỒ KHU VỰC ĐIỀU TRA</span><small>DINH BẠCH TÙNG · KHÔNG THEO TỈ LỆ</small></div>
      <div className="floorplan-grid">
        <div className="floor-room room-ancestral">Nhà thờ tổ</div><div className="floor-room room-main">Nhà chính</div><div className="floor-room room-archive">Phòng lưu trữ</div>
        <div className="floor-room room-kitchen">Nhà bếp</div><div className="floor-room room-courtyard">Sân trong</div><div className="floor-room room-annex">Nhà phụ</div>
      </div>
      <p>Điểm điều tra trọng tâm: <strong>{['Phòng lưu trữ','Phòng hồ sơ hộ tịch','Nhà phụ Việt Quang','Nhà cũ của Ngọc Hòa','Nhà thờ tổ'][Math.min(5,Math.max(1,act))-1]}</strong></p>
    </div>
    <div className="story-tabs"><button className={tab==='story'?'active':''} onClick={()=>setTab('story')}>Cốt truyện</button><button className={tab==='how'?'active':''} onClick={()=>setTab('how')}>Tôi phải làm gì?</button></div>
    {tab==='story'?<div className="story-copy"><p>{chapter.intro}</p><blockquote>{chapter.scene}</blockquote><strong>Mục tiêu hồi này</strong><p>{chapter.goal}</p></div>:<div className="story-steps"><p className="muted">Bốn người tự điều tra và tự thống nhất kết luận. Không có quản trò đứng ngoài cuộc.</p>{chapter.steps.map((step,i)=><div className="story-step" key={step}><span>{i+1}</span><p>{step}</p></div>)}<div className="story-shortcuts"><button onClick={()=>onJump('player-missions')}>Đi tới nhiệm vụ</button><button onClick={()=>onJump('player-evidence')}>Xem vật chứng</button><button onClick={()=>onJump('player-witnesses')}>Xem lời khai</button></div></div>}
    {decision&&<section className="story-decision"><p className="eyebrow">QUYẾT ĐỊNH CỦA CẢ NHÓM · HỒI {act}</p><h3>{resolved?'Lựa chọn đã được chốt':decision.question}</h3><p>{decision.context}</p>
      {resolved?<div className="decision-outcome"><strong>{LABELS[resolved.choice_key]??resolved.choice_key} · {resolved.vote_count}/4 phiếu</strong><p>{resolved.consequence}</p></div>:<>
        {myVote&&<p className="muted">Phiếu hiện tại của bạn: <strong>{LABELS[myVote]}</strong>. Bạn có thể đổi phiếu trước khi quyết định được chốt.</p>}
        <div className="decision-options">{decision.options.map(option=><article className="decision-option" key={option.key}><h4>{option.label}</h4><p>{option.detail}</p><button className={myVote===option.key?'primary-button':'secondary-button'} disabled={busy} onClick={()=>onDecision(option.key)}>{myVote===option.key?'Đã chọn · Bỏ phiếu lại':'Chọn phương án này'}</button></article>)}</div>
        <small>Số phiếu: {decision.options.map(o=>`${o.label}: ${counts[o.key]??0}`).join(' · ')}. Cần 3/4 phiếu cùng phương án để chốt.</small>
      </>}
    </section>}
    {decisions.branch_clues.length>0&&<section className="decision-history"><p className="eyebrow">MANH MỐI MỞ RA TỪ LỰA CHỌN</p>{decisions.branch_clues.map(clue=><article key={clue.act}><strong>Hồi {clue.act} · {clue.title}</strong><p>{clue.text}</p></article>)}</section>}
    {decisions.results.filter(x=>x.act<act).length>0&&<section className="decision-history"><p className="eyebrow">HẬU QUẢ ĐÃ TÍCH LŨY</p>{decisions.results.filter(x=>x.act<act).map(item=><article key={item.act}><strong>Hồi {item.act}: {LABELS[item.choice_key]??item.choice_key}</strong><p>{item.consequence}</p></article>)}</section>}
  </section>;
}
