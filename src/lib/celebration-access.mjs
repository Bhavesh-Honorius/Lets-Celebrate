/** @typedef {{ participantId: string, status: "approved" | "pending" }} RoomMembership */

/** @param {string | null} userId @param {string} hostId @param {readonly RoomMembership[]} participants */
export function isApprovedRoomMember(userId, hostId, participants) {
  return Boolean(userId && (userId === hostId || participants.some((item) => item.participantId === userId && item.status === "approved")));
}

/** @param {{ userId: string | null, hostId: string, participants: readonly RoomMembership[], privacy: "link" | "private", hostApproval: boolean, hasPassword: boolean }} input */
export function canViewCelebration(input) {
  return isApprovedRoomMember(input.userId, input.hostId, input.participants)
    || (input.privacy === "link" && !input.hostApproval && !input.hasPassword);
}
