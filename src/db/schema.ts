import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Firebase Auth UID when signed in with Google
  email: text('email').unique(),
  mobile: text('mobile').unique(),
  passwordHash: text('password_hash'),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('citizen'), // 'citizen' | 'admin'
  preferredLanguage: text('preferred_language').notNull().default('en'),
  lowBandwidthMode: boolean('low_bandwidth_mode').notNull().default(false),
  largeTextMode: boolean('large_text_mode').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const passwordResetCodes = pgTable('password_reset_codes', {
  id: serial('id').primaryKey(),
  identifier: text('identifier').notNull(),
  codeHash: text('code_hash').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  used: boolean('used').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const households = pgTable('households', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  label: text('label').notNull().default('My Household'),
  isDemo: boolean('is_demo').notNull().default(false),
  state: text('state').notNull().default(''),
  district: text('district').notNull().default(''),
  ruralUrban: text('rural_urban').notNull().default('not_provided'),
  annualIncomeInr: integer('annual_income_inr'),
  landOwnedAcres: text('land_owned_acres'),
  rationCardType: text('ration_card_type').notNull().default('not_provided'),
  housingType: text('housing_type').notNull().default('not_provided'),
  confirmed: boolean('confirmed').notNull().default(false),
  confirmedAt: timestamp('confirmed_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const familyMembers = pgTable('family_members', {
  id: serial('id').primaryKey(),
  householdId: integer('household_id')
    .references(() => households.id, { onDelete: 'cascade' })
    .notNull(),
  relation: text('relation').notNull(),
  nameLabel: text('name_label').notNull(),
  age: integer('age'),
  gender: text('gender').notNull().default('not_provided'),
  occupation: text('occupation').notNull().default(''),
  educationLevel: text('education_level').notNull().default(''),
  isStudent: boolean('is_student').notNull().default(false),
  institutionType: text('institution_type').notNull().default('not_provided'),
  isFarmer: boolean('is_farmer').notNull().default(false),
  cultivatesLand: boolean('cultivates_land'),
  isWidow: boolean('is_widow'),
  hasDisability: boolean('has_disability'),
  disabilityPercent: integer('disability_percent'),
  socialCategory: text('social_category').notNull().default('prefer_not_to_disclose'),
  religion: text('religion').notNull().default('prefer_not_to_disclose'),
  maritalStatus: text('marital_status').notNull().default('not_provided'),
  isPregnantOrLactating: boolean('is_pregnant_or_lactating'),
  annualIncomeInr: integer('annual_income_inr'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const consentRecords = pgTable('consent_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  purpose: text('purpose').notNull(), // 'profile_storage' | 'eligibility_matching' | 'ai_assistance' | 'optional_attributes'
  granted: boolean('granted').notNull(),
  version: text('version').notNull().default('1.0'),
  statementText: text('statement_text').notNull(),
  grantedAt: timestamp('granted_at').defaultNow().notNull(),
  revokedAt: timestamp('revoked_at'),
});

export const schemes = pgTable('schemes', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  department: text('department').notNull(),
  category: text('category').notNull(),
  level: text('level').notNull(), // 'central' | 'state'
  stateScope: text('state_scope').notNull(), // 'All India' | 'Andhra Pradesh'
  description: text('description').notNull(),
  purpose: text('purpose').notNull(),
  benefitsSummary: text('benefits_summary').notNull(),
  benefitAmountNote: text('benefit_amount_note').notNull(),
  eligibilityRulesJson: jsonb('eligibility_rules_json').notNull(),
  documentsJson: jsonb('documents_json').notNull(),
  applicationStepsJson: jsonb('application_steps_json').notNull(),
  whereToApply: text('where_to_apply').notNull(),
  officialSourceUrl: text('official_source_url').notNull(),
  applicationPortalUrl: text('application_portal_url').notNull(),
  sourceVerificationStatus: text('source_verification_status').notNull(),
  lastVerifiedDate: text('last_verified_date').notNull(),
  imageKey: text('image_key').notNull().default('welfare'),
  isActive: boolean('is_active').notNull().default(true),
  version: integer('version').notNull().default(1),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const schemeVersions = pgTable('scheme_versions', {
  id: serial('id').primaryKey(),
  schemeId: integer('scheme_id')
    .references(() => schemes.id, { onDelete: 'cascade' })
    .notNull(),
  version: integer('version').notNull(),
  changedByUserId: integer('changed_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  changeNote: text('change_note').notNull(),
  snapshotJson: jsonb('snapshot_json').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const eligibilityAssessments = pgTable(
  'eligibility_assessments',
  {
    id: serial('id').primaryKey(),
    householdId: integer('household_id')
      .references(() => households.id, { onDelete: 'cascade' })
      .notNull(),
    schemeId: integer('scheme_id')
      .references(() => schemes.id, { onDelete: 'cascade' })
      .notNull(),
    overallStatus: text('overall_status').notNull(),
    matchedMemberLabel: text('matched_member_label').notNull().default('Household'),
    conditionsJson: jsonb('conditions_json').notNull(),
    missingInfoJson: jsonb('missing_info_json').notNull(),
    relevanceReason: text('relevance_reason').notNull(),
    assessedAt: timestamp('assessed_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('eligibility_household_scheme_idx').on(table.householdId, table.schemeId),
  ],
);

export const documentProgress = pgTable(
  'document_progress',
  {
    id: serial('id').primaryKey(),
    householdId: integer('household_id')
      .references(() => households.id, { onDelete: 'cascade' })
      .notNull(),
    schemeId: integer('scheme_id')
      .references(() => schemes.id, { onDelete: 'cascade' })
      .notNull(),
    documentName: text('document_name').notNull(),
    status: text('status').notNull().default('missing'), // 'required' | 'available' | 'missing' | 'verification_required' | 'not_applicable'
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('doc_progress_unique_idx').on(
      table.householdId,
      table.schemeId,
      table.documentName,
    ),
  ],
);

export const digitalServices = pgTable('digital_services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  department: text('department').notNull(),
  description: text('description').notNull(),
  requiredInfoJson: jsonb('required_info_json').notNull(),
  documentsJson: jsonb('documents_json').notNull(),
  stepsJson: jsonb('steps_json').notNull(),
  officialPortalUrl: text('official_portal_url').notNull(),
  verificationStatus: text('verification_status').notNull(),
  lastVerifiedDate: text('last_verified_date').notNull(),
});

export const feedback = pgTable('feedback', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  category: text('category').notNull(),
  priority: text('priority').notNull().default('medium'),
  status: text('status').notNull().default('open'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  resolutionNotes: text('resolution_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
  actorLabel: text('actor_label').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const schemeTranslations = pgTable(
  'scheme_translations',
  {
    id: serial('id').primaryKey(),
    schemeId: integer('scheme_id')
      .references(() => schemes.id, { onDelete: 'cascade' })
      .notNull(),
    languageCode: text('language_code').notNull(),
    sourceVersion: integer('source_version').notNull().default(1),
    translatedJson: jsonb('translated_json').notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('scheme_translations_unique_idx').on(table.schemeId, table.languageCode),
  ],
);

export const serviceTranslations = pgTable(
  'service_translations',
  {
    id: serial('id').primaryKey(),
    serviceId: integer('service_id')
      .references(() => digitalServices.id, { onDelete: 'cascade' })
      .notNull(),
    languageCode: text('language_code').notNull(),
    translatedJson: jsonb('translated_json').notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('service_translations_unique_idx').on(table.serviceId, table.languageCode),
  ],
);

export const uiTranslations = pgTable(
  'ui_translations',
  {
    id: serial('id').primaryKey(),
    languageCode: text('language_code').notNull(),
    sourceHash: text('source_hash').notNull(),
    sourceText: text('source_text').notNull(),
    translatedText: text('translated_text').notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('ui_translations_lang_hash_idx').on(table.languageCode, table.sourceHash),
  ],
);


