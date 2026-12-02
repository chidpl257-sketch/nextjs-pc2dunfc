'use client';

import { FormEvent, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { createClient } from '../lib/supabase/client';
import { PlayerStory } from './components/player-story';

type RoomActionResult = {
  room_id: string;
  join_code?: string;
  member_id: string;
};

type LobbyMember = {
  id: string;
  display_name: string;
  role: 'player';
  character_key: string | null;
  joined_at: string;
};

const CHARACTER_LABELS: Record<string, string> = { minh: 'Vũ Khải', an: 'Vũ Khang', diep: 'Lâm Yên', chau: 'Vũ Lam' };
const CHARACTER_PORTRAITS: Record<string,string> = { minh: 'khai', an: 'khang', diep: 'yen', chau: 'lam' };
const NPC_PORTRAITS: Record<string,string> = {
  'Bùi Ngọc Hòa':'hoa','Đặng Quốc Hòa':'tang','Đặng Thị Mận':'man','Đỗ Văn Tấn':'tan',
  'Hoàng Thuý':'thuy','Lâm Yên':'yen','Lê Văn Bằng':'bang','Lương Quốc Đạt':'dat',
  'Nguyễn Thanh Hạ':'ha','Phạm Minh Châu':'chau','Trần Văn Phúc':'phuc','Trịnh Gia Bảo':'baobao',
  'Vũ Khải':'khai','Vũ Khang':'khang','Vũ Lam':'lam'
};
function Portrait({ slug, className = '' }: { slug: string; className?: string }) {
  return <svg className={className} viewBox="0 0 220 280" role="img" aria-label="Chân dung nhân vật"><use href={`/art/portraits.svg#portrait-${slug}`} /></svg>;
}
function EvidenceIllustration({ code }: { code: string }) {
  return <svg className="evidence-art" viewBox="0 0 160 130" role="img" aria-label={`Minh họa vật chứng ${code}`}><use href={`/art/evidence.svg#evidence-${code.toLowerCase()}`} /></svg>;
}


type PlayerWorkspace = {
  current_act: number;
  character_key: string;
  profile: {
    name: string;
    role_label: string;
    public_profile: { public?: string; facts?: [string, string][]; public_facts?: string[] };
    private_profile: { goal?: string; secret?: string };
  };
  evidence: Array<{ id: string; evidence_code: string; title: string; act: number; visibility?: string; is_shared?: boolean; content: { description?: string; location?: string; hint?: string } }>;
  witness_statements: Array<{ id: string; code: string; title: string; speaker: string; speaker_role: string; time?: string; text: string }>;
  missions: Array<{ id: string; player_mission_id: string; mission_code: string; title: string; act: number; mission_type: string; description: string; status: string; awarded_points: number; max_points: number; attempt_count?: number; answer_options?: Array<{id:string;label:string}> }>;
};
type PlayerVerdict = { answers: Record<string, string>; submitted_at: string; locked: boolean };
type LobbyData = {
  room_id: string;
  title: string;
  status: 'lobby' | 'active' | 'paused' | 'finished';
  current_act: number;
  join_code: string;
  my_member_id: string;
  my_role: 'player';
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
  const [playerWorkspace, setPlayerWorkspace] = useState<PlayerWorkspace | null>(null);
  const [loadingPlayerWorkspace, setLoadingPlayerWorkspace] = useState(false);
  const [playerVerdict, setPlayerVerdict] = useState<PlayerVerdict | null>(null);
  const [storyDecisions, setStoryDecisions] = useState<{results:Array<{act:number;choice_key:string;vote_count:number;consequence:string}>;my_votes:Record<string,string>;counts:Record<string,Record<string,number>>;branch_clues:Array<{act:number;title:string;text:string}>}>({results:[],my_votes:{},counts:{},branch_clues:[]});
  const [verdictDraft, setVerdictDraft] = useState({ suspect: '', motive: '', method: '', evidence: '', unresolved: '' });
  const [missionAnswerSelections, setMissionAnswerSelections] = useState<Record<string,string>>({});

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
    if (!lobby || (lobby.status !== 'active' && lobby.status !== 'finished') || lobby.my_role !== 'player') {
      setPlayerWorkspace(null);
      return;
    }
    let alive = true;
    const refreshWorkspace = async () => {
      const { data, error } = await supabase.rpc('get_my_player_workspace', { p_room_id: lobby.room_id });
      if (!alive) return;
      if (error) {
        setErrorMessage('Không tải được hồ sơ nhân vật: ' + error.message);
        setLoadingPlayerWorkspace(false);
        return;
      }
      setPlayerWorkspace(data as PlayerWorkspace);
      setLoadingPlayerWorkspace(false);
      setErrorMessage('');
    };
    setLoadingPlayerWorkspace(true);
    refreshWorkspace();
    const timer = window.setInterval(refreshWorkspace, 5000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [lobby?.room_id, lobby?.status, lobby?.my_role, supabase]);
  async function handleGoogleSignIn() {
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/` },
      });
      if (error) throw error;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể đăng nhập bằng Google.');
      setBusy(false);
    }
  }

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
        p_title: 'Gia Phả Máu: Dinh Bạch Tùng',
      });
      if (error) throw error;
      const result = unwrapRpc<RoomActionResult>(data);
      if (!result.room_id || !result.join_code) {
        throw new Error('Đã tạo phòng nhưng chưa nhận được mã phòng.');
      }
      setActiveMemberId(result.member_id);
      setActiveRoomId(result.room_id);
      setMessage('Tạo phòng thành công. Mày đã là người chơi số 1/4.');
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
      setErrorMessage(error instanceof Error ? error.message : (typeof error === 'object' && error !== null && 'message' in error ? String((error as { message: unknown }).message) : typeof error === 'string' ? error : JSON.stringify(error) || 'Không thể tham gia phòng.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleChooseCharacter(memberId: string, characterKey: string) {
    if (!lobby || lobby.status !== 'lobby' || !characterKey) return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      const isOwnChoice = memberId === lobby.my_member_id;
      const result = isOwnChoice
        ? await supabase.rpc('select_own_character', { p_room_id: lobby.room_id, p_character_key: characterKey })
        : await supabase.rpc('assign_room_character', { p_room_id: lobby.room_id, p_member_id: memberId, p_character_key: characterKey });
      if (result.error) throw result.error;
      setMessage('Đã cập nhật nhân vật. Danh sách phòng sẽ đồng bộ trong vài giây.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể chọn nhân vật.');
    } finally {
      setBusy(false);
    }
  }

  async function refreshStoryDecisions(roomId: string) {
    const { data, error } = await supabase.rpc('get_story_decisions', { p_room_id: roomId });
    if (!error && data) setStoryDecisions(data as typeof storyDecisions);
  }

  async function handleStoryDecision(choiceKey: string) {
    if (!lobby) return;
    setBusy(true); setMessage(''); setErrorMessage('');
    try {
      const { data, error } = await supabase.rpc('cast_story_decision', { p_room_id: lobby.room_id, p_choice_key: choiceKey });
      if (error) throw error;
      await refreshStoryDecisions(lobby.room_id);
      const result = data as {resolved:boolean; votes:Record<string,number>; consequence?:string};
      const count = Object.values(result.votes ?? {}).reduce((a,b)=>a+b,0);
      setMessage(result.resolved ? 'Lựa chọn của cả nhóm đã được chốt. Hậu quả sẽ đi theo nhóm đến các hồi sau.' : `Đã ghi nhận phiếu. Hiện có ${count}/4 người đã bỏ phiếu; cần 3 phiếu cùng phương án để chốt.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể ghi nhận lựa chọn.');
    } finally { setBusy(false); }
  }

  async function handleVoteToAdvance() {
    if (!lobby) return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      const { data, error } = await supabase.rpc('vote_to_advance_act', { p_room_id: lobby.room_id });
      if (error) throw error;
      const result = data as { advanced?: boolean; votes?: number; required?: number };
      setMessage(result.advanced
        ? 'Đủ 3/4 phiếu. Hồi mới đã được mở!'
        : `Đã ghi nhận phiếu của mày: ${result.votes ?? 1}/${result.required ?? 3}. Cần ít nhất 3 người đồng ý để sang hồi.`);
      const { data: room } = await supabase.from('rooms').select('id, title, status, current_act, join_code').eq('id', lobby.room_id).maybeSingle();
      if (room) setLobby((old) => old ? { ...old, current_act: room.current_act, status: room.status } : old);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể gửi phiếu.');
    } finally {
      setBusy(false);
    }
  }

  async function handleStartRoom() {
    if (!lobby || lobby.my_role !== 'player' || !session) return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      // Server-side start validates four unique characters and releases Act 1.
      const { error } = await supabase.rpc('start_room', { p_room_id: lobby.room_id });
      if (error) throw error;
      setMessage('Gia Phả Máu bắt đầu. Hồi 1 và hồ sơ riêng đã được mở cho cả bốn người.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể bắt đầu game.');
    } finally {
      setBusy(false);
    }
  }

  async function handleShareEvidence(evidenceId: string) {
    if (!lobby) return;
    setBusy(true); setMessage(''); setErrorMessage('');
    try {
      const { error } = await supabase.rpc('share_player_evidence', {
        p_room_id: lobby.room_id,
        p_evidence_id: evidenceId,
      });
      if (error) throw error;
      const { data, error: workspaceError } = await supabase.rpc('get_my_player_workspace', { p_room_id: lobby.room_id });
      if (workspaceError) throw workspaceError;
      setPlayerWorkspace(data as PlayerWorkspace);
      setMessage('Đã công khai vật chứng cho cả nhóm. Những người chơi khác sẽ thấy nó trong hồ sơ chung.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể công khai vật chứng.');
    } finally { setBusy(false); }
  }

  async function handlePlayerMissionAction(playerMissionId: string, nextStatus: 'in_progress') {
    if (!lobby || lobby.my_role !== 'player') return;
    setBusy(true); setMessage(''); setErrorMessage('');
    try {
      const { error } = await supabase.rpc('player_update_mission_status', {
        p_room_id: lobby.room_id,
        p_player_mission_id: playerMissionId,
        p_next_status: nextStatus,
      });
      if (error) throw error;
      const { data, error: workspaceError } = await supabase.rpc('get_my_player_workspace', { p_room_id: lobby.room_id });
      if (workspaceError) throw workspaceError;
      setPlayerWorkspace(data as PlayerWorkspace);
      setMessage('Đã nhận nhiệm vụ. Chọn vật chứng để lập lời giải rồi nộp.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể nhận nhiệm vụ.');
    } finally { setBusy(false); }
  }

  async function handleSubmitMission(playerMissionId: string) {
    if (!lobby || !playerWorkspace) return;
    const answerKey = missionAnswerSelections[playerMissionId];
    if (!answerKey) { setErrorMessage('Chọn một đáp án trước khi nộp.'); return; }
    setBusy(true); setMessage(''); setErrorMessage('');
    try {
      const { data, error } = await supabase.rpc('submit_player_mission', {
        p_room_id: lobby.room_id,
        p_player_mission_id: playerMissionId,
        p_answer_key: missionAnswerSelections[playerMissionId],
      });
      if (error) throw error;
      const result = data as {correct:boolean;attempts_used:number;attempts_remaining:number;locked:boolean;awarded_points:number;feedback:string};
      const { data: workspace, error: workspaceError } = await supabase.rpc('get_my_player_workspace', { p_room_id: lobby.room_id });
      if (workspaceError) throw workspaceError;
      setPlayerWorkspace(workspace as PlayerWorkspace);
      setMessage(result.correct
        ? `Đúng! Nhận ${result.awarded_points} điểm. Đã mở bước tiếp theo.`
        : result.locked
          ? 'Đây là lần nộp thứ ba. Nhiệm vụ khóa và nhận 0 điểm.'
          : `Chưa chính xác. Đã dùng ${result.attempts_used}/2 lượt, còn ${result.attempts_remaining} lượt.`);
      if (result.correct || result.locked) {
        setMissionAnswerSelections((old) => { const next = { ...old }; delete next[playerMissionId]; return next; });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể chấm nhiệm vụ.');
    } finally { setBusy(false); }
  }

  async function handleSubmitVerdict() {
    if (!lobby || lobby.my_role !== 'player') return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      const answers = { ...verdictDraft };
      const { error } = await supabase.rpc('submit_final_verdict', {
        p_room_id: lobby.room_id,
        p_answers: answers,
      });
      if (error) throw error;
      setPlayerVerdict({ answers, submitted_at: new Date().toISOString(), locked: false });
      setMessage('Đã lưu kết luận cuối. Mày có thể cập nhật trước khi kết thúc ván.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể nộp kết luận.');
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

  useEffect(() => {
    if (!lobby || lobby.my_role !== 'player' || lobby.status !== 'active' && lobby.status !== 'finished') {
      setPlayerVerdict(null);
      setVerdictDraft({ suspect: '', motive: '', method: '', evidence: '', unresolved: '' });
      return;
    }
    let alive = true;
    supabase.from('final_verdicts')
      .select('answers, submitted_at, locked')
      .eq('room_id', lobby.room_id)
      .eq('member_id', lobby.my_member_id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive || error || !data) return;
        const answers = data.answers as Record<string, string>;
        setPlayerVerdict({ answers, submitted_at: data.submitted_at, locked: data.locked });
        setVerdictDraft({
          suspect: answers.suspect ?? '',
          motive: answers.motive ?? '',
          method: answers.method ?? '',
          evidence: answers.evidence ?? '',
          unresolved: answers.unresolved ?? '',
        });
      });
    return () => { alive = false; };
  }, [lobby?.room_id, lobby?.my_member_id, lobby?.my_role, lobby?.status, supabase]);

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
      <section className="estate-cover" aria-label="Dinh Bạch Tùng">
        <div className="estate-cover-copy">
          <span className="estate-stamp">HỒ SƠ 12 · 12 · 2026</span>
          <p className="eyebrow">DINH BẠCH TÙNG · HỒ SƠ GIA TỘC</p>
          <h2>Trong căn nhà này,<br/>không có bí mật nào chết yên.</h2>
          <p>Những tờ gia phả đã bị sửa. Một người đã chết. Bốn người còn sống đều đang giữ một phần sự thật.</p>
        </div>
        <div className="estate-cover-caption">BẮC BỘ · 22:43 · MƯA ĐÊM</div>
      </section>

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
          <button className="google-button" type="button" onClick={handleGoogleSignIn} disabled={busy}>
            <span className="google-mark" aria-hidden="true">G</span>
            {busy ? 'Đang chuyển đến Google…' : 'Tiếp tục với Google'}
          </button>
          <div className="auth-divider"><span>hoặc đăng nhập bằng email</span></div>
          <form onSubmit={handleAuth} className="form-grid">
            <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="email@example.com" /></label>
            <label>Mật khẩu<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required placeholder="Ít nhất 6 ký tự" /></label>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Đang xử lý…' : mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
          </form>
          <p className="note">Mỗi người chơi dùng một tài khoản riêng. Nếu đăng ký yêu cầu xác nhận email, hãy mở email xác nhận trước khi đăng nhập.</p>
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
                <div className="meta-card"><span>Vai trò của mày</span><strong>NGƯỜI CHƠI</strong></div>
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
                {lobby.members.map((member) => {
                  const canChoose = lobby.status === 'lobby' && member.id === lobby.my_member_id;
                  const occupied = lobby.members.filter((other) => other.id !== member.id && other.character_key).map((other) => other.character_key as string);
                  return (
                    <div className="roster-row" key={member.id}>
                      <div className="avatar-mark">{member.display_name.slice(0, 1).toUpperCase()}</div>
                      <div className="roster-person">
                        <strong>{member.display_name}{member.id === lobby.my_member_id ? ' (mày)' : ''}</strong>
                        <span>{member.character_key ? 'Nhân vật: ' + (CHARACTER_LABELS[member.character_key] ?? member.character_key) : 'Chưa chọn nhân vật'}</span>
                        {canChoose && (
                          <select className="character-select" value={member.character_key ?? ''} disabled={busy}
                            onChange={(event) => handleChooseCharacter(member.id, event.target.value)}>
                            <option value="">Chọn nhân vật</option>
                            {Object.entries(CHARACTER_LABELS).map(([key, label]) => (
                              <option key={key} value={key} disabled={occupied.includes(key)}>{label}{occupied.includes(key) ? ' · Đã chọn' : ''}</option>
                            ))}
                          </select>
                        )}
                      </div>
                      <span className="role-pill">NGƯỜI CHƠI</span>
                    </div>
                  );
                })}
                {lobby.members.length === 0 && <p className="muted">Chưa có thành viên nào trong phòng.</p>}
              </div>
              {lobby.status === 'lobby' ? (
                <>
                <div className="gm-controls">
                  <div>
                    <p className="eyebrow">KHỞI ĐỘNG PHÒNG</p>
                    <h3>{lobby.status === 'lobby' ? 'Mọi người đã sẵn sàng?' : 'Game đã được bắt đầu'}</h3>
                    <p className="muted">Cần đủ 4 người, mỗi người chọn một nhân vật khác nhau. Game tự vận hành, không cần quản trò.</p>
                  </div>
                  <button className="primary-button start-button" onClick={handleStartRoom} disabled={busy || lobby.status !== 'lobby' || lobby.members.filter((m) => m.role === 'player').length !== 4 || lobby.members.filter((m) => m.role === 'player' && m.character_key).length !== 4 || new Set(lobby.members.filter((m) => m.role === 'player').map((m) => m.character_key)).size !== 4}>
                    {busy ? 'Đang xử lý…' : lobby.status === 'lobby' ? 'Bắt đầu Gia Phả Máu' : 'Đã bắt đầu'}
                  </button>
                </div>
                
                </>
              ) : (lobby.status === 'active' || lobby.status === 'finished') ? (
                <div className="player-waiting player-workspace">
                  <div className="act-vote-panel"><div><strong>Biểu quyết chuyển hồi</strong><p className="muted">Ít nhất 3/4 người chơi phải đồng ý để mở hồi tiếp theo.</p></div><button className="secondary-button" onClick={handleVoteToAdvance} disabled={busy || lobby.current_act >= 5}>Đồng ý sang hồi tiếp</button></div>
                  <PlayerStory act={playerWorkspace?.current_act ?? lobby.current_act} decisions={storyDecisions} onDecision={handleStoryDecision} busy={busy} onJump={(id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
                  {loadingPlayerWorkspace && !playerWorkspace ? <div className="lobby-loading"><span className="spinner" /> Đang mở hồ sơ riêng…</div> : playerWorkspace ? (
                    <>
                      <p className="eyebrow">HỒ SƠ CÁ NHÂN · HỒI {playerWorkspace.current_act}</p>
                      <h3>{playerWorkspace.profile.name}</h3>
                      <p className="muted">{playerWorkspace.profile.role_label}</p>
                      <section className="character-dossier-banner"><Portrait slug={CHARACTER_PORTRAITS[playerWorkspace.character_key] ?? "khai"} className="dossier-portrait" /><div><span className="eyebrow">HỒ SƠ NHÂN VẬT · ĐANG MỞ</span><h3>{playerWorkspace.profile.name}</h3><p>{playerWorkspace.profile.role_label}</p></div></section>
                      <section className="workspace-section"><h4>Danh tính công khai</h4><p>{playerWorkspace.profile.public_profile?.public}</p>
                        {playerWorkspace.profile.public_profile?.facts?.map(([label, value]) => <p className="workspace-fact" key={label}><strong>{label}:</strong> {value}</p>)}
                      </section>
                      <section className="workspace-section private-dossier"><h4>Mục tiêu riêng</h4><p>{playerWorkspace.profile.private_profile?.goal}</p><h4>Bí mật nhân vật</h4><p>{playerWorkspace.profile.private_profile?.secret}</p></section>
                      <div className="workspace-grid">
                        <details className="workspace-section evidence-library" id="player-evidence">
                          <summary className="evidence-library-summary"><span><strong>Kho vật chứng đã thu thập</strong><small>{playerWorkspace.evidence?.length ?? 0} tài liệu · Chỉ gồm hồ sơ đã được mở cho nhân vật này</small></span><span>Mở kho ▾</span></summary>
                          <p className="section-intro">Đây là hồ sơ đã thu thập, không phải danh sách gợi ý đáp án. Vật chứng riêng chỉ chủ nhân nhìn thấy cho đến khi chủ động công khai.</p>
                          {playerWorkspace.evidence?.length ? playerWorkspace.evidence.map((item) => <details className="workspace-item clue-accordion evidence-card" key={item.id}><summary><span className="evidence-thumb"><EvidenceIllustration code={item.evidence_code} /></span><span className="evidence-card-copy"><strong>{item.evidence_code} · {item.title}</strong><small>{item.visibility === 'assigned' ? (item.is_shared ? 'ĐÃ CÔNG KHAI CHO CẢ NHÓM' : 'VẬT CHỨNG RIÊNG · CHỈ BẠN THẤY') : 'VẬT CHỨNG CHUNG'} · HỒI {item.act}</small></span><span className="evidence-open">Mở ▾</span></summary><p>{item.content?.description ?? 'Chưa có mô tả.'}</p>{item.content?.location && <small>Địa điểm: {item.content.location}</small>}{item.visibility === 'assigned' && !item.is_shared && <button className="secondary-button reveal-evidence-button" disabled={busy} onClick={() => handleShareEvidence(item.id)}>Công khai vật chứng này cho nhóm</button>}</details>) : <p className="muted">Chưa nhận được vật chứng.</p>}
                        </details>
                        <section className="workspace-section witness-library" id="player-witnesses"><h4>Lời khai ({playerWorkspace.witness_statements?.length ?? 0})</h4><p className="section-intro">Lời khai có thể đúng một phần, sai một phần, hoặc bị giới hạn bởi điều người nói thực sự biết.</p>
                          {playerWorkspace.witness_statements?.length ? playerWorkspace.witness_statements.map((item) => <details className="workspace-item clue-accordion witness-card" key={item.id}><summary><Portrait slug={NPC_PORTRAITS[item.speaker] ?? "baobao"} className="witness-portrait" /><span><strong>{item.code} · {item.title}</strong><small>{item.speaker} · {item.speaker_role}</small></span><span>Đọc lời khai ▾</span></summary><small>{item.speaker} · {item.speaker_role} · {item.time}</small><p>{item.text}</p></details>) : <p className="muted">Chưa có lời khai.</p>}
                        </section>
                      </div>
                      <section className="workspace-section mission-board" id="player-missions">
                        <div className="mission-board-heading"><div><p className="eyebrow">NHIỆM VỤ ĐANG MỞ</p><h4>Việc cần giải quyết</h4></div><span className="mission-order-note">Cá nhân trước · Nhiệm vụ chung sau</span></div>
                        {playerWorkspace.missions?.length ? playerWorkspace.missions.map((item) => <article className="workspace-item mission-player-card mission-single-card" key={item.player_mission_id}>
                          <div className="mission-card-heading"><span className="mission-index">HỒI {item.act} · {item.mission_type}</span><span className={`mission-status status-${item.status}`}>{item.status === 'in_progress' ? 'ĐANG GIẢI' : 'NHIỆM VỤ MỚI'}</span></div>
                          <h3>{item.title}</h3>
                          <p className="mission-prompt">{item.description}</p>
                          <small className="mission-points">Thưởng tối đa: {item.max_points} điểm</small>
                          {item.status === 'available' && <button className="secondary-button mission-action" disabled={busy} onClick={() => handlePlayerMissionAction(item.player_mission_id, 'in_progress')}>Mở nhiệm vụ</button>}
                          {item.status === 'in_progress' && <>
                            <p className="mission-attempt-counter">Đã nộp {item.attempt_count ?? 0}/2 lần · Còn {Math.max(0,2-(item.attempt_count ?? 0))} lần. Lần nộp thứ ba sẽ khóa nhiệm vụ và nhận 0 điểm.</p>
                            <div className="mission-answer-options" role="group" aria-label="Chọn đáp án">
                              {(item.answer_options ?? []).map((option) => <button type="button" key={option.id}
                                className={`mission-answer-option ${missionAnswerSelections[item.player_mission_id] === option.id ? 'selected' : ''}`}
                                disabled={busy} aria-pressed={missionAnswerSelections[item.player_mission_id] === option.id}
                                onClick={() => setMissionAnswerSelections((old) => ({ ...old, [item.player_mission_id]: option.id }))}>
                                <span className="answer-radio">{missionAnswerSelections[item.player_mission_id] === option.id ? '●' : '○'}</span><span>{option.label}</span>
                              </button>)}
                            </div>
                            <button className="primary-button mission-action" disabled={busy || !missionAnswerSelections[item.player_mission_id]} onClick={() => handleSubmitMission(item.player_mission_id)}>Nộp đáp án</button>
                          </>}
                          {(item.status === 'completed' || item.status === 'failed') && <p className="mission-award">{item.status === 'completed' ? 'Đã hoàn thành' : 'Đã khóa'} · {item.awarded_points}/{item.max_points} điểm</p>}
                        </article>) : <div className="mission-empty-state"><strong>Chưa có nhiệm vụ mới.</strong><p>Hoàn thành nhiệm vụ cá nhân để mở nhiệm vụ tiếp theo. Nhiệm vụ chung chỉ xuất hiện sau cùng.</p></div>}
                      </section>
                      <section className="workspace-section private-dossier verdict-panel">
                        <p className="eyebrow">LẬP LUẬN CUỐI VÁN</p>
                        <h4>Kết luận điều tra</h4>
                        {playerWorkspace.current_act >= 5 || lobby.status === 'finished' ? (
                          <>
                            {playerVerdict?.locked && <p className="verdict-locked">Kết luận đã khóa. Không thể chỉnh sửa.</p>}
                            <label>Ai chịu trách nhiệm trong cái chết của luật sư Gia Bảo?
                              <select value={verdictDraft.suspect} disabled={busy || playerVerdict?.locked} onChange={(e) => setVerdictDraft({ ...verdictDraft, suspect: e.target.value })}><option value="">Chọn một đáp án</option>{['Lâm Yên','Vũ Khải','Vũ Khang','Vũ Lam','Chưa đủ chứng cứ'].map(x=><option key={x} value={x}>{x}</option>)}</select>
                            </label>
                            <label>Động cơ chính là gì?
                              <select value={verdictDraft.motive} disabled={busy || playerVerdict?.locked} onChange={(e) => setVerdictDraft({ ...verdictDraft, motive: e.target.value })}><option value="">Chọn một đáp án</option>{['Tranh chấp di chúc và quyền thừa kế','Che giấu bí mật huyết thống','Trả thù cá nhân','Bịt đầu mối về hồ sơ gia đình','Chưa đủ chứng cứ'].map(x=><option key={x} value={x}>{x}</option>)}</select>
                            </label>
                            <label>Diễn biến phù hợp nhất với chứng cứ?
                              <select value={verdictDraft.method} disabled={busy || playerVerdict?.locked} onChange={(e) => setVerdictDraft({ ...verdictDraft, method: e.target.value })}><option value="">Chọn một đáp án</option>{['Cuộc gặp với Yên bị khai thiếu; đồng hồ bị chỉnh sau khi camera mất tín hiệu','Nạn nhân tử vong đúng 22:43 như đồng hồ ghi','Có người đột nhập từ cửa chính sau khi camera tắt','Chưa đủ dữ kiện để tái dựng'].map(x=><option key={x} value={x}>{x}</option>)}</select>
                            </label>
                            <label>Nhóm chứng cứ nào hỗ trợ kết luận?
                              <select value={verdictDraft.evidence} disabled={busy || playerVerdict?.locked} onChange={(e) => setVerdictDraft({ ...verdictDraft, evidence: e.target.value })}><option value="">Chọn một đáp án</option>{['Lịch hẹn, nhật ký ra vào và lời khai về cuộc gặp','Chỉ bản nháp di chúc','Chỉ dấu son trên ly nước','Chưa có chứng cứ đủ mạnh'].map(x=><option key={x} value={x}>{x}</option>)}</select>
                            </label>
                            <label>Điểm nào vẫn chưa thể giải thích? (không bắt buộc)
                              <select value={verdictDraft.unresolved} disabled={busy || playerVerdict?.locked} onChange={(e) => setVerdictDraft({ ...verdictDraft, unresolved: e.target.value })}><option value="">Chưa chọn</option>{['Danh tính người trong ảnh bị xé','Ai đã mượn thẻ khách','Thời điểm tử vong chính xác','Không còn điểm chưa rõ'].map(x=><option key={x} value={x}>{x}</option>)}</select>
                            </label>
                            <div className="gm-button-row">
                              <button className="primary-button" disabled={busy || playerVerdict?.locked || !verdictDraft.suspect.trim() || !verdictDraft.motive.trim() || !verdictDraft.method.trim() || !verdictDraft.evidence.trim()} onClick={handleSubmitVerdict}>{busy ? 'Đang nộp…' : playerVerdict ? 'Cập nhật kết luận' : 'Nộp kết luận cuối'}</button>
                              {playerVerdict && <span className="muted">Đã nộp lúc {new Date(playerVerdict.submitted_at).toLocaleString('vi-VN')}</span>}
                            </div>
                          </>
                        ) : <p className="muted">Kết luận cuối sẽ mở khi cả nhóm bước vào Hồi 5.</p>}
                      </section>
                    </>
                  ) : <p className="muted">Chưa tải được hồ sơ. Kiểm tra kết nối rồi tải lại trang.</p>}
                </div>
              ) : (
                <div className="player-waiting">
                  <p className="eyebrow">KHU VỰC NGƯỜI CHƠI</p>
                  <h3>Đang chờ đủ bốn người chơi</h3>
                  <p className="muted">Chọn nhân vật của mày trước khi bắt đầu. Danh sách thành viên tự đồng bộ khoảng 4 giây một lần.</p>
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
              <p className="eyebrow">PHÒNG CHƠI 4 NGƯỜI</p>
              <h3>Tạo phòng mới</h3>
              <p className="muted">Người tạo phòng là người chơi đầu tiên. Phòng cần đủ 4 người để bắt đầu.</p>
              <button className="primary-button" onClick={handleCreateRoom} disabled={busy}>{busy ? 'Đang xử lý…' : 'Tạo phòng điều tra'}</button>
            </section>
            <section className="room-card">
              <p className="eyebrow">ĐÃ CÓ MÃ PHÒNG?</p>
              <h3>Tham gia phòng</h3>
              <p className="muted">Nhập mã 8 ký tự do người tạo phòng chia sẻ.</p>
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
