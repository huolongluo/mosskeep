import { mkdirSync, appendFileSync } from "node:fs";
import { resolve } from "node:path";

export type AuditEvent = {
  ts: string;
  type: string;
  [k: string]: unknown;
};

export class AuditLog {
  private readonly file: string;

  constructor(dir = "audit") {
    mkdirSync(dir, { recursive: true });
    this.file = resolve(dir, "events.jsonl");
  }

  write(type: string, payload: Record<string, unknown> = {}): AuditEvent {
    const event: AuditEvent = { ts: new Date().toISOString(), type, ...payload };
    appendFileSync(this.file, `${JSON.stringify(event)}\n`, "utf8");
    return event;
  }
}
