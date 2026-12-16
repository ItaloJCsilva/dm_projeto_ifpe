import type { RoomStatus } from './types';

const STATUS_LABELS: Record<RoomStatus, string> = {
  LOBBY: 'Lobby',
  QUESTION_ACTIVE: 'Em andamento',
  QUESTION_RESULT: 'Em andamento',
  FINISHED: 'Finalizada',
  CANCELLED: 'Cancelada',
};

export function getRoomStatusLabel(status: RoomStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function isRoomActive(status: RoomStatus): boolean {
  return status === 'LOBBY' || status === 'QUESTION_ACTIVE' || status === 'QUESTION_RESULT';
}

export function isGameStatus(status: RoomStatus): boolean {
  return status === 'QUESTION_ACTIVE' || status === 'QUESTION_RESULT';
}

export function parseRoomPin(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();

  return trimmed && /^\d{6}$/.test(trimmed) ? trimmed : null;
}

export function formatPin(pin: string): string {
  return pin.replace(/(\d{3})(\d{3})/, '$1 $2');
}

export function normalizeDisplayName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function formatPoints(points: number): string {
  return String(points).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatRank(rank: number): string {
  return `${rank}º`;
}

export function getOrdinalLabel(rank: number): string {
  return `${rank}º lugar`;
}

export function getPlayerCountLabel(count: number): string {
  return count === 1 ? '1 jogador' : `${count} jogadores`;
}
