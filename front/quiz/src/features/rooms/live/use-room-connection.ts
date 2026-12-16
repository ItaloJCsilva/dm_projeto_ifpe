import { useCallback, useEffect, useRef } from 'react';

import type { RoomEvent } from '../types';
import { RoomConnection } from './socket';
import { useLiveRoomStore, type RoomRole } from './store';

export type HostAction = 'start' | 'next' | 'finish' | 'cancel';

interface UseRoomConnectionOptions {
  pin: string | null;
  role: RoomRole;
  token: string | null;
}

function reportSocketError(message: string): void {
  useLiveRoomStore.setState((state) => ({
    error: { code: 'SOCKET_OFFLINE', message },
    errorSeq: state.errorSeq + 1,
  }));
}

export function useRoomConnection({ pin, role, token }: UseRoomConnectionOptions) {
  const connectionRef = useRef<RoomConnection | null>(null);

  useEffect(() => {
    if (!pin) {
      return;
    }

    useLiveRoomStore.getState().begin(pin, role);

    return () => {
      useLiveRoomStore.getState().reset();
    };
  }, [pin, role]);

  useEffect(() => {
    if (!pin) {
      return;
    }

    if (!token) {
      useLiveRoomStore
        .getState()
        .setConnection('disconnected', 'Sessão expirada. Entre novamente na sala para jogar.');
      return;
    }

    const connection = new RoomConnection(pin, token, {
      onEvent: (event: RoomEvent) => {
        useLiveRoomStore.getState().handleEvent(event);
      },
      onStatus: (status, error) => {
        useLiveRoomStore.getState().setConnection(status, error);
      },
    });

    connectionRef.current = connection;
    connection.start();

    return () => {
      connectionRef.current = null;
      connection.dispose();
    };
  }, [pin, token]);

  const reconnect = useCallback(() => {
    void connectionRef.current?.restart();
  }, []);

  const sync = useCallback(() => {
    const sent = connectionRef.current?.sync() ?? false;

    if (!sent) {
      reportSocketError('Sem conexão com a sala. Aguarde a reconexão.');
    }
  }, []);

  const answer = useCallback((optionId: number, questionId: number | null) => {
    const state = useLiveRoomStore.getState();

    if (state.yourAnswer || state.pendingOptionId !== null) {
      return false;
    }

    state.selectOption(optionId);

    const sent = connectionRef.current?.answer(optionId, questionId) ?? false;

    if (!sent) {
      state.selectOption(null);
      reportSocketError('Sem conexão com a sala. Sua resposta não foi enviada.');
    }

    return sent;
  }, []);

  const hostAction = useCallback((action: HostAction) => {
    const sent = connectionRef.current?.hostAction(action) ?? false;

    if (!sent) {
      reportSocketError('Sem conexão com a sala. Aguarde a reconexão.');
    }

    return sent;
  }, []);

  return { reconnect, sync, answer, hostAction };
}
