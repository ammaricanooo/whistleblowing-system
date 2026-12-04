const SAFE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomChars(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let result = "";
  for (let i = 0; i < length; i++) {
    result += SAFE_CHARSET[bytes[i] % SAFE_CHARSET.length];
  }
  return result;
}

export function generateTicketNumber(): string {
  const year = new Date().getFullYear();
  return `WBS-BGR-${year}-${randomChars(6)}`;
}

export function generateAccessPin(): string {
  return `${randomChars(3)}-${randomChars(3)}`;
}

export function normalizeTrackingInput(ticket: string, pin: string): string {
  const cleanTicket = ticket.trim().toUpperCase();
  const cleanPin = pin.trim().toUpperCase().replace(/\s+/g, "");
  return `${cleanTicket}:${cleanPin}`;
}

export async function computeTrackingHash(
  ticketNumber: string,
  pin: string
): Promise<string> {
  const normalized = normalizeTrackingInput(ticketNumber, pin);
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  throw new Error("Web Crypto API tidak tersedia di lingkungan ini.");
}

export function createEntryId(prefix = "evt"): string {
  if (typeof window !== "undefined" && window.crypto?.randomUUID) {
    return `${prefix}_${window.crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${randomChars(6)}`;
}
