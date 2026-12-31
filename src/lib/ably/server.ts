import { createHttpClient, type PubSubHttpClient } from "@ably/pubsub-server";

let client: PubSubHttpClient | null = null;

function getAblyServer(): PubSubHttpClient | null {
  const key = process.env.ABLY_API_KEY;
  if (!key) return null;
  client ??= createHttpClient({ key });
  return client;
}

export function roomChannelName(publicId: string) {
  return `celebration:${publicId}`;
}

export async function publishRoomEvent(publicId: string, eventType: string, actorId: string, revision?: number) {
  const ably = getAblyServer();
  if (!ably) return false;
  try {
    await ably.channels.get(roomChannelName(publicId)).publish("room.updated", {
      eventType,
      actorId,
      revision,
      occurredAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("Ably room event publish failed", { publicId, eventType, error });
    return false;
  }
}
