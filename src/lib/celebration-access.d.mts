export type RoomMembership = { participantId: string; status: "approved" | "pending" };

export function isApprovedRoomMember(userId: string | null, hostId: string, participants: readonly RoomMembership[]): boolean;

export function canViewCelebration(input: {
  userId: string | null;
  hostId: string;
  participants: readonly RoomMembership[];
  privacy: "link" | "private";
  hostApproval: boolean;
  hasPassword: boolean;
}): boolean;
