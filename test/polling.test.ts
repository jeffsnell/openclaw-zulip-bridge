import test from "node:test";
import assert from "node:assert/strict";
import { createZulipClient } from "../src/zulip/client.ts";
import { pollOnce } from "../src/zulip/polling.ts";

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

test("pollOnce idles on heartbeat-only events without processing a message", async () => {
  let requests = 0;
  let processedMessages = 0;
  let lastEventId: number | null = null;

  const client = createZulipClient({
    baseUrl: "https://zulip.example.com",
    email: "bot@example.com",
    apiKey: "secret",
    fetchImpl: async () => {
      requests += 1;
      return jsonResponse({ result: "success", events: [{ type: "heartbeat" }] });
    },
  });

  const startedAt = Date.now();
  const result = await pollOnce({
    client,
    queueManager: {
      ensureQueue: async () => ({ queueId: "queue-1", lastEventId: 10 }),
      updateLastEventId: async (eventId: number) => {
        lastEventId = eventId;
      },
    } as any,
    core: { log: () => {}, error: () => {} } as any,
    accountId: "default",
    opts: {} as any,
    pollBackoffMs: 0,
    resetPollBackoff: () => {},
    processMessage: async () => {
      processedMessages += 1;
    },
    idleEventDelayMs: 5,
  });

  assert.equal(requests, 1);
  assert.equal(processedMessages, 0);
  assert.equal(lastEventId, null);
  assert.equal(result.shouldContinue, true);
  assert.equal(result.pollBackoffMs, 0);
  assert.ok(Date.now() - startedAt >= 5);
});

test("pollOnce saves heartbeat event ids so they are not replayed", async () => {
  let lastEventId: number | null = null;

  const client = createZulipClient({
    baseUrl: "https://zulip.example.com",
    email: "bot@example.com",
    apiKey: "secret",
    fetchImpl: async () => {
      return jsonResponse({ result: "success", events: [{ id: 11, type: "heartbeat" }] });
    },
  });

  await pollOnce({
    client,
    queueManager: {
      ensureQueue: async () => ({ queueId: "queue-1", lastEventId: 10 }),
      updateLastEventId: async (eventId: number) => {
        lastEventId = eventId;
      },
    } as any,
    core: { log: () => {}, error: () => {} } as any,
    accountId: "default",
    opts: {} as any,
    pollBackoffMs: 0,
    resetPollBackoff: () => {},
    processMessage: async () => {},
    idleEventDelayMs: 1,
  });

  assert.equal(lastEventId, 11);
});
