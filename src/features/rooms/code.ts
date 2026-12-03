import { z } from "zod";

// No 0/O, 1/I/L, so a code read aloud or typed from a screen is never ambiguous.
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 6;

const codePattern = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

/** `randomIndex(max)` must return an integer in [0, max). */
export function generateRoomCode(randomIndex: (max: number) => number): string {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[randomIndex(ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

/** Accepts what people type: lowercase, spaces, dashes. */
export function normalizeRoomCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

export function isRoomCode(value: string): boolean {
  return codePattern.test(value);
}

export const roomCodeSchema = z.string().regex(codePattern, "Room codes are 6 letters and numbers.");

/** The one Ably channel a room uses. Tokens are scoped to exactly this name. */
export function roomChannel(code: string): string {
  return `room:${code}`;
}
