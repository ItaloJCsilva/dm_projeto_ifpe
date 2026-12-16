import { api } from '@/lib/api/client';
import type {
  CreateRoomPayload,
  JoinRoomPayload,
  JoinRoomResponse,
  RankingResponse,
  Room,
} from './types';

export const roomsApi = {
  create: async (payload: CreateRoomPayload): Promise<Room> => {
    const { data } = await api.post<Room>('/api/rooms', payload);
    return data;
  },

  listMine: async (): Promise<Room[]> => {
    const { data } = await api.get<Room[]>('/api/rooms/mine');
    return data;
  },

  getByPin: async (pin: string): Promise<Room> => {
    const { data } = await api.get<Room>(`/api/rooms/${pin}`);
    return data;
  },

  join: async (pin: string, payload: JoinRoomPayload): Promise<JoinRoomResponse> => {
    const { data } = await api.post<JoinRoomResponse>(`/api/rooms/${pin}/join`, payload);
    return data;
  },

  ranking: async (pin: string): Promise<RankingResponse> => {
    const { data } = await api.get<RankingResponse>(`/api/rooms/${pin}/ranking`);
    return data;
  },
};
