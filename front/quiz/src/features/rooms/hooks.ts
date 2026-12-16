import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { roomsApi } from './api';
import type { CreateRoomPayload, JoinRoomPayload, JoinRoomResponse, Room } from './types';

export const roomKeys = {
  all: ['rooms'] as const,
  mine: () => [...roomKeys.all, 'mine'] as const,
};

export function useCreateRoom() {
  const queryClient = useQueryClient();

  return useMutation<Room, Error, CreateRoomPayload>({
    mutationFn: roomsApi.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: roomKeys.mine() });
    },
  });
}

export function useMyRooms() {
  return useQuery<Room[]>({
    queryKey: roomKeys.mine(),
    queryFn: roomsApi.listMine,
    staleTime: 15_000,
  });
}

export function useJoinRoom() {
  return useMutation<JoinRoomResponse, Error, { pin: string } & JoinRoomPayload>({
    mutationFn: ({ pin, ...payload }) => roomsApi.join(pin, payload),
  });
}
