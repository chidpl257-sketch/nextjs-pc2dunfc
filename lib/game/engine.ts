/**
 * Gia Phả Máu — deterministic game rules.
 *
 * This module contains domain rules only. Authorization must still be enforced
 * by Supabase RLS/RPC; never trust a browser-supplied role as proof of GM access.
 */

export const CHARACTER_KEYS = ['minh', 'an', 'diep', 'chau'] as const;
export type CharacterKey = (typeof CHARACTER_KEYS)[number];

export type RoomStatus = 'lobby' | 'active' | 'paused' | 'finished';
export type MemberRole = 'gm' | 'player';
export type MissionStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'failed';

export interface RoomSnapshot {
  id: string;
  status: RoomStatus;
  currentAct: number;
}

export interface RoomMemberSnapshot {
  id: string;
  role: MemberRole;
  characterKey: CharacterKey | null;
}

export interface GameClock {
  startedAt: string | null;
  durationSeconds: number | null;
}

export type GameCommand =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'ADVANCE_ACT' }
  | { type: 'FINISH' };

export class GameRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameRuleError';
  }
}

export function assertActNumber(act: number): asserts act is 1 | 2 | 3 | 4 | 5 {
  if (!Number.isInteger(act) || act < 1 || act > 5) {
    throw new GameRuleError('Chặng chơi phải nằm trong khoảng 1 đến 5.');
  }
}

export function assertGm(member: RoomMemberSnapshot | null | undefined): asserts member is RoomMemberSnapshot & { role: 'gm' } {
  if (!member || member.role !== 'gm') {
    throw new GameRuleError('Chỉ quản trò mới được thực hiện thao tác này.');
  }
}

export function assignCharacter(
  members: RoomMemberSnapshot[],
  memberId: string,
  character: CharacterKey,
): RoomMemberSnapshot[] {
  const target = members.find((member) => member.id === memberId);
  if (!target) throw new GameRuleError('Không tìm thấy thành viên trong phòng.');
  if (target.role !== 'player') throw new GameRuleError('Không thể phân nhân vật cho tài khoản quản trò.');

  const occupied = members.find(
    (member) => member.id !== memberId && member.characterKey === character,
  );
  if (occupied) throw new GameRuleError('Nhân vật này đã được phân cho người chơi khác.');

  return members.map((member) =>
    member.id === memberId ? { ...member, characterKey: character } : member,
  );
}

export function assertRosterReady(members: RoomMemberSnapshot[]): void {
  const players = members.filter((member) => member.role === 'player');
  if (players.length !== 4) {
    throw new GameRuleError('Cần đúng 4 người chơi trước khi bắt đầu ván.');
  }
  const assigned = players.map((member) => member.characterKey).filter(Boolean);
  if (assigned.length !== 4 || new Set(assigned).size !== 4) {
    throw new GameRuleError('Cần phân đủ 4 nhân vật khác nhau trước khi bắt đầu.');
  }
  if (CHARACTER_KEYS.some((key) => !assigned.includes(key))) {
    throw new GameRuleError('Danh sách nhân vật chưa đầy đủ.');
  }
}

export function transitionRoom(
  room: RoomSnapshot,
  command: GameCommand,
): RoomSnapshot {
  assertActNumber(room.currentAct);

  switch (command.type) {
    case 'START':
      if (room.status !== 'lobby') throw new GameRuleError('Chỉ có thể bắt đầu từ phòng chờ.');
      return { ...room, status: 'active', currentAct: 1 };
    case 'PAUSE':
      if (room.status !== 'active') throw new GameRuleError('Chỉ có thể tạm dừng ván đang chơi.');
      return { ...room, status: 'paused' };
    case 'RESUME':
      if (room.status !== 'paused') throw new GameRuleError('Phòng hiện không ở trạng thái tạm dừng.');
      return { ...room, status: 'active' };
    case 'ADVANCE_ACT':
      if (room.status !== 'active') throw new GameRuleError('Chỉ có thể chuyển chặng khi ván đang chơi.');
      if (room.currentAct >= 5) throw new GameRuleError('Đã ở chặng cuối. Hãy kết thúc ván.');
      return { ...room, currentAct: room.currentAct + 1 };
    case 'FINISH':
      if (room.status !== 'active' && room.status !== 'paused') {
        throw new GameRuleError('Không thể kết thúc phòng ở trạng thái hiện tại.');
      }
      return { ...room, status: 'finished' };
  }
}

export function remainingSeconds(clock: GameClock, now = Date.now()): number | null {
  if (!clock.startedAt || clock.durationSeconds === null) return null;
  if (!Number.isFinite(clock.durationSeconds) || clock.durationSeconds < 0) {
    throw new GameRuleError('Thời lượng đồng hồ không hợp lệ.');
  }
  const startedAt = Date.parse(clock.startedAt);
  if (!Number.isFinite(startedAt)) throw new GameRuleError('Thời điểm bắt đầu đồng hồ không hợp lệ.');
  const elapsed = Math.max(0, Math.floor((now - startedAt) / 1000));
  return Math.max(0, clock.durationSeconds - elapsed);
}
