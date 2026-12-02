create table if not exists public.character_profiles (
 character_key text primary key check(character_key in ('minh','an','diep','chau')),
 name text not null,
 role_label text not null,
 public_profile jsonb not null,
 private_profile jsonb not null
);
alter table public.character_profiles enable row level security;
revoke all on public.character_profiles from anon,authenticated;
grant all on public.character_profiles to service_role;

insert into public.character_profiles(character_key,name,role_label,public_profile,private_profile) values
('minh','Nguyễn Hoàng Minh','Người thừa kế chính thức',
 '{"public":"Được công nhận là con trai trưởng của Nguyễn Hoàng Nam và Phạm Thu Hà. Minh được gia đình chuẩn bị để tiếp quản Nguyễn Holdings.","facts":[["Ngày sinh","18/05/2000"],["Cha được công nhận","Nguyễn Hoàng Nam"],["Mẹ được công nhận","Phạm Thu Hà"],["Vị trí gia đình","Người thừa kế nhánh Nam"]],"public_facts":["Luôn tin An là em sinh đôi của mình.","Được cha định hướng tiếp quản tập đoàn.","Đã bí mật thực hiện xét nghiệm huyết thống nhưng chưa nhận kết quả."]}',
 '{"secret":"Minh đã nhận được một thông báo nặc danh cho biết hồ sơ khai sinh của An có điểm bất thường. Minh chưa biết An là con của Hải. Minh cũng chưa biết Diệp là con ngoài giá thú của cha mình.","goal":"Bảo vệ vị trí thừa kế của nhánh Nam và tìm ra ai đang can thiệp vào hồ sơ gia đình."}'),
('an','Nguyễn Hoàng An','Người con thứ',
 '{"public":"Được gia đình công nhận là con trai thứ hai của Nguyễn Hoàng Nam và Phạm Thu Hà, đồng thời là em sinh đôi của Minh.","facts":[["Ngày sinh","18/05/2000"],["Cha được công nhận","Nguyễn Hoàng Nam"],["Mẹ được công nhận","Phạm Thu Hà"],["Vị trí gia đình","Con thứ của nhánh Nam"]],"public_facts":["Có một số ký ức tuổi thơ không khớp với lời kể của gia đình.","Từng nhận thư nặc danh nói rằng mình không phải con của Nam.","Đang giữ một món đồ kỷ niệm có liên quan đến bà Hồng."]}',
 '{"secret":"An là con ruột của Nguyễn Minh Hải và Lệ. An được đăng ký dưới danh tính con thứ hai của Nam và Thu Hà. An và Minh là anh em họ, không phải sinh đôi. An chưa biết Châu là em gái cùng cha khác mẹ của mình.","goal":"Tìm ra cha mẹ ruột và lý do danh tính của mình bị thay đổi."}'),
('diep','Trần Ngọc Diệp','Người ngoài gia đình',
 '{"public":"Được giới thiệu là nhân viên cũ của Nguyễn Holdings. Diệp từng làm việc với bộ phận pháp lý và có cơ hội tiếp cận một số hồ sơ nội bộ.","facts":[["Ngày sinh","11/03/2002"],["Cha trên giấy tờ","Chưa công bố"],["Mẹ","Trần Thanh Vân"],["Vị trí gia đình","Người ngoài được mời"]],"public_facts":["Đã gặp riêng luật sư Phan Đức Duy trước buổi đọc di chúc.","Đang tìm hiểu những khoản tiền gia đình chuyển cho mẹ mình.","Có bản sao một giấy khai sinh không ghi tên người cha."]}',
 '{"secret":"Diệp là con ngoài giá thú của Nguyễn Hoàng Nam. Nam bí mật chu cấp tiền nhưng không công khai nhận con. Diệp đã sát hại luật sư Duy vào tối 11/12/2026 để ngăn ông công bố tài liệu bất lợi cho cô.","goal":"Xác lập danh phận và tìm bằng chứng về khoản tiền mẹ từng nhận từ bà Mai."}'),
