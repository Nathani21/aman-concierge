import {
  Room,
  RoomEvent,
  Track,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
} from "livekit-client";
import { parseAmanUIEvent, type AmanUIEvent } from "../contracts/events";

export type ConciergeConnectionState =
  | "disconnected"
  | "connecting"
  | "reconnecting"
  | "connected";

export interface TokenResponse {
  url: string;
  room: string;
  token: string;
}

export interface ConciergeClientOptions {
  tokenEndpoint?: string;
  roomName?: string;
  identity?: string;
  topic?: string;
  videoContainer?: HTMLElement | null;
  audioContainer?: HTMLElement | null;
  onStateChange?: (state: ConciergeConnectionState, detail?: string) => void;
  onUIEvent?: (event: AmanUIEvent) => void;
  onInvalidPayload?: (rawText: string, topic?: string) => void;
}

export function decodeDataChannelPayload(
  payload: Uint8Array,
  decoder = new TextDecoder()
): unknown | null {
  try {
    const text = decoder.decode(payload);
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export function parseDataChannelEvent(
  payload: Uint8Array,
  decoder = new TextDecoder()
): { event: AmanUIEvent | null; rawText: string } {
  const rawText = decoder.decode(payload);
  try {
    const parsed: unknown = JSON.parse(rawText);
    return { event: parseAmanUIEvent(parsed), rawText };
  } catch {
    return { event: null, rawText };
  }
}

export class AmanLiveKitConciergeClient {
  private room: Room | null = null;
  private readonly decoder = new TextDecoder();
  private readonly options: Required<
    Pick<ConciergeClientOptions, "tokenEndpoint" | "roomName" | "identity" | "topic">
  > &
    ConciergeClientOptions;

  constructor(options: ConciergeClientOptions = {}) {
    this.options = {
      tokenEndpoint: "/token",
      roomName: "aman-concierge-demo",
      identity: `guest-${crypto.randomUUID().slice(0, 8)}`,
      topic: "aman.ui",
      ...options,
    };
  }

  async connect(enableMic = true): Promise<void> {
    if (this.room) {
      await this.disconnect();
    }

    this.options.onStateChange?.("connecting", "Requesting room token");

    const res = await fetch(this.options.tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        room: this.options.roomName,
        identity: this.options.identity,
      }),
    });

    if (!res.ok) {
      this.options.onStateChange?.("disconnected", `Token request failed (${res.status})`);
      throw new Error(`Failed to fetch LiveKit token: HTTP ${res.status}`);
    }

    const session = (await res.json()) as TokenResponse;
    if (!session.url || !session.token) {
      this.options.onStateChange?.("disconnected", "Invalid token response");
      throw new Error("Token response missing url or token");
    }

    const room = new Room({
      adaptiveStream: true,
    });
    this.room = room;

    room.on(RoomEvent.Reconnecting, () => {
      this.options.onStateChange?.("reconnecting", "Signal reconnecting");
    });

    room.on(RoomEvent.Reconnected, () => {
      this.options.onStateChange?.("connected", `Reconnected to ${session.room}`);
    });

    room.on(RoomEvent.Disconnected, () => {
      this.clearAttachedMedia();
      this.options.onStateChange?.("disconnected", "Disconnected from room");
    });

    room.on(
      RoomEvent.TrackSubscribed,
      (
        track: RemoteTrack,
        _publication: RemoteTrackPublication,
        _participant: RemoteParticipant
      ) => {
        this.attachTrack(track);
      }
    );

    room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      this.detachTrack(track);
    });

    room.on(
      RoomEvent.DataReceived,
      (
        payload: Uint8Array,
        _participant: RemoteParticipant | undefined,
        _kind: unknown,
        topic?: string
      ) => {
        if (this.options.topic && topic && topic !== this.options.topic) {
          return;
        }

        const { event, rawText } = parseDataChannelEvent(payload, this.decoder);
        if (event) {
          this.options.onUIEvent?.(event);
        } else {
          this.options.onInvalidPayload?.(rawText, topic);
        }
      }
    );

    await room.connect(session.url, session.token);

    if (enableMic) {
      await room.localParticipant.setMicrophoneEnabled(true);
    }

    this.options.onStateChange?.("connected", `Connected to ${session.room}`);
  }

  async setMicrophoneEnabled(enabled: boolean): Promise<void> {
    if (!this.room) return;
    await this.room.localParticipant.setMicrophoneEnabled(enabled);
  }

  async disconnect(): Promise<void> {
    const active = this.room;
    this.room = null;
    this.clearAttachedMedia();
    if (active) {
      await active.disconnect();
    }
    this.options.onStateChange?.("disconnected");
  }

  private attachTrack(track: RemoteTrack): void {
    if (track.kind === Track.Kind.Video && this.options.videoContainer) {
      const el = track.attach();
      el.classList.add("avatar-video");
      this.options.videoContainer.replaceChildren(el);
    } else if (track.kind === Track.Kind.Audio && this.options.audioContainer) {
      const el = track.attach();
      this.options.audioContainer.replaceChildren(el);
    }
  }

  private detachTrack(track: RemoteTrack): void {
    const elements = track.detach();
    for (const el of elements) {
      el.remove();
    }
  }

  private clearAttachedMedia(): void {
    this.options.videoContainer?.replaceChildren();
    this.options.audioContainer?.replaceChildren();
  }
}