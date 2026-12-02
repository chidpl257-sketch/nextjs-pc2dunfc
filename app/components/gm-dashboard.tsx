'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Member = {
  id: string; display_name: string; role: 'gm' | 'player'; character_key: string | null;
  profile?: { name: string; role_label: string; public_profile: Record<string, unknown>; private_profile: { goal?: string; secret?: string } } | null;
};
type Evidence = {
  id: string; code: string; title: string; act: number; visibility: string; assigned_character: string | null;
  content: Record<string, unknown>; gm_content: Record<string, unknown>; released_at: string | null;
  assigned_players: Array<{ member_id: string; display_name: string }>;
};
type Mission = {
  id: string; code: string; title: string; act: number; act_end: number; mission_type: string;
  assigned_character: string | null; description_player: string; instructions_gm: string | null;
  metadata: Record<string, unknown>; max_points: number; released_at: string | null;
  players: Array<{ assignment_id: string; member_id: string; display_name: string; status: string; awarded_points: number }>;
};
type Witness = {
  id: string; code: string; title: string; act: number; speaker: string; speaker_role: string;
  time: string | null; text: string; links: unknown[]; access: string; assigned_character: string | null;
  gm_content: Record<string, unknown>; released_at: string | null;
  assigned_players: Array<{ member_id: string; display_name: string }>;
};
type Snapshot = {
  room: { id: string; title: string; status: string; join_code: string; current_act: number };
  game_state: { phase: string; timer_started_at: string | null; timer_duration_seconds: number | null };
  members: Member[]; evidence: Evidence[]; missions: Mission[]; witness_statements: Witness[];
  scores: Array<{ member_id: string; display_name: string; category: string; points: number; max_points: number; note_gm: string | null }>;
  verdicts: Array<{ member_id: string; display_name: string; answers: Record<string, unknown>; submitted_at: string; locked: boolean }>;
};
const characterNames: Record<string, string> = { minh: 'Nguyễn Hoàng Minh', an: 'Hoàng An', diep: 'Trần Ngọc Diệp', chau: 'Bảo Châu' };
function formatValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '—';
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

