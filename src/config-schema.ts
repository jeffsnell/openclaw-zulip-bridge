import { z, type ZodObject, type ZodRawShape, type ZodTypeAny } from "zod";
import { zulipChannelConfigUiHints } from "./config-ui-hints.js";

const DmPolicySchema = z.enum(["open", "allowlist", "pairing", "disabled"]);
const GroupPolicySchema = z.enum(["open", "allowlist", "disabled"]);
const MarkdownConfigSchema = z
  .object({
    mode: z.string().optional(),
  })
  .passthrough();
const BlockStreamingCoalesceSchema = z
  .object({
    minChars: z.number().int().positive().optional(),
    idleMs: z.number().int().positive().optional(),
  })
  .passthrough();

function buildCatchallMultiAccountChannelSchema<T extends ZodObject<ZodRawShape>>(accountSchema: T) {
  return accountSchema.extend({
    accounts: z.object({}).catchall(accountSchema).optional(),
    defaultAccount: z.string().optional(),
  });
}

function buildChannelConfigSchema(schema: ZodTypeAny, options?: { uiHints?: unknown }) {
  return {
    schema: {
      type: "object",
      additionalProperties: true,
    },
    ...(options?.uiHints ? { uiHints: options.uiHints } : {}),
    runtime: {
      safeParse(value: unknown) {
        const result = schema.safeParse(value);
        if (result.success) {
          return { success: true, data: result.data };
        }
        return {
          success: false,
          issues: result.error.issues.map((issue) => ({
            ...issue,
            path: issue.path.filter((segment) => {
              const kind = typeof segment;
              return kind === "string" || kind === "number";
            }),
          })),
        };
      },
    },
  };
}

function requireOpenAllowFrom(params: {
  policy: unknown;
  allowFrom: unknown;
  ctx: z.RefinementCtx;
  path: (string | number)[];
  message: string;
}) {
  if (params.policy !== "open") {
    return;
  }
  const allowFrom = Array.isArray(params.allowFrom) ? params.allowFrom : [];
  if (!allowFrom.some((entry) => String(entry).trim() === "*")) {
    params.ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: params.path,
      message: params.message,
    });
  }
}

const ZulipAccountSchema = z.object({
  name: z.string().optional(),
  capabilities: z.array(z.string()).optional(),
  markdown: MarkdownConfigSchema.optional(),
  enabled: z.boolean().optional(),
  configWrites: z.boolean().optional(),
  url: z.string().optional(),
  site: z.string().optional(),
  realm: z.string().optional(),
  email: z.string().optional(),
  apiKey: z.string().optional(),
  streams: z.array(z.string()).optional(),
  streaming: z.boolean().optional(),
  chatmode: z.enum(["oncall", "onmessage", "onchar"]).optional(),
  oncharPrefixes: z.array(z.string()).optional(),
  requireMention: z.boolean().optional(),
  dmPolicy: DmPolicySchema.optional(),
  allowFrom: z.array(z.union([z.string(), z.number()])).optional(),
  groupAllowFrom: z.array(z.union([z.string(), z.number()])).optional(),
  groupPolicy: GroupPolicySchema.optional(),
  mediaMaxMb: z.number().int().positive().optional(),
  reactions: z
    .object({
      enabled: z.boolean().optional(),
      clearOnFinish: z.boolean().optional(),
      onStart: z.string().optional(),
      onSuccess: z.string().optional(),
      onError: z.string().optional(),
    })
    .optional(),
  textChunkLimit: z.number().int().positive().optional(),
  chunkMode: z.enum(["length", "newline"]).optional(),
  blockStreaming: z.boolean().optional(),
  blockStreamingCoalesce: BlockStreamingCoalesceSchema.optional(),
  responsePrefix: z.string().optional(),
  enableAdminActions: z.boolean().default(false),
  autoSendOnMissingTool: z.boolean().optional(),
});

const ZulipConfigSchema = buildCatchallMultiAccountChannelSchema(
  ZulipAccountSchema,
).extend({
  streaming: z.boolean().optional(),
}).superRefine((value, ctx) => {
  requireOpenAllowFrom({
    policy: value.dmPolicy,
    allowFrom: value.allowFrom,
    ctx,
    path: ["allowFrom"],
    message: 'channels.zulip.dmPolicy="open" requires channels.zulip.allowFrom to include "*"',
  });
});

export const ZulipChannelConfigSchema = buildChannelConfigSchema(ZulipConfigSchema, {
  uiHints: zulipChannelConfigUiHints,
});