('chau','Nguyễn Bảo Châu','Người cháu ít được nhắc đến',
 '{"public":"Được biết đến là con gái của Nguyễn Minh Hải. Châu ít xuất hiện trong các sự kiện chính thức của gia tộc và không có tên trong gia phả công khai của Nguyễn Văn Thành.","facts":[["Ngày sinh","09/09/2003"],["Cha","Nguyễn Minh Hải"],["Mẹ","Lê Thu Hạnh"],["Vị trí gia đình","Nhánh Hải"]],"public_facts":["Cha được cho là đã rời khỏi gia đình từ năm 2018.","Đang giữ một bản di chúc viết tay.","Tin rằng mình là người duy nhất còn lại của nhánh Hải."]}',
 '{"secret":"Hải là con ngoài giá thú của Thành. An cũng là con của Hải, vì vậy An và Châu là anh em cùng cha khác mẹ. Châu chưa biết An là anh trai mình. Châu cũng chưa biết Hải đã bị Nam sát hại năm 2018.","goal":"Khôi phục danh phận của cha trong gia tộc và chứng minh quyền lợi của nhánh Hải."}')
on conflict(character_key) do update set name=excluded.name,role_label=excluded.role_label,public_profile=excluded.public_profile,private_profile=excluded.private_profile;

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
  'profile',(select jsonb_build_object('name',cp.name,'role_label',cp.role_label,'public_profile',cp.public_profile,'private_profile',cp.private_profile) from public.character_profiles cp where cp.character_key=v_character_key),
  'evidence',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'evidence_code',e.evidence_code,'title',e.title,'act',e.act,
    'content',jsonb_build_object('description',e.content->'description','type',e.content->'type','location',e.content->'location','hint',e.content->'hint'),
    'acquired_at',pe.acquired_at) order by e.act,e.evidence_code)
   from public.player_evidence pe join public.evidence e on e.id=pe.evidence_id
   where pe.room_id=p_room_id and pe.member_id=v_member_id and e.visibility<>'gm_only'),'[]'::jsonb),
  'missions',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'mission_code',m.mission_code,'title',m.title,'act',m.act,'mission_type',m.mission_type,
    'description',m.description_player,'status',pm.status,'awarded_points',pm.awarded_points,'updated_at',pm.updated_at) order by m.act,m.mission_code)
   from public.player_missions pm join public.missions m on m.id=pm.mission_id
   where pm.room_id=p_room_id and pm.member_id=v_member_id and (m.assigned_character is null or m.assigned_character=v_character_key)),'[]'::jsonb)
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
 select p_room_id,e.id,now() from public.evidence e where e.act=v_act and e.visibility<>'gm_only'
 on conflict(room_id,evidence_id) do update set released_at=coalesce(public.room_evidence.released_at,excluded.released_at);
 get diagnostics v_released_evidence=row_count;
 insert into public.player_evidence(room_id,evidence_id,member_id)
 select p_room_id,e.id,rm.id from public.evidence e
 join public.room_members rm on rm.room_id=p_room_id and rm.role='player'::public.member_role
 where e.act=v_act and (e.visibility='public' or (e.visibility='assigned' and e.assigned_character=rm.character_key))
 on conflict(room_id,evidence_id,member_id) do nothing;
 get diagnostics v_assigned_evidence=row_count;
 insert into public.room_missions(room_id,mission_id,released_at)
 select p_room_id,m.id,now() from public.missions m where m.act<=v_act and m.act_end>=v_act
 on conflict(room_id,mission_id) do update set released_at=coalesce(public.room_missions.released_at,excluded.released_at);
 get diagnostics v_released_missions=row_count;
 insert into public.player_missions(room_id,mission_id,member_id,status)
 select p_room_id,m.id,rm.id,
  case when (m.instructions_gm::jsonb->>'trigger') ilike 'Mở Hồi%' or (m.instructions_gm::jsonb->>'trigger') ilike 'Nhận ngay%' or (m.instructions_gm::jsonb->>'trigger') ilike 'Kích hoạt ngay%' then 'available'::public.mission_status else 'locked'::public.mission_status end
 from public.missions m join public.room_members rm on rm.room_id=p_room_id and rm.role='player'::public.member_role
 where m.act<=v_act and m.act_end>=v_act and (m.assigned_character is null or m.assigned_character=rm.character_key)
 on conflict(room_id,mission_id,member_id) do nothing;
 get diagnostics v_assigned_missions=row_count;
 return jsonb_build_object('act',v_act,'room_evidence_added',v_released_evidence,'player_evidence_added',v_assigned_evidence,'room_missions_added',v_released_missions,'player_missions_added',v_assigned_missions);
end; $$;
revoke all on function public.release_current_act_content(uuid) from public,anon;
grant execute on function public.release_current_act_content(uuid) to authenticated;