export function GmDashboard({ supabase, roomId }: { supabase: SupabaseClient; roomId: string }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [targetMember, setTargetMember] = useState('');
  const [evidenceCode, setEvidenceCode] = useState('');
  const [missionCode, setMissionCode] = useState('');
  const [timerMinutes, setTimerMinutes] = useState('30');
  const [scoreCategory, setScoreCategory] = useState('Điều tra');
  const [scorePoints, setScorePoints] = useState('0');
  const [scoreMaxPoints, setScoreMaxPoints] = useState('10');
  const [scoreNote, setScoreNote] = useState('');
  const [missionReviewPoints, setMissionReviewPoints] = useState<Record<string, string>>({});
  const [missionReviewNotes, setMissionReviewNotes] = useState<Record<string, string>>({});
  const [clock, setClock] = useState(Date.now());

  const refresh = useCallback(async () => {
    const { data, error: requestError } = await supabase.rpc('get_gm_room_dashboard', { p_room_id: roomId });
    if (requestError) { setError(requestError.message); setLoading(false); return; }
    setSnapshot(data as Snapshot); setLoading(false); setError('');
  }, [roomId, supabase]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data, error: requestError } = await supabase.rpc('get_gm_room_dashboard', { p_room_id: roomId });
      if (!alive) return;
      if (requestError) setError(requestError.message);
      else { setSnapshot(data as Snapshot); setError(''); }
      setLoading(false);
    };
    void load();
    const poll = window.setInterval(() => { if (alive) void refresh(); }, 5000);
    return () => { alive = false; window.clearInterval(poll); };
  }, [refresh, roomId, supabase]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const players = useMemo(() => snapshot?.members.filter((member) => member.role === 'player') ?? [], [snapshot]);
  const remainingSeconds = useMemo(() => {
    const started = snapshot?.game_state?.timer_started_at;
    const duration = snapshot?.game_state?.timer_duration_seconds;
    if (!started || !duration) return null;
    return Math.max(0, duration - Math.floor((clock - new Date(started).getTime()) / 1000));
  }, [clock, snapshot]);
  const remainingLabel = remainingSeconds === null ? 'Chưa chạy' :
    String(Math.floor(remainingSeconds / 60)).padStart(2, '0') + ':' + String(remainingSeconds % 60).padStart(2, '0');

  async function action(task: () => Promise<{ error: { message: string } | null }>, success: string) {
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await task();
      if (result.error) throw new Error(result.error.message);
      setNotice(success); await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Thao tác thất bại.');
    } finally { setBusy(false); }
  }

  async function releaseAct() {
    await action(async () => {
      const { error } = await supabase.rpc('release_current_act_content', { p_room_id: roomId });
      return { error };
    }, 'Đã phát nội dung của hồi hiện tại.');
  }
  async function advanceAct() {
    await action(async () => {
      const { error } = await supabase.rpc('gm_advance_act', { p_room_id: roomId });
      return { error };
    }, 'Đã chuyển hồi và tự động phát nội dung mới.');
  }
  async function grantEvidence() {
    if (!targetMember || !evidenceCode.trim()) return;
    await action(async () => {
      const { error } = await supabase.rpc('gm_grant_evidence', {
        p_room_id: roomId, p_member_id: targetMember, p_evidence_code: evidenceCode.trim(),
      });
      return { error };
    }, 'Đã cấp vật chứng cho người chơi.');
  }
  async function assignMission() {
    if (!targetMember || !missionCode.trim()) return;
    await action(async () => {
      const { error } = await supabase.rpc('gm_assign_mission', {
        p_room_id: roomId, p_member_id: targetMember, p_mission_code: missionCode.trim(),
      });
      return { error };
    }, 'Đã giao nhiệm vụ cho người chơi.');
  }
  async function reviewMission(assignmentId: string, decision: 'completed' | 'failed') {
    const points = Number(missionReviewPoints[assignmentId] ?? '0');
    if (!Number.isInteger(points) || points < 0) {
      setError('Điểm nhiệm vụ phải là số nguyên không âm.');
      return;
    }
    await action(async () => {
      const { error } = await supabase.rpc('gm_review_mission', {
        p_room_id: roomId,
        p_player_mission_id: assignmentId,
        p_decision: decision,
        p_awarded_points: points,
        p_note: missionReviewNotes[assignmentId]?.trim() || null,
      });
      return { error };
    }, decision === 'completed' ? 'Đã duyệt hoàn thành và cập nhật điểm.' : 'Đã đánh dấu nhiệm vụ chưa đạt và cập nhật điểm.');
  }

  async function saveScore() {
    const points = Number(scorePoints);
    const maxPoints = Number(scoreMaxPoints);
    if (!targetMember || !scoreCategory.trim() || !Number.isInteger(points) || !Number.isInteger(maxPoints) || maxPoints < 1 || points < 0 || points > maxPoints) {
      setError('Chọn người chơi, nhập hạng mục và điểm hợp lệ (0 đến điểm tối đa).');
      return;
    }
    await action(async () => {
      const { error } = await supabase.rpc('gm_upsert_score', {
        p_room_id: roomId,
        p_member_id: targetMember,
        p_category: scoreCategory.trim(),
        p_points: points,
        p_max_points: maxPoints,
        p_note_gm: scoreNote.trim() || null,
      });
      return { error };
    }, 'Đã lưu điểm. Nhập lại cùng hạng mục để chỉnh sửa.');
  }
  async function setVerdictLock(memberId: string, locked: boolean) {
    await action(async () => {
      const { error } = await supabase.rpc('gm_set_verdict_lock', {
        p_room_id: roomId, p_member_id: memberId, p_locked: locked,
      });
      return { error };
    }, locked ? 'Đã khóa kết luận của người chơi.' : 'Đã mở khóa kết luận.');
  }

  async function startTimer() {
    const minutes = Number(timerMinutes);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 240) { setError('Thời lượng cần từ 1 đến 240 phút.'); return; }
    await action(async () => {
      const { error } = await supabase.from('game_state').update({
        timer_started_at: new Date().toISOString(), timer_duration_seconds: Math.round(minutes * 60),
        updated_at: new Date().toISOString(),
      }).eq('room_id', roomId);
      return { error };
    }, 'Đã chạy đồng hồ ' + minutes + ' phút.');
  }
  async function stopTimer() {
    await action(async () => {
      const { error } = await supabase.from('game_state').update({
        timer_started_at: null, timer_duration_seconds: null, updated_at: new Date().toISOString(),
      }).eq('room_id', roomId);
      return { error };
    }, 'Đã dừng đồng hồ.');
  }
  async function togglePause() {
    if (!snapshot) return;
    const paused = snapshot.room.status !== 'paused';
    setBusy(true); setError(''); setNotice('');
    try {
      const { error: roomError } = await supabase.from('rooms').update({ status: paused ? 'paused' : 'active' }).eq('id', roomId);
      if (roomError) throw roomError;
      const { error: stateError } = await supabase.from('game_state').update({
        phase: paused ? 'paused' : 'act_' + snapshot.room.current_act, updated_at: new Date().toISOString(),
      }).eq('room_id', roomId);
      if (stateError) throw stateError;
      setNotice(paused ? 'Đã tạm dừng ván chơi.' : 'Đã tiếp tục ván chơi.');
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể đổi trạng thái ván chơi.');
    } finally { setBusy(false); }
  }
  async function finishGame() {
    if (!window.confirm('Kết thúc ván Gia Phả Máu? Người chơi sẽ không thể tiếp tục tiến trình.')) return;
    await action(async () => {
      const { error } = await supabase.from('rooms').update({ status: 'finished' }).eq('id', roomId);
      if (error) return { error };
      const state = await supabase.from('game_state').update({
        phase: 'finished', timer_started_at: null, timer_duration_seconds: null, updated_at: new Date().toISOString(),
      }).eq('room_id', roomId);
      return { error: state.error };
    }, 'Đã kết thúc ván chơi.');
  }

  if (loading) return <div className="gm-dashboard"><div className="lobby-loading"><span className="spinner" /> Đang tải bảng quản trò…</div></div>;
  if (!snapshot) return <div className="gm-dashboard"><p className="error-message">{error || 'Không tải được dữ liệu quản trò.'}</p></div>;

  return (
    <section className="gm-dashboard">
      <div className="gm-dashboard-heading">
        <div><p className="eyebrow">GM CONTROL ROOM</p><h3>Bảng điều khiển quản trò</h3>
          <p className="muted">Tự đồng bộ mỗi 5 giây · Hồi {snapshot.room.current_act}/5 · {snapshot.room.status.toUpperCase()}</p></div>
        <div className="gm-timer"><span>ĐỒNG HỒ</span><strong>{remainingLabel}</strong></div>
      </div>
      <div className="gm-stat-grid">
        <div className="meta-card"><span>Người chơi</span><strong>{players.length}/4</strong></div>
        <div className="meta-card"><span>Vật chứng</span><strong>{snapshot.evidence.length}</strong></div>
        <div className="meta-card"><span>Nhiệm vụ</span><strong>{snapshot.missions.length}</strong></div>
        <div className="meta-card"><span>Lời khai</span><strong>{snapshot.witness_statements.length}</strong></div>
      </div>
      <div className="gm-action-grid">
        <section className="workspace-section"><h4>Điều khiển hồi</h4>
          <p className="muted">Phát lại nội dung hồi hiện tại hoặc chuyển hồi bằng một thao tác nguyên tử.</p>
          <div className="gm-button-row">
            <button className="secondary-button" disabled={busy || snapshot.room.status !== 'active'} onClick={releaseAct}>Phát nội dung hồi này</button>
            <button className="primary-button" disabled={busy || snapshot.room.status !== 'active' || snapshot.room.current_act >= 5} onClick={advanceAct}>Chuyển sang hồi tiếp</button>
          </div>
          <div className="gm-button-row">
            <button className="secondary-button" disabled={busy || snapshot.room.status === 'finished'} onClick={togglePause}>{snapshot.room.status === 'paused' ? 'Tiếp tục ván' : 'Tạm dừng'}</button>
            <button className="quiet-button" disabled={busy || snapshot.room.status === 'finished'} onClick={finishGame}>Kết thúc ván</button>
          </div>
        </section>
        <section className="workspace-section"><h4>Đồng hồ đếm ngược</h4>
          <label>Thời lượng (phút)<input type="number" min="1" max="240" value={timerMinutes} onChange={(event) => setTimerMinutes(event.target.value)} /></label>
          <div className="gm-button-row"><button className="primary-button" disabled={busy} onClick={startTimer}>Bắt đầu / đặt lại</button>
            <button className="secondary-button" disabled={busy} onClick={stopTimer}>Dừng</button></div>
        </section>
      </div>
      <section className="workspace-section"><h4>Phân phối vật chứng và nhiệm vụ</h4>
        <div className="gm-assignment-grid">
          <label>Người nhận<select value={targetMember} onChange={(event) => setTargetMember(event.target.value)}>
            <option value="">Chọn người chơi</option>
            {players.map((member) => <option key={member.id} value={member.id}>{member.display_name} · {characterNames[member.character_key ?? ''] ?? 'Chưa có nhân vật'}</option>)}
          </select></label>
          <label>Mã vật chứng<input value={evidenceCode} onChange={(event) => setEvidenceCode(event.target.value.toUpperCase())} placeholder="Ví dụ: E01" /></label>
          <button className="secondary-button" disabled={busy || !targetMember || !evidenceCode.trim()} onClick={grantEvidence}>Cấp vật chứng</button>
          <label>Mã nhiệm vụ<input value={missionCode} onChange={(event) => setMissionCode(event.target.value.toUpperCase())} placeholder="Ví dụ: M01" /></label>
          <button className="secondary-button" disabled={busy || !targetMember || !missionCode.trim()} onClick={assignMission}>Giao nhiệm vụ</button>
        </div>
      </section>
      <section className="workspace-section"><h4>Nhân vật và hồ sơ riêng</h4><div className="workspace-grid">
        {players.map((member) => <article className="workspace-item" key={member.id}>
          <strong>{member.display_name} · {characterNames[member.character_key ?? ''] ?? 'Chưa chọn nhân vật'}</strong>
          {member.profile && <details><summary>Xem hồ sơ GM</summary><p><b>Mục tiêu:</b> {member.profile.private_profile?.goal}</p><p><b>Bí mật:</b> {member.profile.private_profile?.secret}</p></details>}
        </article>)}
      </div></section>
      <section className="workspace-section"><h4>Danh mục vật chứng ({snapshot.evidence.length})</h4>
        {snapshot.evidence.map((item) => <details className="gm-content-row" key={item.id}>
          <summary><b>{item.code} · {item.title}</b><span>Hồi {item.act} · {item.visibility} · {item.released_at ? 'Đã phát' : 'Chưa phát'}</span></summary>
          <p>{formatValue(item.content)}</p><p><b>Ghi chú GM:</b> {formatValue(item.gm_content)}</p>
          <small>Đã cấp: {item.assigned_players.map((player) => player.display_name).join(', ') || 'Chưa cấp riêng'}</small>
        </details>)}
      </section>
      <section className="workspace-section"><h4>Nhiệm vụ ({snapshot.missions.length})</h4>
        {snapshot.missions.map((item) => <details className="gm-content-row" key={item.id}>
          <summary><b>{item.code} · {item.title}</b><span>Hồi {item.act}{item.act_end > item.act ? '–' + item.act_end : ''} · {item.mission_type}</span></summary>
          <p>{item.description_player}</p><p><b>Hướng dẫn GM:</b> {formatValue(item.instructions_gm)}</p>
          <p><b>Metadata:</b> {formatValue(item.metadata)}</p>
          <small>Điểm tối đa: {item.max_points}</small>
          {item.players.length ? item.players.map((player) => <div className="gm-mission-review" key={player.assignment_id}>
            <div className="mission-card-heading"><b>{player.display_name}</b><span className={`mission-status status-${player.status}`}>{({ locked: 'Đang khóa', available: 'Đã giao', in_progress: 'Đang làm', submitted: 'Chờ duyệt', completed: 'Hoàn thành', failed: 'Chưa đạt' } as Record<string, string>)[player.status] ?? player.status}</span></div>
            {player.status === 'submitted' || player.status === 'completed' || player.status === 'failed' ? <>
              <label>Điểm duyệt (tối đa {item.max_points})
                <input type="number" min="0" max={item.max_points} step="1"
                  value={missionReviewPoints[player.assignment_id] ?? String(player.awarded_points)}
                  onChange={(event) => setMissionReviewPoints({ ...missionReviewPoints, [player.assignment_id]: event.target.value })} />
              </label>
              <label>Ghi chú GM
                <input value={missionReviewNotes[player.assignment_id] ?? ''} onChange={(event) => setMissionReviewNotes({ ...missionReviewNotes, [player.assignment_id]: event.target.value })} placeholder="Nhận xét nội bộ…" />
              </label>
              <div className="gm-button-row">
                <button className="primary-button" disabled={busy || Number(missionReviewPoints[player.assignment_id] ?? player.awarded_points) > item.max_points} onClick={() => reviewMission(player.assignment_id, 'completed')}>Duyệt hoàn thành</button>
                <button className="secondary-button" disabled={busy || Number(missionReviewPoints[player.assignment_id] ?? player.awarded_points) > item.max_points} onClick={() => reviewMission(player.assignment_id, 'failed')}>Đánh dấu chưa đạt</button>
              </div>
            </> : <small>Điểm hiện tại: {player.awarded_points}/{item.max_points}</small>}
          </div>) : <small>Chưa giao cho người chơi nào.</small>}
        </details>)}
      </section>
      <section className="workspace-section"><h4>Lời khai ({snapshot.witness_statements.length})</h4>
        {snapshot.witness_statements.map((item) => <details className="gm-content-row" key={item.id}>
          <summary><b>{item.code} · {item.title}</b><span>Hồi {item.act} · {item.access} · {item.released_at ? 'Đã phát' : 'Chưa phát'}</span></summary>
          <p>{item.speaker} · {item.speaker_role} · {item.time}</p><p>{item.text}</p>
          <p><b>Ghi chú GM:</b> {formatValue(item.gm_content)}</p>
        </details>)}
      </section>
      <section className="workspace-section"><h4>Chấm điểm người chơi</h4>
        <p className="muted">Điểm được lưu theo từng người và từng hạng mục. Nhập lại cùng hạng mục để cập nhật, không tạo dòng điểm trùng.</p>
        <div className="score-entry-grid">
          <label>Người chơi<select value={targetMember} onChange={(event) => setTargetMember(event.target.value)}>
            <option value="">Chọn người chơi</option>
            {players.map((member) => <option key={member.id} value={member.id}>{member.display_name} · {characterNames[member.character_key ?? ''] ?? 'Chưa có nhân vật'}</option>)}
          </select></label>
          <label>Hạng mục<input value={scoreCategory} maxLength={80} onChange={(event) => setScoreCategory(event.target.value)} placeholder="Ví dụ: Điều tra" /></label>
          <label>Điểm đạt<input type="number" min="0" step="1" value={scorePoints} onChange={(event) => setScorePoints(event.target.value)} /></label>
          <label>Điểm tối đa<input type="number" min="1" step="1" value={scoreMaxPoints} onChange={(event) => setScoreMaxPoints(event.target.value)} /></label>
          <label className="score-note">Nhận xét của GM<input value={scoreNote} onChange={(event) => setScoreNote(event.target.value)} placeholder="Ghi chú nội bộ…" /></label>
          <button className="primary-button" disabled={busy || !targetMember} onClick={saveScore}>Lưu / cập nhật điểm</button>
        </div>
        {snapshot.scores.length ? snapshot.scores.map((score, index) => <p className="workspace-fact" key={score.member_id + score.category + index}>
          {score.display_name} · {score.category}: <b>{score.points}/{score.max_points}</b> {score.note_gm}</p>) : <p className="muted">Chưa có điểm được ghi nhận.</p>}
      </section>
      <section className="workspace-section"><h4>Kết luận cuối của người chơi</h4>
        {snapshot.verdicts.length ? snapshot.verdicts.map((verdict) => <details className="gm-content-row" key={verdict.member_id}>
          <summary><b>{verdict.display_name}</b><span>{verdict.locked ? 'Đã khóa' : 'Đã nộp · Chưa khóa'}</span></summary>
          <p>{formatValue(verdict.answers)}</p>
          <small>Nộp lúc {new Date(verdict.submitted_at).toLocaleString('vi-VN')}</small>
          <div className="gm-button-row"><button className="secondary-button" disabled={busy} onClick={() => setVerdictLock(verdict.member_id, !verdict.locked)}>{verdict.locked ? 'Mở khóa để sửa' : 'Khóa kết luận'}</button></div>
        </details>) : <p className="muted">Chưa có kết luận nào được nộp.</p>}
      </section>
      {notice && <p className="status-message" role="status">{notice}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
    </section>
  );
}
