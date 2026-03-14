import {
  pgTable,
  text,
  timestamp,
  integer,
  pgEnum,
  jsonb,
  uuid,
  vector,
} from 'drizzle-orm/pg-core'

export const planEnum = pgEnum('plan', ['free', 'pro', 'agency'])
export const memberRoleEnum = pgEnum('member_role', ['owner', 'admin', 'member'])
export const docStatusEnum = pgEnum('doc_status', ['processing', 'ready', 'error'])
export const docSourceEnum = pgEnum('doc_source', ['upload', 'url', 'figma'])
export const msgRoleEnum = pgEnum('msg_role', ['user', 'assistant'])
export const taskTypeEnum = pgEnum('task_type', ['brief', 'audit', 'spec'])

export const workspace = pgTable('workspace', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  plan: planEnum('plan').notNull().default('free'),
  stripeCustomerId: text('stripe_customer_id'),
  clerkOrgId: text('clerk_org_id').notNull().unique(),
  seatCount: integer('seat_count').notNull().default(1),
  conversationsThisMonth: integer('conversations_this_month').notNull().default(0),
  billingCycleStart: timestamp('billing_cycle_start').defaultNow(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const workspaceMember = pgTable('workspace_member', {
  id: uuid('id').defaultRandom().primaryKey(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspace.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(), // Clerk user ID
  role: memberRoleEnum('role').notNull().default('member'),
  invitedAt: timestamp('invited_at').defaultNow(),
  joinedAt: timestamp('joined_at'),
})

export const knowledgeDocument = pgTable('knowledge_document', {
  id: uuid('id').defaultRandom().primaryKey(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspace.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  sourceType: docSourceEnum('source_type').notNull(),
  fileUrl: text('file_url'),
  status: docStatusEnum('status').notNull().default('processing'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const knowledgeChunk = pgTable('knowledge_chunk', {
  id: uuid('id').defaultRandom().primaryKey(),
  documentId: uuid('document_id').notNull().references(() => knowledgeDocument.id, { onDelete: 'cascade' }),
  workspaceId: uuid('workspace_id').notNull().references(() => workspace.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  // Fixed at 1536 dimensions (OpenAI text-embedding-3-small default, no dimension reduction)
  embedding: vector('embedding', { dimensions: 1536 }),
  metadata: jsonb('metadata').$type<{ page?: number; section?: string }>(),
})

export const conversation = pgTable('conversation', {
  id: uuid('id').defaultRandom().primaryKey(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspace.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  // null = auto-routed; resolved role stored per-message in message.metadata.roleKey
  roleKey: text('role_key'),
  title: text('title'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const message = pgTable('message', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull().references(() => conversation.id, { onDelete: 'cascade' }),
  role: msgRoleEnum('role').notNull(),
  content: text('content').notNull(),
  // role_key always populated (even auto-routed); tokens_used is display-only in v1
  metadata: jsonb('metadata').$type<{ role_key?: string; tokens_used?: number }>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const task = pgTable('task', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull().references(() => conversation.id, { onDelete: 'cascade' }),
  workspaceId: uuid('workspace_id').notNull().references(() => workspace.id, { onDelete: 'cascade' }),
  type: taskTypeEnum('type').notNull(),
  contentMd: text('content_md').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
