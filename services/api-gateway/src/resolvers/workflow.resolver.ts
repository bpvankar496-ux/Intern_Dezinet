import { OAuth2Client } from "google-auth-library";
import { GraphQLError } from "graphql";
import { LLM_LIMIT_PER_HOUR } from "../config";
import { hashPassword, signToken, verifyPassword } from "../services/auth";
import { checkHealth, generate, refine, review, validate } from "../services/generator.service";
import { allow } from "../services/ratelimit";
import * as store from "../services/store";

export interface Ctx { user: { uid: number; username: string } | null; ip: string }

const fail = (msg: string, code = "BAD_USER_INPUT"): never => {
  throw new GraphQLError(msg, { extensions: { code } });
};
const need = (ctx: Ctx) => ctx.user ?? fail("Please log in", "UNAUTHENTICATED");
const llmGate = (ctx: Ctx) => {
  const u = need(ctx);
  if (!allow(`llm:${u.uid}`, LLM_LIMIT_PER_HOUR, 3600_000)) fail(`AI limit reached (${LLM_LIMIT_PER_HOUR}/hour). Try again later.`, "RATE_LIMITED");
  return u;
};
const unavailable = (e: Error) => fail(`AI service unavailable: ${e.message}`, "SERVICE_UNAVAILABLE");
// GraphQL sends explicit nulls for optional fields; the JSON Schema wants them absent.
const clean = (o: unknown) => JSON.stringify(o, (_k, v) => (v === null ? undefined : v));

function credentials(username: string, password: string) {
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) fail("Username must be 3-32 characters: letters, digits, _ . -");
  if (password.length < 8 || password.length > 128) fail("Password must be 8-128 characters");
}

try { process.loadEnvFile(); } catch {} // reads services/api-gateway/.env
const google = new OAuth2Client();

export const resolvers = {
  Query: {
    health: async () => (await checkHealth().catch(unavailable)).status,
    me: (_: unknown, __: unknown, ctx: Ctx) => ctx.user?.username ?? null,
    listGeneratedWorkflows: (_: unknown, __: unknown, ctx: Ctx) => store.listAll(need(ctx).uid),
    workflow: (_: unknown, { id }: { id: string }, ctx: Ctx) => store.getOne(need(ctx).uid, id),
    workflowVersions: (_: unknown, { id }: { id: string }, ctx: Ctx) => store.listVersions(need(ctx).uid, id),
    workflowVersion: (_: unknown, a: { id: string; version: number }, ctx: Ctx) => store.getVersion(need(ctx).uid, a.id, a.version),
    sharedWorkflow: (_: unknown, { token }: { token: string }) => store.getShared(token),
  },
  Mutation: {
    loginWithGoogle: async (_: unknown, { credential }: { credential: string }) => {
      const audience = process.env.GOOGLE_CLIENT_ID ?? fail("Google sign-in is not configured");
      const p = await google.verifyIdToken({ idToken: credential, audience })
        .then((t) => t.getPayload(), () => undefined);
      if (!p?.email || !p.email_verified) return fail("Google sign-in failed", "UNAUTHENTICATED");
      // An email has "@", which password registration rejects, so the two kinds of account never clash.
      const uid = store.findUser(p.email)?.id ?? store.createUser(p.email, "google", "");
      return { token: signToken(uid, p.email), username: p.email };
    },
    register: (_: unknown, a: { username: string; password: string }, ctx: Ctx) => {
      if (!allow(`auth:${ctx.ip}`, 10, 600_000)) fail("Too many attempts. Wait a few minutes.", "RATE_LIMITED");
      credentials(a.username, a.password);
      if (store.findUser(a.username)) fail("Username already taken");
      const { salt, hash } = hashPassword(a.password);
      const uid = store.createUser(a.username, salt, hash);
      return { token: signToken(uid, a.username), username: a.username };
    },
    login: (_: unknown, a: { username: string; password: string }, ctx: Ctx) => {
      if (!allow(`auth:${ctx.ip}`, 10, 600_000)) fail("Too many attempts. Wait a few minutes.", "RATE_LIMITED");
      const u = store.findUser(a.username);
      if (!u || !verifyPassword(a.password, u.salt, u.hash)) fail("Wrong username or password", "UNAUTHENTICATED");
      return { token: signToken(u.id, u.username), username: u.username };
    },
    generateWorkflowFromText: async (_: unknown, { prompt }: { prompt: string }, ctx: Ctx) => {
      const u = llmGate(ctx);
      if (!prompt.trim()) fail("Prompt is empty");
      if (prompt.length > 2000) fail("Prompt too long (max 2000 characters)");
      const res = await generate(prompt).catch(unavailable);
      if (!res.success) fail(res.message);
      return store.upsert(u.uid, JSON.parse(res.workflow_json));
    },
    refineWorkflow: async (_: unknown, a: { workflow: object; instruction: string }, ctx: Ctx) => {
      llmGate(ctx);
      if (!a.instruction.trim() || a.instruction.length > 500) fail("Instruction must be 1-500 characters");
      const res = await refine(clean(a.workflow), a.instruction).catch(unavailable);
      if (!res.success) fail(res.message);
      return JSON.parse(res.workflow_json); // not saved until the user presses Save
    },
    reviewWorkflow: async (_: unknown, a: { workflow: object }, ctx: Ctx) => {
      llmGate(ctx);
      const res = await review(clean(a.workflow)).catch(unavailable);
      if (!res.success) fail(res.message);
      return res.suggestions.map((s: any) => ({ ...s, node_id: s.node_id || null }));
    },
    validateWorkflowGraph: async (_: unknown, a: { workflow: object }, ctx: Ctx) => {
      need(ctx);
      const res = await validate(clean(a.workflow)).catch(unavailable);
      return { valid: res.valid, errors: res.errors };
    },
    saveWorkflow: async (_: unknown, a: { workflow: object }, ctx: Ctx) => {
      const u = need(ctx);
      const res = await validate(clean(a.workflow)).catch(unavailable);
      if (!res.valid) fail("Cannot save an invalid workflow: " + res.errors.join("; "));
      try { return store.upsert(u.uid, JSON.parse(clean(a.workflow))); } catch (e: any) { return fail(e.message); }
    },
    deleteWorkflow: (_: unknown, { id }: { id: string }, ctx: Ctx) => store.remove(need(ctx).uid, id),
    shareWorkflow: (_: unknown, { id }: { id: string }, ctx: Ctx) => store.share(need(ctx).uid, id) ?? fail("Workflow not found"),
    unshareWorkflow: (_: unknown, { id }: { id: string }, ctx: Ctx) => store.unshare(need(ctx).uid, id),
  },
};
