import { Client, type IFrame, type IMessage } from '@stomp/stompjs';
import { AppState, type AppStateStatus, type NativeEventSubscription } from 'react-native';

import { API_BASE_URL } from '@/lib/env';
import type { RoomEvent } from '../types';
import type { ConnectionStatus } from './store';

const RECONNECT_DELAY_MS = 2_500;
const MAX_RECONNECT_ATTEMPTS = 6;

export interface RoomConnectionCallbacks {
  onEvent: (event: RoomEvent) => void;
  onStatus: (status: ConnectionStatus, error?: string | null) => void;
}

export function buildRoomWebSocketUrl(): string {
  return `${API_BASE_URL.replace(/^http/, 'ws')}/ws`;
}

const ANSWER_ERROR_MESSAGE = 'Não foi possível enviar sua resposta.';

export class RoomConnection {
  private client: Client | null = null;
  private disposed = false;
  private intentionalClose = false;
  private attempts = 0;
  private appStateSubscription: NativeEventSubscription | null = null;

  constructor(
    private readonly pin: string,
    private readonly token: string,
    private readonly callbacks: RoomConnectionCallbacks,
  ) {}

  start(): void {
    if (this.disposed) {
      return;
    }

    this.appStateSubscription = AppState.addEventListener('change', this.handleAppState);
    this.startClient();
  }

  async restart(): Promise<void> {
    if (this.disposed) {
      return;
    }

    this.attempts = 0;
    await this.stopClient();
    this.startClient();
  }

  dispose(): void {
    this.disposed = true;
    this.appStateSubscription?.remove();
    this.appStateSubscription = null;
    void this.stopClient();
  }

  sync(): boolean {
    return this.publish(`/app/rooms/${this.pin}/sync`, {});
  }

  answer(optionId: number, questionId: number | null): boolean {
    return this.publish(`/app/rooms/${this.pin}/answer`, {
      optionId,
      questionId: questionId ?? undefined,
    });
  }

  hostAction(action: 'start' | 'next' | 'finish' | 'cancel'): boolean {
    return this.publish(`/app/rooms/${this.pin}/host/${action}`, {});
  }

  private startClient(): void {
    if (this.disposed) {
      return;
    }

    this.callbacks.onStatus('connecting', null);

    const client = new Client({
      brokerURL: buildRoomWebSocketUrl(),
      connectHeaders: {
        Authorization: `Bearer ${this.token}`,
      },
      reconnectDelay: RECONNECT_DELAY_MS,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
      connectionTimeout: 12_000,
      forceBinaryWSFrames: false,
      appendMissingNULLonIncoming: true,
      debug: () => undefined,
    });

    this.client = client;
    this.attempts = 0;

    client.onConnect = () => {
      if (this.disposed || this.client !== client) {
        return;
      }

      this.attempts = 0;
      this.callbacks.onStatus('connected', null);

      client.subscribe(`/topic/rooms/${this.pin}`, (message) => this.handleMessage(message));
      client.subscribe('/user/queue/room', (message) => this.handleMessage(message));
      client.subscribe('/user/queue/errors', (message) => this.handleMessage(message));

      this.sync();
    };

    client.onStompError = (frame: IFrame) => {
      const message = this.readStompError(frame);
      this.callbacks.onStatus('reconnecting', message);
    };

    client.onWebSocketClose = () => {
      if (this.disposed || this.intentionalClose || this.client !== client) {
        return;
      }

      this.attempts += 1;

      if (this.attempts > MAX_RECONNECT_ATTEMPTS) {
        this.callbacks.onStatus(
          'disconnected',
          'Não foi possível reconectar à partida. Verifique sua conexão e tente novamente.',
        );
        void this.stopClient();
        return;
      }

      this.callbacks.onStatus(
        'reconnecting',
        'A conexão caiu. Tentando reconectar automaticamente...',
      );
    };

    client.onWebSocketError = () => {
      this.callbacks.onStatus(
        'reconnecting',
        'Falha na conexão em tempo real. Tentando reconectar...',
      );
    };

    client.activate();
  }

  private async stopClient(): Promise<void> {
    const client = this.client;
    this.client = null;

    if (!client) {
      return;
    }

    this.intentionalClose = true;

    try {
      await client.deactivate();
    } catch {
      // A conexão já pode ter sido encerrada.
    } finally {
      this.intentionalClose = false;
    }
  }

  private handleAppState = (nextState: AppStateStatus): void => {
    if (this.disposed || nextState !== 'active') {
      return;
    }

    if (!this.client || !this.client.active) {
      this.attempts = 0;
      this.startClient();
      return;
    }

    if (this.client.connected) {
      this.sync();
    }
  };

  private publish(destination: string, payload: object): boolean {
    const client = this.client;

    if (!client?.connected) {
      return false;
    }

    try {
      client.publish({
        destination,
        body: JSON.stringify(payload),
        headers: { 'content-type': 'application/json' },
      });
      return true;
    } catch {
      this.callbacks.onStatus('reconnecting', ANSWER_ERROR_MESSAGE);
      return false;
    }
  }

  private handleMessage(message: IMessage): void {
    let event: RoomEvent;

    try {
      event = JSON.parse(message.body) as RoomEvent;
    } catch {
      return;
    }

    if (!event || typeof event.type !== 'string') {
      return;
    }

    this.callbacks.onEvent(event);
  }

  private readStompError(frame: IFrame): string {
    const headerMessage = frame.headers.message;

    if (headerMessage && headerMessage.trim().length > 0) {
      return headerMessage;
    }

    if (frame.body && frame.body.trim().length > 0) {
      return frame.body;
    }

    return 'O servidor recusou a conexão em tempo real.';
  }
}
