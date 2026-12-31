import test from "node:test";
import assert from "node:assert/strict";
import { canViewCelebration, isApprovedRoomMember } from "../src/lib/celebration-access.mjs";

const participants = [
  { participantId: "approved-guest", status: "approved" },
  { participantId: "pending-guest", status: "pending" },
];

const access = (overrides = {}) => canViewCelebration({
  userId: null,
  hostId: "host-user",
  participants,
  privacy: "link",
  hostApproval: false,
  hasPassword: false,
  ...overrides,
});

test("open link rooms can be viewed by visitors with the link", () => {
  assert.equal(access(), true);
});

test("password protected rooms hide details until a member is approved", () => {
  assert.equal(access({ hasPassword: true }), false);
  assert.equal(access({ userId: "approved-guest", hasPassword: true }), true);
});

test("private and host approval rooms hide details from unapproved visitors", () => {
  assert.equal(access({ privacy: "private" }), false);
  assert.equal(access({ hostApproval: true }), false);
  assert.equal(access({ userId: "pending-guest", hostApproval: true }), false);
});

test("hosts and approved participants can view private rooms", () => {
  assert.equal(access({ userId: "host-user", privacy: "private", hasPassword: true }), true);
  assert.equal(access({ userId: "approved-guest", privacy: "private", hostApproval: true }), true);
});

test("only hosts and approved participants can use member-only room channels", () => {
  assert.equal(isApprovedRoomMember("host-user", "host-user", participants), true);
  assert.equal(isApprovedRoomMember("approved-guest", "host-user", participants), true);
  assert.equal(isApprovedRoomMember("pending-guest", "host-user", participants), false);
  assert.equal(isApprovedRoomMember(null, "host-user", participants), false);
});
