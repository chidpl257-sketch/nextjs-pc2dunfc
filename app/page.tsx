'use client';

import { FormEvent, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { createClient } from '../lib/supabase/client';

type RoomActionResult = {
  room_id: string;
  join_code?: string;
  member_id: string;
};

type LobbyMember = {
  id: string;
  display_name: string;
  role: 'gm' | 'player';
  character_key: 'minh' | 'an' | 'diep' | 'chau' | null;
  joined_at: string;
};

const CHARACTER_OPTIONS = [
  { key: 'minh', name: 'Nguyễn Hoàng Minh', index: '01' },
  { key: 'an', name: 'Nguyễn Hoàng An', index: '02' },
  { key: 'diep', name: 'Trần Ngọc Diệp', index: '03' },
  { key: 'chau', name: 'Nguyễn Bảo Châu', index: '04' },
] as const;

type CharacterKey = (typeof CHARACTER_OPTIONS)[number]['key'];
type PlayerWorkspace = {
  room_id: string;
  member_id: string;
  character_key: CharacterKey;
  room_status: 'lobby' | 'active' | 'paused' | 'finished';
  current_act: number;
  profile: { name: string; role_label: string; public_profile: { public: string; facts: [string,string][]; public_facts: string[] }; private_profile: { secret: string; goal: string } } | null;
  evidence: { id: string; evidence_code: string; title: string; act: number; content: Record<string, unknown>; acquired_at: string }[];
  witness_statements: { id: string; code: string; title: string; act: number; speaker: string; speaker_role: string; time: string | null; text: string; links: string[]; acquired_at: string }[];
  missions: { id: string; mission_code: string; title: string; act: number; mission_type: string; description: string; status: string; awarded_points: number; updated_at: string }[];
};

type WorkspaceTab = 'overview' | 'dossier' | 'evidence' | 'missions';

type LobbyData = {
  room_id: string;
  title: string;
  status: 'lobby' | 'active' | 'paused' | 'finished';
  current_act: number;
  join_code: string;
  my_member_id: string;
  my_role: 'gm' | 'player';
  members: LobbyMember[];
};

function unwrapRpc<T>(data: unknown): T {
  const value = Array.isArray(data) ? data[0] : data;
  if (!value || typeof value !== 'object') {
    throw new Error('Máy chủ không trả về dữ liệu hợp lệ.');
  }
  return value as T;
}

export default function Home() {
  const [supabase] = useState(() => createClient());
  const [session, setSession] = useState<Session | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [lobby, setLobby] = useState<LobbyData | null>(null);
  const [loadingLobby, setLoadingLobby] = useState(false);
  const [workspace, setWorkspace] = useState<PlayerWorkspace | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('overview');
  const myCharacterKey = lobby?.members.find((member) => member.id === lobby.my_member_id)?.character_key ?? null;

  useEffect(() => {
    let alive = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) setErrorMessage(error.message);
      setSession(data.session);
      setLoadingSession(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setActiveRoomId(null);
        setActiveMemberId(null);
        setLobby(null);
      }
    });

    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!activeRoomId || !session) return;
    let alive = true;

    const refreshLobby = async () => {
      // Read through the existing room-membership RLS policies. No extra SQL RPC is required.
      const [{ data: room, error: roomError }, { data: rows, error: membersError }] = await Promise.all([
        supabase
          .from('rooms')
          .select('id, title, status, current_act, join_code')
          .eq('id', activeRoomId)
          .maybeSingle(),
        supabase
          .from('room_members')
          .select('id, display_name, role, character_key, joined_at')
          .eq('room_id', activeRoomId)
          .order('joined_at', { ascending: true }),
      ]);

      if (!alive) return;
      if (roomError || membersError) {
        setErrorMessage(`Không tải được phòng: ${(roomError || membersError)?.message ?? 'Lỗi truy vấn dữ liệu.'}`);
        setLoadingLobby(false);
        return;
      }
      if (!room || !rows) {
        setErrorMessage('Không tìm thấy phòng hoặc tài khoản này không còn là thành viên của phòng.');
        setLoadingLobby(false);
        return;
      }

      const ownMember = rows.find((member) => member.id === activeMemberId);
      if (!ownMember) {
        setErrorMessage('Tài khoản hiện tại chưa được ghi nhận là thành viên của phòng.');
        setLoadingLobby(false);
        return;
      }

      const nextLobby: LobbyData = {
        room_id: room.id,
        title: room.title,
        status: room.status,
        current_act: room.current_act,
        join_code: room.join_code,
        my_member_id: ownMember.id,
        my_role: ownMember.role,
        members: rows,
      };
      setLobby(nextLobby);
      setErrorMessage('');
      setLoadingLobby(false);
    };

    setLoadingLobby(true);
    refreshLobby();
    // Polling keeps the roster synchronized without exposing private database columns.
    const timer = window.setInterval(refreshLobby, 4000);

    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [activeRoomId, activeMemberId, session, supabase]);

  useEffect(() => {
    if (!lobby || lobby.my_role !== 'player' || !lobby.my_member_id || lobby.status !== 'active') {
      setWorkspace(null);
      setWorkspaceError('');
      return;
    }
    let alive = true;
    const refreshWorkspace = async () => {
      const { data, error } = await supabase.rpc('get_my_player_workspace', { p_room_id: lobby.room_id });
      if (!alive) return;
      if (error) {
        setWorkspaceError(error.message);
        setWorkspace(null);
      } else {
        const result = data as PlayerWorkspace;
        if (result.member_id !== lobby.my_member_id || result.character_key !== myCharacterKey) {
          setWorkspaceError('Thông tin hồ sơ không khớp với nhân vật đã chọn trong phòng.');
          setWorkspace(null);
        } else {
          setWorkspaceError('');
          setWorkspace(result);
        }
      }
      setLoadingWorkspace(false);
    };
    setLoadingWorkspace(true);
    refreshWorkspace();
    const timer = window.setInterval(refreshWorkspace, 4000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [lobby?.room_id, lobby?.my_role, lobby?.my_member_id, lobby?.status, myCharacterKey, supabase]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setErrorMessage('');

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage('Tài khoản đã được tạo. Hãy mở email để xác nhận, sau đó quay lại đăng nhập.');
        } else {
          setMessage('Tạo tài khoản thành công. Mày đã đăng nhập.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        setMessage('Đăng nhập thành công.');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Có lỗi khi xác thực tài khoản.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateRoom() {
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    setLobby(null);

    try {
      const name = displayName.trim();
      if (!name) throw new Error('Nhập tên hiển thị trước khi tạo phòng.');
      const { data, error } = await supabase.rpc('create_room', {
        p_display_name: name,
        p_title: 'Gia Phả Máu',
      });
      if (error) throw error;
      const result = unwrapRpc<RoomActionResult>(data);
      if (!result.room_id || !result.join_code) {
        throw new Error('Đã tạo phòng nhưng chưa nhận được mã phòng.');
      }
      setActiveMemberId(result.member_id);
      setActiveRoomId(result.room_id);
      setMessage('Tạo phòng thành công. Đang mở phòng chờ với quyền quản trò.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không tạo được phòng.');
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinRoom() {
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    setLobby(null);

    try {
      const name = displayName.trim();
      const code = joinCode.trim().toUpperCase();
      if (!name) throw new Error('Nhập tên hiển thị trước khi vào phòng.');
      if (!/^[A-F0-9]{8}$/.test(code)) {
        throw new Error('Mã phòng cần gồm đúng 8 ký tự từ A đến F và 0 đến 9.');
      }
      const { data, error } = await supabase.rpc('join_room', {
        p_join_code: code,
        p_display_name: name,
      });
      if (error) throw error;
      const result = unwrapRpc<RoomActionResult>(data);
      if (!result.room_id || !result.member_id) {
        throw new Error('Đã gửi yêu cầu tham gia nhưng chưa nhận được thông tin phòng.');
      }
      setActiveMemberId(result.member_id);
      setActiveRoomId(result.room_id);
      setMessage('Tham gia phòng thành công. Đang mở phòng chờ.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể tham gia phòng.');
    } finally {
      setBusy(false);
    }
  }

  async function handleChooseCharacter(characterKey: CharacterKey) {
    if (!lobby || lobby.my_role !== 'player' || lobby.status !== 'lobby') return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      const { data, error } = await supabase.rpc('select_own_character', {
        p_room_id: lobby.room_id,
        p_character_key: characterKey,
      });
      if (error) throw error;
      const result = unwrapRpc<{ member_id: string; character_key: CharacterKey }>(data);
      if (result.member_id !== lobby.my_member_id || result.character_key !== characterKey) {
        throw new Error('Máy chủ chưa xác nhận lựa chọn nhân vật.');
      }
      setMessage('Đã chọn nhân vật. Lựa chọn được đồng bộ với phòng.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể chọn nhân vật.');
    } finally {
      setBusy(false);
    }
  }

  async function handleReleaseCurrentAct() {
    if (!lobby || lobby.my_role !== 'gm' || !session || lobby.status !== 'active') return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      const { data, error } = await supabase.rpc('release_current_act_content', { p_room_id: lobby.room_id });
      if (error) throw error;
      const result = data as { act: number; player_evidence_added: number; player_missions_added: number };
      setMessage(`Đã phát hành Hồi ${result.act}: ${result.player_evidence_added} lượt cấp bằng chứng và ${result.player_missions_added} lượt giao nhiệm vụ.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể phát hành nội dung hồi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleStartRoom() {
    if (!lobby || lobby.my_role !== 'gm' || !session) return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      // The database RPC is the single authority for GM checks, roster validation,
      // room transition, and phase initialization. Never split this across browser writes.
      const { data, error } = await supabase.rpc('start_room', {
        p_room_id: lobby.room_id,
      });
      if (error) throw error;
      const result = unwrapRpc<{ room_id: string; status: 'active'; current_act: number; phase: string }>(data);
      if (result.room_id !== lobby.room_id || result.status !== 'active') {
        throw new Error('Máy chủ chưa xác nhận trạng thái bắt đầu hợp lệ.');
      }
      setMessage('Đã bắt đầu game. Đội hình đã được xác nhận.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể bắt đầu game.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    const { error } = await supabase.auth.signOut();
    if (error) setErrorMessage(error.message);
    setActiveRoomId(null);
    setActiveMemberId(null);
    setLobby(null);
    setBusy(false);
  }

  async function copyRoomCode() {
    if (!lobby?.join_code) return;
    try {
      await navigator.clipboard.writeText(lobby.join_code);
      setMessage('Đã sao chép mã phòng. Gửi mã này cho người chơi.');
    } catch {
      setMessage(`Mã phòng: ${lobby.join_code}`);
    }
  }

  if (loadingSession) {
    return (
      <main className="shell">
        <p className="eyebrow">HỒ SƠ MẬT · MULTIPLAYER GAME</p>
        <h1>GIA PHẢ MÁU</h1>
        <p className="lead">Đang kiểm tra phiên đăng nhập…</p>
      </main>
    );
  }

  return (
    <main className="shell">
      <p className="eyebrow">HỒ SƠ MẬT · MULTIPLAYER GAME</p>
      <h1>GIA PHẢ MÁU</h1>
      <p className="lead">Một gia tộc. Nhiều lời khai. Không ai có cùng một sự thật.</p>

      {!session ? (
        <section className="panel auth-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">TÀI KHOẢN NGƯỜI CHƠI</p>
              <h2>{mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản'}</h2>
            </div>
            <div className="mode-switch">
              <button className={mode === 'signin' ? 'selected' : ''} onClick={() => { setMode('signin'); setMessage(''); setErrorMessage(''); }}>Đăng nhập</button>
              <button className={mode === 'signup' ? 'selected' : ''} onClick={() => { setMode('signup'); setMessage(''); setErrorMessage(''); }}>Đăng ký</button>
            </div>
          </div>
          <form onSubmit={handleAuth} className="form-grid">
            <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="email@example.com" /></label>
            <label>Mật khẩu<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required placeholder="Ít nhất 6 ký tự" /></label>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Đang xử lý…' : mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
          </form>
          <p className="note">Mỗi quản trò/người chơi dùng một tài khoản riêng. Nếu đăng ký yêu cầu xác nhận email, hãy mở email xác nhận trước khi đăng nhập.</p>
        </section>
      ) : activeRoomId ? (
        <section className="panel lobby-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PHÒNG CHỜ · {lobby?.status === 'active' ? 'ĐANG DIỄN RA' : 'ĐANG CHỜ NGƯỜI CHƠI'}</p>
              <h2>{lobby?.title ?? 'Đang mở phòng…'}</h2>
              <p className="muted">Đăng nhập: {session.user.email}</p>
            </div>
            <button className="quiet-button" onClick={handleSignOut} disabled={busy}>Đăng xuất</button>
          </div>

          {loadingLobby && !lobby ? (
            <div className="lobby-loading"><span className="spinner" /> Đang tải danh sách người tham gia…</div>
          ) : lobby ? (
            <>
              <div className="lobby-code-card">
                <div>
                  <p className="eyebrow">MÃ MỜI PHÒNG</p>
                  <div className="lobby-code">{lobby.join_code}</div>
                  <p className="muted">Gửi mã này cho những người chơi còn lại.</p>
                </div>
                <button className="secondary-button" onClick={copyRoomCode}>Sao chép mã</button>
              </div>

              <div className="lobby-meta-grid">
                <div className="meta-card"><span>Vai trò của mày</span><strong>{lobby.my_role === 'gm' ? 'QUẢN TRÒ (GM)' : 'NGƯỜI CHƠI'}</strong></div>
                <div className="meta-card"><span>Trạng thái phòng</span><strong>{lobby.status === 'lobby' ? 'ĐANG CHỜ' : lobby.status === 'active' ? 'ĐANG CHƠI' : lobby.status === 'paused' ? 'TẠM DỪNG' : 'ĐÃ KẾT THÚC'}</strong></div>
                <div className="meta-card"><span>Chặng hiện tại</span><strong>{lobby.current_act}/5</strong></div>
              </div>

              <div className="roster-heading">
                <div>
                  <p className="eyebrow">DANH SÁCH THAM GIA</p>
                  <h3>Thành viên phòng <span className="member-count">{lobby.members.length}</span></h3>
                </div>
                <span className="sync-indicator"><i /> Đồng bộ tự động</span>
              </div>

              <div className="roster-list">
                {lobby.members.map((member) => (
                  <div className="roster-row" key={member.id}>
                    <div className="avatar-mark">{member.display_name.slice(0, 1).toUpperCase()}</div>
                    <div className="roster-person">
                      <strong>{member.display_name}{member.id === lobby.my_member_id ? ' (mày)' : ''}</strong>
                      <span>{member.character_key ? CHARACTER_OPTIONS.find((character) => character.key === member.character_key)?.name : 'Chưa chọn nhân vật'}</span>
                    </div>
                    <span className={`role-pill ${member.role === 'gm' ? 'gm-pill' : ''}`}>{member.role === 'gm' ? 'QUẢN TRÒ' : 'NGƯỜI CHƠI'}</span>
                  </div>
                ))}
                {lobby.members.length === 0 && <p className="muted">Chưa có thành viên nào trong phòng.</p>}
              </div>

              {lobby.my_role === 'player' && lobby.status !== 'lobby' ? (
                <section className="player-dashboard">
                  {loadingWorkspace ? (
                    <div className="workspace-loading"><span className="spinner" /> Đang mở hồ sơ nhân vật…</div>
                  ) : workspaceError ? (
                    <div className="error-message" role="alert">Không mở được hồ sơ: {workspaceError}</div>
                  ) : workspace ? (
                    <>
                      <div className="workspace-hero">
                        <div>
                          <p className="eyebrow">HỒ SƠ CÁ NHÂN · QUYỀN TRUY CẬP RIÊNG</p>
                          <p className="workspace-kicker">NHÂN VẬT {String(CHARACTER_OPTIONS.find((item) => item.key === workspace.character_key)?.index ?? '').padStart(2, '0')}</p>
                          <h2>{CHARACTER_OPTIONS.find((item) => item.key === workspace.character_key)?.name}</h2>
                          <p className="muted">Hồ sơ chỉ hiển thị với tài khoản được gán nhân vật này.</p>
                        </div>
                        <div className="act-seal"><span>CHẶNG</span><strong>{workspace.current_act}/5</strong></div>
                      </div>
                      <nav className="workspace-nav" aria-label="Các mục hồ sơ">
                        {([
                          ['overview', 'Tổng quan'],
                          ['dossier', 'Hồ sơ'],
                          ['evidence', 'Bằng chứng'],
                          ['missions', 'Nhiệm vụ'],
                        ] as [WorkspaceTab, string][]).map(([key, label]) => (
                          <button key={key} className={workspaceTab === key ? 'workspace-tab active' : 'workspace-tab'} onClick={() => setWorkspaceTab(key)}>{label}</button>
                        ))}
                      </nav>
                      {workspaceTab === 'overview' && (
                        <div className="workspace-grid">
                          <article className="workspace-card workspace-card-wide">
                            <p className="eyebrow">TRẠNG THÁI HỒ SƠ</p>
                            <h3>Hành trình điều tra</h3>
                            <p className="muted">Mày đang ở chặng {workspace.current_act} trên tổng số 5 chặng. Các tài liệu sẽ xuất hiện khi quản trò mở khóa trong ván chơi.</p>
                            <div className="act-progress">{[1,2,3,4,5].map((act) => <span key={act} className={act <= workspace.current_act ? 'act-dot reached' : 'act-dot'}>{act}</span>)}</div>
                          </article>
                          <article className="workspace-card">
                            <p className="eyebrow">TÀI LIỆU ĐÃ NHẬN</p>
                            <strong className="workspace-stat">{workspace.evidence.length}</strong>
                            <span className="muted">Bằng chứng cá nhân</span>
                          </article>
                          <article className="workspace-card">
                            <p className="eyebrow">CÔNG VIỆC CÁ NHÂN</p>
                            <strong className="workspace-stat">{workspace.missions.length}</strong>
                            <span className="muted">Nhiệm vụ được giao</span>
                          </article>
                        </div>
                      )}
                      {workspaceTab === 'dossier' && (
                        <article className="workspace-card dossier-empty">
                          <p className="eyebrow">TẬP HỒ SƠ NHÂN VẬT</p>
                          <h3>{workspace.profile?.role_label ?? 'Hồ sơ riêng'}</h3>
                          <p className="muted">{workspace.profile?.public_profile.public ?? 'Chưa có phần giới thiệu.'}</p>
                          <div className="profile-facts">{(workspace.profile?.public_profile.facts ?? []).map(([label,value]) => <div className="profile-fact" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
                          <div className="profile-section"><p className="eyebrow">NHỮNG ĐIỀU NHÂN VẬT BIẾT</p><ul>{(workspace.profile?.public_profile.public_facts ?? []).map((fact,index) => <li key={index}>{fact}</li>)}</ul></div>
                          <div className="profile-secret"><p className="eyebrow">BÍ MẬT CÁ NHÂN</p><p>{workspace.profile?.private_profile.secret}</p></div>
                          <div className="profile-section"><p className="eyebrow">MỤC TIÊU</p><p>{workspace.profile?.private_profile.goal}</p></div>
                        </article>
                      )}
                      {workspaceTab === 'evidence' && (
                        <div className="workspace-records">
                          {workspace.evidence.length ? workspace.evidence.map((item) => (
                            <article className="workspace-card record-card" key={item.id}>
                              <span className="record-code">{item.evidence_code} · CHẶNG {item.act}</span>
                              <h3>{item.title}</h3>
                              <p className="muted">{typeof item.content?.description === 'string' ? item.content.description : 'Tài liệu đã được cấp cho hồ sơ cá nhân.'}</p>
                            </article>
                          )) : <article className="workspace-card empty-state"><p className="eyebrow">KHO BẰNG CHỨNG</p><h3>Chưa có tài liệu</h3><p className="muted">Bằng chứng sẽ xuất hiện tại đây khi quản trò phát hành cho nhân vật.</p></article>}
                          {workspace.witness_statements.length > 0 && <><p className="eyebrow witness-heading">LỜI KHAI ĐÃ NHẬN</p>{workspace.witness_statements.map((item) => <article className="workspace-card record-card" key={item.id}><span className="record-code">{item.code} · CHẶNG {item.act}</span><h3>{item.title}</h3><p className="muted">{item.speaker} · {item.speaker_role} · {item.time}</p><p>{item.text}</p></article>)}</>}
                        </div>
                      )}
                      {workspaceTab === 'missions' && (
                        <div className="workspace-records">
                          {workspace.missions.length ? workspace.missions.map((item) => (
                            <article className="workspace-card record-card" key={item.id}>
                              <span className="record-code">{item.mission_code} · CHẶNG {item.act}</span>
                              <h3>{item.title}</h3>
                              <p className="muted">{item.description}</p>
                              <span className="mission-state">{item.status.replace(/_/g, ' ').toUpperCase()}</span>
                            </article>
                          )) : <article className="workspace-card empty-state"><p className="eyebrow">NHIỆM VỤ CÁ NHÂN</p><h3>Chưa có nhiệm vụ</h3><p className="muted">Nhiệm vụ sẽ được mở theo tiến trình của ván chơi.</p></article>}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="workspace-loading">Hồ sơ chưa sẵn sàng. Hãy chờ dữ liệu đồng bộ.</div>
                  )}
                </section>
              ) : null}

              {lobby.my_role === 'gm' ? (
                <div className="gm-controls">
                  <div>
                    <p className="eyebrow">BẢNG ĐIỀU KHIỂN QUẢN TRÒ</p>
                    <h3>{lobby.status === 'lobby' ? 'Mọi người đã sẵn sàng?' : 'Game đã được bắt đầu'}</h3>
                    <p className="muted">Người chơi tự chọn nhân vật. Chỉ bắt đầu được khi đủ 4 người và mỗi nhân vật được chọn đúng một lần.</p>
                    <p className="roster-readiness">{lobby.members.filter((member) => member.role === 'player' && member.character_key).length}/4 nhân vật đã được chọn</p>
                  </div>
                  {lobby.status === 'lobby' ? (
                    <button className="primary-button start-button" onClick={handleStartRoom} disabled={busy || lobby.members.filter((member) => member.role === 'player' && member.character_key).length !== 4 || lobby.members.filter((member) => member.role === 'player').length !== 4}>
                      {busy ? 'Đang xử lý…' : 'Bắt đầu Gia Phả Máu'}
                    </button>
                  ) : (
                    <button className="primary-button start-button" onClick={handleReleaseCurrentAct} disabled={busy || lobby.status !== 'active'}>
                      {busy ? 'Đang xử lý…' : 'Phát hành nội dung Hồi hiện tại'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="player-waiting">
                  <p className="eyebrow">KHU VỰC NGƯỜI CHƠI</p>
                  <h3>{lobby.status === 'lobby' ? 'Tự chọn nhân vật của mày' : 'Hồ sơ nhân vật'}</h3>
                  <p className="muted">{lobby.status === 'lobby' ? 'Mỗi nhân vật chỉ có một người. Mày có thể đổi lựa chọn trước khi GM bắt đầu.' : 'Lựa chọn nhân vật đã được khóa khi game bắt đầu.'}</p>
                  <div className="character-grid">
                    {CHARACTER_OPTIONS.map((character) => {
                      const chosenBy = lobby.members.find((member) => member.role === 'player' && member.character_key === character.key);
                      const isMine = chosenBy?.id === lobby.my_member_id;
                      const isTaken = Boolean(chosenBy && !isMine);
                      return (
                        <button
                          type="button"
                          key={character.key}
                          className={`character-card ${isMine ? 'character-selected' : ''} ${isTaken ? 'character-taken' : ''}`}
                          onClick={() => handleChooseCharacter(character.key)}
                          disabled={busy || lobby.status !== 'lobby' || isTaken}
                          aria-pressed={isMine}
                        >
                          <span className="character-index">HỒ SƠ {character.index}</span>
                          <strong>{character.name}</strong>
                          <span className="character-status">{isMine ? 'ĐÃ CHỌN · CỦA MÀY' : isTaken ? `ĐÃ CHỌN · ${chosenBy?.display_name}` : 'CÒN TRỐNG'}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="muted character-footnote">Danh sách lựa chọn và trạng thái được đồng bộ tự động trong phòng.</p>
                </div>
              )}
              <p className="room-id-note">Room ID: {lobby.room_id}</p>
            </>
          ) : (
            <div className="lobby-loading">Chưa tải được dữ liệu phòng. Kiểm tra thông báo lỗi bên dưới.</div>
          )}

          <button className="text-button" onClick={() => { setActiveRoomId(null); setLobby(null); setMessage('Đã quay lại màn hình phòng. Mày vẫn là thành viên của phòng vừa tạo/tham gia.'); }}>
            ← Quay lại màn hình phòng
          </button>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ĐÃ XÁC THỰC</p>
              <h2>Phòng điều tra</h2>
              <p className="muted">Đăng nhập: {session.user.email}</p>
            </div>
            <button className="quiet-button" onClick={handleSignOut} disabled={busy}>Đăng xuất</button>
          </div>

          <label className="display-name">Tên hiển thị trong game<input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} placeholder="Ví dụ: Chi" /></label>

          <div className="room-grid">
            <section className="room-card">
              <p className="eyebrow">DÀNH CHO QUẢN TRÒ</p>
              <h3>Tạo phòng mới</h3>
              <p className="muted">Người tạo phòng sẽ tự động trở thành GM.</p>
              <button className="primary-button" onClick={handleCreateRoom} disabled={busy}>{busy ? 'Đang xử lý…' : 'Tạo phòng Gia Phả Máu'}</button>
            </section>
            <section className="room-card">
              <p className="eyebrow">DÀNH CHO NGƯỜI CHƠI</p>
              <h3>Tham gia phòng</h3>
              <p className="muted">Nhập mã 8 ký tự do quản trò cung cấp.</p>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} maxLength={8} placeholder="A1B2C3D4" />
              <button className="secondary-button" onClick={handleJoinRoom} disabled={busy}>{busy ? 'Đang xử lý…' : 'Tham gia phòng'}</button>
            </section>
          </div>
        </section>
      )}

      {message && <p className="status-message" role="status">{message}</p>}
      {errorMessage && <p className="error-message" role="alert">{errorMessage}</p>}
      <p className="footer-note">Giai đoạn 09 · Phòng chờ và quản lý thành viên</p>
    </main>
  );
}
