import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  auditLogs,
  consentRecords,
  digitalServices,
  documentProgress,
  eligibilityAssessments,
  familyMembers,
  feedback,
  households,
  passwordResetCodes,
  schemes,
  schemeTranslations,
  schemeVersions,
  serviceTranslations,
  sessions,
  uiTranslations,
  users,
} from './src/db/schema.ts';
import { ensureCatalogSeeded, logAuditEvent } from './src/db/seed.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  checkRateLimit,
  generateOpaqueToken,
  generateResetCode,
  hashPassword,
  hashToken,
  isAdminEmail,
  isSafeHttpUrl,
  sanitizeEmail,
  sanitizeMobile,
  verifyPassword,
} from './src/lib/security.ts';
import { evaluateSchemeEligibility } from './src/lib/eligibility.ts';
import {
  extractHouseholdProfile,
  runGroundedAssistant,
  translateFullScheme,
  translateSchemeSummaries,
  translateServicesBatch,
  translateUiStringsBatch,
  type TranslatedDigitalService,
  type TranslatedFullScheme,
  type TranslatedSchemeSummary,
} from './src/lib/gemini.ts';
import { LANGUAGE_REGISTRY } from './src/shared/languages.ts';
import {
  DEMO_HOUSEHOLD_PROFILE,
  type EligibilityRuleDefinition,
  type SchemeDocumentDefinition,
} from './src/shared/seedData.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers (iframe-friendly, no X-Frame-Options)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple helper to recalculate and persist eligibility assessments for a household
async function recomputeAssessmentsForHousehold(householdId: number) {
  await ensureCatalogSeeded();
  const [householdRow] = await db
    .select()
    .from(households)
    .where(eq(households.id, householdId));
  if (!householdRow) return [];

  const memberRows = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.householdId, householdId));

  const allSchemes = await db.select().from(schemes).where(eq(schemes.isActive, true));

  const results = [];
  for (const scheme of allSchemes) {
    const rules = (scheme.eligibilityRulesJson ?? []) as EligibilityRuleDefinition[];
    const output = evaluateSchemeEligibility(
      scheme.name,
      rules,
      {
        state: householdRow.state,
        district: householdRow.district,
        ruralUrban: householdRow.ruralUrban,
        annualIncomeInr: householdRow.annualIncomeInr,
        landOwnedAcres: householdRow.landOwnedAcres,
        rationCardType: householdRow.rationCardType,
        confirmed: householdRow.confirmed,
      },
      memberRows.map((m) => ({
        relation: m.relation,
        nameLabel: m.nameLabel,
        age: m.age,
        gender: m.gender,
        occupation: m.occupation,
        educationLevel: m.educationLevel,
        isStudent: m.isStudent,
        institutionType: m.institutionType,
        isFarmer: m.isFarmer,
        cultivatesLand: m.cultivatesLand,
        isWidow: m.isWidow,
        hasDisability: m.hasDisability,
        disabilityPercent: m.disabilityPercent,
        socialCategory: m.socialCategory,
        religion: m.religion,
        maritalStatus: m.maritalStatus,
        isPregnantOrLactating: m.isPregnantOrLactating,
        annualIncomeInr: m.annualIncomeInr,
      })),
    );

    const [saved] = await db
      .insert(eligibilityAssessments)
      .values({
        householdId,
        schemeId: scheme.id,
        overallStatus: output.overallStatus,
        matchedMemberLabel: output.matchedMemberLabel,
        conditionsJson: output.conditions,
        missingInfoJson: output.missingInfo,
        relevanceReason: output.relevanceReason,
        assessedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [eligibilityAssessments.householdId, eligibilityAssessments.schemeId],
        set: {
          overallStatus: output.overallStatus,
          matchedMemberLabel: output.matchedMemberLabel,
          conditionsJson: output.conditions,
          missingInfoJson: output.missingInfo,
          relevanceReason: output.relevanceReason,
          assessedAt: new Date(),
        },
      })
      .returning();

    results.push({ ...saved, schemeSlug: scheme.slug, relevanceScore: output.relevanceScore });
  }
  return results;
}

// ---------- Health & Public Capabilities ----------
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'BenefitBridge AI',
    geminiConfigured: Boolean(process.env['GEMINI_API_KEY']),
    bhashiniConfigured: Boolean(
      process.env['BHASHINI_API_KEY'] && process.env['BHASHINI_USER_ID'],
    ),
    databaseConfigured: Boolean(process.env['SQL_HOST'] && process.env['SQL_DB_NAME']),
  });
});

app.get('/api/languages', (_req, res) => {
  const bhashiniConfigured = Boolean(
    process.env['BHASHINI_API_KEY'] && process.env['BHASHINI_USER_ID'],
  );
  res.json({
    bhashiniConfigured,
    modeNotice: bhashiniConfigured
      ? 'BHASHINI API credentials are configured on the server.'
      : 'Demo mode: BHASHINI credentials are not yet configured. Multilingual AI text interaction uses Gemini, and voice input/read-aloud uses supported browser speech APIs as a labelled fallback.',
    languages: LANGUAGE_REGISTRY,
  });
});

// ---------- Authentication Routes ----------
const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  identifier: z.string().trim().min(5).max(120),
  password: z.string().min(8).max(128),
  preferredLanguage: z.string().trim().max(12).optional(),
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const ip = req.ip ?? 'unknown';
    if (!checkRateLimit(`reg:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid name, email or mobile number, and password (at least 8 characters).' });
      return;
    }
    const isEmail = parsed.data.identifier.includes('@');
    const email = isEmail ? sanitizeEmail(parsed.data.identifier) : null;
    const mobile = !isEmail ? sanitizeMobile(parsed.data.identifier) : null;

    if (!isEmail && (!mobile || mobile.replace(/\D/g, '').length < 10)) {
      res.status(400).json({ error: 'Please enter a valid email address or 10-digit mobile number.' });
      return;
    }

    if (email) {
      const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
      if (existing[0]) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }
    }
    if (mobile) {
      const existing = await db.select({ id: users.id }).from(users).where(eq(users.mobile, mobile));
      if (existing[0]) {
        res.status(409).json({ error: 'An account with this mobile number already exists. Please sign in.' });
        return;
      }
    }

    const passwordHash = hashPassword(parsed.data.password);
    const [created] = await db
      .insert(users)
      .values({
        email,
        mobile,
        passwordHash,
        displayName: parsed.data.displayName,
        role: isAdminEmail(email) ? 'admin' : 'citizen',
        preferredLanguage: parsed.data.preferredLanguage ?? 'en',
      })
      .returning();

    const { raw, hash } = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await db.insert(sessions).values({
      userId: created.id,
      tokenHash: hash,
      expiresAt,
    });

    await logAuditEvent({
      actorUserId: created.id,
      actorLabel: created.email ?? created.mobile ?? created.displayName,
      action: 'user_registered',
      entityType: 'user',
      entityId: String(created.id),
      summary: 'New citizen account registered.',
    });

    res.status(201).json({
      token: raw,
      user: {
        id: created.id,
        email: created.email,
        mobile: created.mobile,
        displayName: created.displayName,
        role: created.role,
        preferredLanguage: created.preferredLanguage,
        lowBandwidthMode: created.lowBandwidthMode,
        largeTextMode: created.largeTextMode,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
  }
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(120),
  password: z.string().min(1).max(128),
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const ip = req.ip ?? 'unknown';
    if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute and try again.' });
      return;
    }
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter your email or mobile number and password.' });
      return;
    }
    const isEmail = parsed.data.identifier.includes('@');
    const lookupValue = isEmail
      ? sanitizeEmail(parsed.data.identifier)
      : sanitizeMobile(parsed.data.identifier);

    const found = await db
      .select()
      .from(users)
      .where(isEmail ? eq(users.email, lookupValue) : eq(users.mobile, lookupValue));

    const userRow = found[0];
    if (!userRow || !verifyPassword(parsed.data.password, userRow.passwordHash)) {
      res.status(401).json({ error: 'Incorrect email/mobile or password. Please try again.' });
      return;
    }

    const { raw, hash } = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await db.insert(sessions).values({
      userId: userRow.id,
      tokenHash: hash,
      expiresAt,
    });

    await logAuditEvent({
      actorUserId: userRow.id,
      actorLabel: userRow.email ?? userRow.mobile ?? userRow.displayName,
      action: 'user_signed_in',
      entityType: 'user',
      entityId: String(userRow.id),
      summary: 'User signed in via password authentication.',
    });

    res.json({
      token: raw,
      user: {
        id: userRow.id,
        email: userRow.email,
        mobile: userRow.mobile,
        displayName: userRow.displayName,
        role: userRow.role,
        preferredLanguage: userRow.preferredLanguage,
        lowBandwidthMode: userRow.lowBandwidthMode,
        largeTextMode: userRow.largeTextMode,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const identifierRaw = String(req.body?.identifier ?? '').trim();
    if (!identifierRaw) {
      res.status(400).json({ error: 'Please enter your registered email or mobile number.' });
      return;
    }
    const isEmail = identifierRaw.includes('@');
    const identifier = isEmail ? sanitizeEmail(identifierRaw) : sanitizeMobile(identifierRaw);
    const found = await db
      .select({ id: users.id })
      .from(users)
      .where(isEmail ? eq(users.email, identifier) : eq(users.mobile, identifier));

    if (!found[0]) {
      res.json({
        message: 'If an account exists for that email or mobile number, a reset code has been prepared.',
      });
      return;
    }

    const code = generateResetCode();
    await db.insert(passwordResetCodes).values({
      identifier,
      codeHash: hashToken(code),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      used: false,
    });

    res.json({
      message: 'A 6-digit reset code was generated. (Demo preview notice: SMS/email gateway is not configured in this environment.)',
      demoResetCode: code,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Unable to start password reset right now.' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const schema = z.object({
      identifier: z.string().trim().min(3),
      code: z.string().trim().length(6),
      newPassword: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter your identifier, 6-digit code, and a new password (at least 8 characters).' });
      return;
    }
    const isEmail = parsed.data.identifier.includes('@');
    const identifier = isEmail
      ? sanitizeEmail(parsed.data.identifier)
      : sanitizeMobile(parsed.data.identifier);

    const codes = await db
      .select()
      .from(passwordResetCodes)
      .where(and(eq(passwordResetCodes.identifier, identifier), eq(passwordResetCodes.used, false)))
      .orderBy(desc(passwordResetCodes.createdAt));

    const match = codes.find(
      (c) => c.codeHash === hashToken(parsed.data.code) && c.expiresAt > new Date(),
    );
    if (!match) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    await db
      .update(users)
      .set({ passwordHash: hashPassword(parsed.data.newPassword), updatedAt: new Date() })
      .where(isEmail ? eq(users.email, identifier) : eq(users.mobile, identifier));

    await db
      .update(passwordResetCodes)
      .set({ used: true })
      .where(eq(passwordResetCodes.id, match.id));

    res.json({ message: 'Your password has been updated. Please sign in with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Unable to reset password right now.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: req.authUser });
});

app.post('/api/auth/logout', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.sessionTokenHash) {
      await db.delete(sessions).where(eq(sessions.tokenHash, req.sessionTokenHash));
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.json({ ok: true });
  }
});

app.patch('/api/auth/preferences', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      displayName: z.string().trim().min(2).max(100).optional(),
      preferredLanguage: z.string().trim().max(12).optional(),
      lowBandwidthMode: z.boolean().optional(),
      largeTextMode: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid preferences update.' });
      return;
    }
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.displayName !== undefined) updates['displayName'] = parsed.data.displayName;
    if (parsed.data.preferredLanguage !== undefined) {
      updates['preferredLanguage'] = parsed.data.preferredLanguage;
    }
    if (parsed.data.lowBandwidthMode !== undefined) {
      updates['lowBandwidthMode'] = parsed.data.lowBandwidthMode;
    }
    if (parsed.data.largeTextMode !== undefined) {
      updates['largeTextMode'] = parsed.data.largeTextMode;
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, req.authUser!.id))
      .returning();

    res.json({
      user: {
        id: updated.id,
        email: updated.email,
        mobile: updated.mobile,
        displayName: updated.displayName,
        role: updated.role,
        preferredLanguage: updated.preferredLanguage,
        lowBandwidthMode: updated.lowBandwidthMode,
        largeTextMode: updated.largeTextMode,
      },
    });
  } catch (error) {
    console.error('Preferences update error:', error);
    res.status(500).json({ error: 'Unable to save preferences right now.' });
  }
});

// ---------- Consent & Privacy Routes ----------
app.get('/api/consents', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(consentRecords)
      .where(eq(consentRecords.userId, req.authUser!.id))
      .orderBy(desc(consentRecords.grantedAt));
    res.json({ consents: rows });
  } catch (error) {
    console.error('Get consents error:', error);
    res.status(500).json({ error: 'Unable to load consent records.' });
  }
});

app.post('/api/consents', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      records: z
        .array(
          z.object({
            purpose: z.enum([
              'profile_storage',
              'eligibility_matching',
              'ai_assistance',
              'optional_attributes',
            ]),
            granted: z.boolean(),
            statementText: z.string().min(5).max(1000),
          }),
        )
        .min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid consent payload.' });
      return;
    }

    const saved = [];
    for (const r of parsed.data.records) {
      const [row] = await db
        .insert(consentRecords)
        .values({
          userId: req.authUser!.id,
          purpose: r.purpose,
          granted: r.granted,
          version: '1.0',
          statementText: r.statementText,
          grantedAt: new Date(),
          revokedAt: r.granted ? null : new Date(),
        })
        .returning();
      saved.push(row);
    }

    await logAuditEvent({
      actorUserId: req.authUser!.id,
      actorLabel: req.authUser!.email ?? req.authUser!.displayName,
      action: 'consent_recorded',
      entityType: 'consent',
      entityId: String(req.authUser!.id),
      summary: `Updated ${saved.length} consent preference(s).`,
    });

    res.json({ consents: saved });
  } catch (error) {
    console.error('Save consents error:', error);
    res.status(500).json({ error: 'Unable to save consent preferences.' });
  }
});

// ---------- Household Profile Routes ----------
app.get('/api/household', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [householdRow] = await db
      .select()
      .from(households)
      .where(eq(households.userId, req.authUser!.id));
    if (!householdRow) {
      res.json({ household: null, members: [] });
      return;
    }
    const members = await db
      .select()
      .from(familyMembers)
      .where(eq(familyMembers.householdId, householdRow.id));
    res.json({ household: householdRow, members });
  } catch (error) {
    console.error('Get household error:', error);
    res.status(500).json({ error: 'Unable to load household profile.' });
  }
});

const memberSchema = z.object({
  relation: z.string().trim().min(1).max(60),
  nameLabel: z.string().trim().min(1).max(80),
  age: z.number().int().min(0).max(125).nullable().optional(),
  gender: z.enum(['male', 'female', 'other', 'not_provided']).default('not_provided'),
  occupation: z.string().trim().max(100).default(''),
  educationLevel: z.string().trim().max(100).default(''),
  isStudent: z.boolean().default(false),
  institutionType: z.string().trim().max(60).default('not_provided'),
  isFarmer: z.boolean().default(false),
  cultivatesLand: z.boolean().nullable().optional(),
  isWidow: z.boolean().nullable().optional(),
  hasDisability: z.boolean().nullable().optional(),
  disabilityPercent: z.number().int().min(0).max(100).nullable().optional(),
  socialCategory: z.string().trim().max(60).default('prefer_not_to_disclose'),
  religion: z.string().trim().max(60).default('prefer_not_to_disclose'),
  maritalStatus: z.string().trim().max(40).default('not_provided'),
  isPregnantOrLactating: z.boolean().nullable().optional(),
  annualIncomeInr: z.number().int().min(0).max(100000000).nullable().optional(),
  notes: z.string().trim().max(500).default(''),
});

const householdSchema = z.object({
  label: z.string().trim().min(1).max(120).default('My Household'),
  isDemo: z.boolean().default(false),
  state: z.string().trim().max(80).default(''),
  district: z.string().trim().max(80).default(''),
  ruralUrban: z.enum(['rural', 'urban', 'not_provided']).default('not_provided'),
  annualIncomeInr: z.number().int().min(0).max(100000000).nullable().optional(),
  landOwnedAcres: z.string().trim().max(30).nullable().optional(),
  rationCardType: z.string().trim().max(50).default('not_provided'),
  housingType: z.string().trim().max(50).default('not_provided'),
  confirmed: z.boolean().default(false),
  members: z.array(memberSchema).max(20).default([]),
});

app.put('/api/household', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = householdSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please review the household details and check for invalid values.' });
      return;
    }

    const d = parsed.data;
    const [savedHousehold] = await db
      .insert(households)
      .values({
        userId: req.authUser!.id,
        label: d.label,
        isDemo: d.isDemo,
        state: d.state,
        district: d.district,
        ruralUrban: d.ruralUrban,
        annualIncomeInr: d.annualIncomeInr ?? null,
        landOwnedAcres: d.landOwnedAcres ?? null,
        rationCardType: d.rationCardType,
        housingType: d.housingType,
        confirmed: d.confirmed,
        confirmedAt: d.confirmed ? new Date() : null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: households.userId,
        set: {
          label: d.label,
          isDemo: d.isDemo,
          state: d.state,
          district: d.district,
          ruralUrban: d.ruralUrban,
          annualIncomeInr: d.annualIncomeInr ?? null,
          landOwnedAcres: d.landOwnedAcres ?? null,
          rationCardType: d.rationCardType,
          housingType: d.housingType,
          confirmed: d.confirmed,
          confirmedAt: d.confirmed ? new Date() : null,
          updatedAt: new Date(),
        },
      })
      .returning();

    await db.delete(familyMembers).where(eq(familyMembers.householdId, savedHousehold.id));
    const insertedMembers = [];
    for (const m of d.members) {
      const [row] = await db
        .insert(familyMembers)
        .values({
          householdId: savedHousehold.id,
          relation: m.relation,
          nameLabel: m.nameLabel,
          age: m.age ?? null,
          gender: m.gender,
          occupation: m.occupation,
          educationLevel: m.educationLevel,
          isStudent: m.isStudent,
          institutionType: m.institutionType,
          isFarmer: m.isFarmer,
          cultivatesLand: m.cultivatesLand ?? null,
          isWidow: m.isWidow ?? null,
          hasDisability: m.hasDisability ?? null,
          disabilityPercent: m.disabilityPercent ?? null,
          socialCategory: m.socialCategory,
          religion: m.religion,
          maritalStatus: m.maritalStatus,
          isPregnantOrLactating: m.isPregnantOrLactating ?? null,
          annualIncomeInr: m.annualIncomeInr ?? null,
          notes: m.notes,
        })
        .returning();
      insertedMembers.push(row);
    }

    const assessments = await recomputeAssessmentsForHousehold(savedHousehold.id);

    await logAuditEvent({
      actorUserId: req.authUser!.id,
      actorLabel: req.authUser!.email ?? req.authUser!.displayName,
      action: 'household_updated',
      entityType: 'household',
      entityId: String(savedHousehold.id),
      summary: `Saved household profile (${insertedMembers.length} members, confirmed=${d.confirmed}).`,
    });

    res.json({ household: savedHousehold, members: insertedMembers, assessments });
  } catch (error) {
    console.error('Save household error:', error);
    res.status(500).json({ error: 'Unable to save household profile right now.' });
  }
});

app.post('/api/household/load-demo', requireAuth, async (req: AuthRequest, res) => {
  try {
    const demo = DEMO_HOUSEHOLD_PROFILE;
    const [savedHousehold] = await db
      .insert(households)
      .values({
        userId: req.authUser!.id,
        label: demo.label,
        isDemo: true,
        state: demo.state,
        district: demo.district,
        ruralUrban: demo.ruralUrban,
        annualIncomeInr: demo.annualIncomeInr,
        landOwnedAcres: demo.landOwnedAcres,
        rationCardType: demo.rationCardType,
        housingType: demo.housingType,
        confirmed: true,
        confirmedAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: households.userId,
        set: {
          label: demo.label,
          isDemo: true,
          state: demo.state,
          district: demo.district,
          ruralUrban: demo.ruralUrban,
          annualIncomeInr: demo.annualIncomeInr,
          landOwnedAcres: demo.landOwnedAcres,
          rationCardType: demo.rationCardType,
          housingType: demo.housingType,
          confirmed: true,
          confirmedAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();

    await db.delete(familyMembers).where(eq(familyMembers.householdId, savedHousehold.id));
    const members = [];
    for (const m of demo.members) {
      const [row] = await db
        .insert(familyMembers)
        .values({ ...m, householdId: savedHousehold.id })
        .returning();
      members.push(row);
    }

    const assessments = await recomputeAssessmentsForHousehold(savedHousehold.id);

    await logAuditEvent({
      actorUserId: req.authUser!.id,
      actorLabel: req.authUser!.email ?? req.authUser!.displayName,
      action: 'demo_household_loaded',
      entityType: 'household',
      entityId: String(savedHousehold.id),
      summary: 'Loaded fictional Visakhapatnam demonstration household.',
    });

    res.json({ household: savedHousehold, members, assessments });
  } catch (error) {
    console.error('Load demo household error:', error);
    res.status(500).json({ error: 'Unable to load demonstration household.' });
  }
});

app.delete('/api/household', requireAuth, async (req: AuthRequest, res) => {
  try {
    await db.delete(households).where(eq(households.userId, req.authUser!.id));
    await logAuditEvent({
      actorUserId: req.authUser!.id,
      actorLabel: req.authUser!.email ?? req.authUser!.displayName,
      action: 'household_deleted',
      entityType: 'household',
      entityId: String(req.authUser!.id),
      summary: 'Citizen deleted their saved household profile and related assessments.',
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete household error:', error);
    res.status(500).json({ error: 'Unable to delete household profile.' });
  }
});

// ---------- Schemes & Deterministic Assessments ----------
function normalizeLangParam(raw: unknown): string {
  const code = String(raw ?? 'en').trim().toLowerCase();
  if (!code || code === 'en') return 'en';
  const valid = LANGUAGE_REGISTRY.some((l) => l.code === code);
  return valid ? code : 'en';
}

type StoredSchemeTranslation =
  | ({ kind: 'summary' } & TranslatedSchemeSummary)
  | ({ kind: 'full' } & TranslatedFullScheme);

app.get('/api/schemes', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const search = String(req.query['q'] ?? '').trim().toLowerCase();
    const category = String(req.query['category'] ?? '').trim();
    const level = String(req.query['level'] ?? '').trim();
    const lang = normalizeLangParam(req.query['lang']);

    let rows = await db.select().from(schemes).where(eq(schemes.isActive, true));
    if (category && category !== 'all') {
      rows = rows.filter((r) => r.category.toLowerCase() === category.toLowerCase());
    }
    if (level && level !== 'all') {
      rows = rows.filter((r) => r.level === level);
    }

    let translationMap = new Map<number, StoredSchemeTranslation>();
    let translationStatus: 'original' | 'translated' | 'fallback' = 'original';

    if (lang !== 'en' && rows.length > 0) {
      const cachedRows = await db
        .select()
        .from(schemeTranslations)
        .where(eq(schemeTranslations.languageCode, lang));

      const cacheBySchemeId = new Map(cachedRows.map((c) => [c.schemeId, c]));
      const missing: typeof rows = [];

      for (const r of rows) {
        const hit = cacheBySchemeId.get(r.id);
        if (hit && hit.sourceVersion === r.version && hit.translatedJson) {
          translationMap.set(r.id, hit.translatedJson as StoredSchemeTranslation);
        } else {
          missing.push(r);
        }
      }

      if (missing.length > 0) {
        try {
          const translatedList = await translateSchemeSummaries(
            missing.map((m) => ({
              slug: m.slug,
              name: m.name,
              department: m.department,
              category: m.category,
              description: m.description,
              sourceVerificationStatus: m.sourceVerificationStatus,
            })),
            lang,
          );
          const bySlug = new Map(translatedList.map((t) => [t.slug, t]));

          for (const m of missing) {
            const tr = bySlug.get(m.slug);
            if (!tr) continue;
            const stored: StoredSchemeTranslation = { kind: 'summary', ...tr };
            translationMap.set(m.id, stored);
            await db
              .insert(schemeTranslations)
              .values({
                schemeId: m.id,
                languageCode: lang,
                sourceVersion: m.version,
                translatedJson: stored,
                updatedAt: new Date(),
              })
              .onConflictDoUpdate({
                target: [schemeTranslations.schemeId, schemeTranslations.languageCode],
                set: {
                  sourceVersion: m.version,
                  translatedJson: stored,
                  updatedAt: new Date(),
                },
              });
          }
          translationStatus = 'translated';
        } catch (err) {
          console.error(`Scheme list translation fallback for ${lang}:`, err);
          translationStatus = translationMap.size > 0 ? 'translated' : 'fallback';
        }
      } else {
        translationStatus = 'translated';
      }
    }

    let assessmentBySchemeId = new Map<number, typeof eligibilityAssessments.$inferSelect>();
    if (req.authUser) {
      const [hh] = await db
        .select()
        .from(households)
        .where(eq(households.userId, req.authUser.id));
      if (hh) {
        const assessments = await db
          .select()
          .from(eligibilityAssessments)
          .where(eq(eligibilityAssessments.householdId, hh.id));
        assessmentBySchemeId = new Map(assessments.map((a) => [a.schemeId, a]));
      }
    }

    let enriched = rows.map((r) => {
      const tr = translationMap.get(r.id);
      return {
        ...r,
        canonicalName: r.name,
        canonicalCategory: r.category,
        name: tr?.name ?? r.name,
        department: tr?.department ?? r.department,
        categoryLabel: tr?.categoryLabel ?? r.category,
        description: tr?.description ?? r.description,
        sourceVerificationStatus: tr?.sourceVerificationStatus ?? r.sourceVerificationStatus,
        assessment: assessmentBySchemeId.get(r.id) ?? null,
      };
    });

    if (search) {
      enriched = enriched.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          r.canonicalName.toLowerCase().includes(search) ||
          r.description.toLowerCase().includes(search) ||
          r.department.toLowerCase().includes(search) ||
          r.canonicalCategory.toLowerCase().includes(search) ||
          r.categoryLabel.toLowerCase().includes(search),
      );
    }

    res.json({ schemes: enriched, languageCode: lang, translationStatus });
  } catch (error) {
    console.error('Get schemes error:', error);
    res.status(500).json({ error: 'Unable to load government schemes right now.' });
  }
});

app.get('/api/schemes/:slug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const slug = String(req.params['slug']);
    const lang = normalizeLangParam(req.query['lang']);
    const [scheme] = await db.select().from(schemes).where(eq(schemes.slug, slug));
    if (!scheme) {
      res.status(404).json({ error: 'Scheme not found.' });
      return;
    }

    let translated: TranslatedFullScheme | null = null;
    let translationStatus: 'original' | 'translated' | 'fallback' = 'original';

    if (lang !== 'en') {
      const [cached] = await db
        .select()
        .from(schemeTranslations)
        .where(
          and(
            eq(schemeTranslations.schemeId, scheme.id),
            eq(schemeTranslations.languageCode, lang),
          ),
        );

      const cachedData = cached?.translatedJson as StoredSchemeTranslation | undefined;
      if (cached && cached.sourceVersion === scheme.version && cachedData?.kind === 'full') {
        translated = cachedData;
        translationStatus = 'translated';
      } else {
        try {
          const rules = (scheme.eligibilityRulesJson ?? []) as EligibilityRuleDefinition[];
          const docs = (scheme.documentsJson ?? []) as SchemeDocumentDefinition[];
          const steps = (scheme.applicationStepsJson ?? []) as string[];

          const full = await translateFullScheme(
            {
              name: scheme.name,
              department: scheme.department,
              category: scheme.category,
              stateScope: scheme.stateScope,
              description: scheme.description,
              purpose: scheme.purpose,
              benefitsSummary: scheme.benefitsSummary,
              benefitAmountNote: scheme.benefitAmountNote,
              whereToApply: scheme.whereToApply,
              sourceVerificationStatus: scheme.sourceVerificationStatus,
              eligibilityRules: rules.map((rule) => ({
                id: rule.id,
                label: rule.label,
                explanation: rule.explanation,
                sourceLabel: rule.sourceLabel,
              })),
              documents: docs.map((d) => ({
                name: d.name,
                purpose: d.purpose,
                verificationNote: d.verificationNote,
              })),
              applicationSteps: steps,
            },
            lang,
          );

          const stored: StoredSchemeTranslation = { kind: 'full', ...full };
          await db
            .insert(schemeTranslations)
            .values({
              schemeId: scheme.id,
              languageCode: lang,
              sourceVersion: scheme.version,
              translatedJson: stored,
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: [schemeTranslations.schemeId, schemeTranslations.languageCode],
              set: {
                sourceVersion: scheme.version,
                translatedJson: stored,
                updatedAt: new Date(),
              },
            });

          translated = full;
          translationStatus = 'translated';
        } catch (err) {
          console.error(`Scheme detail translation fallback for ${slug}/${lang}:`, err);
          translationStatus = 'fallback';
        }
      }
    }

    let assessment = null;
    let docStatuses: Array<typeof documentProgress.$inferSelect> = [];

    if (req.authUser) {
      const [hh] = await db
        .select()
        .from(households)
        .where(eq(households.userId, req.authUser.id));
      if (hh) {
        const [a] = await db
          .select()
          .from(eligibilityAssessments)
          .where(
            and(
              eq(eligibilityAssessments.householdId, hh.id),
              eq(eligibilityAssessments.schemeId, scheme.id),
            ),
          );
        assessment = a ?? null;

        docStatuses = await db
          .select()
          .from(documentProgress)
          .where(
            and(
              eq(documentProgress.householdId, hh.id),
              eq(documentProgress.schemeId, scheme.id),
            ),
          );
      }
    }

    const originalDocs = (scheme.documentsJson ?? []) as SchemeDocumentDefinition[];
    const translatedDocsByCanonical = new Map(
      (translated?.documents ?? []).map((d) => [d.canonicalName, d]),
    );
    const localizedDocs = originalDocs.map((doc) => {
      const trDoc = translatedDocsByCanonical.get(doc.name);
      return {
        canonicalName: doc.name,
        name: trDoc?.name || doc.name,
        required: doc.required,
        purpose: trDoc?.purpose || doc.purpose,
        verificationNote: trDoc?.verificationNote || doc.verificationNote,
      };
    });

    const localizedScheme = {
      ...scheme,
      name: translated?.name || scheme.name,
      department: translated?.department || scheme.department,
      categoryLabel: translated?.categoryLabel || scheme.category,
      stateScopeLabel: translated?.stateScopeLabel || scheme.stateScope,
      description: translated?.description || scheme.description,
      purpose: translated?.purpose || scheme.purpose,
      benefitsSummary: translated?.benefitsSummary || scheme.benefitsSummary,
      benefitAmountNote: translated?.benefitAmountNote || scheme.benefitAmountNote,
      whereToApply: translated?.whereToApply || scheme.whereToApply,
      sourceVerificationStatus:
        translated?.sourceVerificationStatus || scheme.sourceVerificationStatus,
      documentsJson: localizedDocs,
      applicationStepsJson:
        translated?.applicationSteps?.length
          ? translated.applicationSteps
          : (scheme.applicationStepsJson ?? []),
    };

    let localizedAssessment = assessment;
    if (assessment && translated?.eligibilityRules?.length) {
      const ruleTrMap = new Map(translated.eligibilityRules.map((r) => [r.id, r]));
      const rawConds = (assessment.conditionsJson ?? []) as Array<{
        ruleId: string;
        label: string;
        status: string;
        explanation: string;
        observedValue: string;
        sourceLabel: string;
      }>;
      localizedAssessment = {
        ...assessment,
        conditionsJson: rawConds.map((c) => {
          const rTr = ruleTrMap.get(c.ruleId);
          return rTr
            ? {
                ...c,
                label: rTr.label || c.label,
                explanation: rTr.explanation || c.explanation,
                sourceLabel: rTr.sourceLabel || c.sourceLabel,
              }
            : c;
        }),
      };
    }

    res.json({
      scheme: localizedScheme,
      assessment: localizedAssessment,
      documentProgress: docStatuses,
      languageCode: lang,
      translationStatus,
    });
  } catch (error) {
    console.error('Get scheme detail error:', error);
    res.status(500).json({ error: 'Unable to load scheme details.' });
  }
});

app.post('/api/assessments/rerun', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [hh] = await db
      .select()
      .from(households)
      .where(eq(households.userId, req.authUser!.id));
    if (!hh) {
      res.status(400).json({ error: 'Create a household profile first to run eligibility checks.' });
      return;
    }
    const assessments = await recomputeAssessmentsForHousehold(hh.id);
    res.json({ assessments });
  } catch (error) {
    console.error('Rerun assessments error:', error);
    res.status(500).json({ error: 'Unable to run eligibility assessment right now.' });
  }
});

// ---------- Document Readiness Tracker ----------
app.get('/api/documents', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [hh] = await db
      .select()
      .from(households)
      .where(eq(households.userId, req.authUser!.id));
    if (!hh) {
      res.json({ items: [] });
      return;
    }
    const items = await db
      .select()
      .from(documentProgress)
      .where(eq(documentProgress.householdId, hh.id));
    res.json({ items });
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ error: 'Unable to load document progress.' });
  }
});

app.put('/api/documents', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      schemeId: z.number().int().positive(),
      documentName: z.string().trim().min(1).max(200),
      status: z.enum([
        'required',
        'available',
        'missing',
        'verification_required',
        'not_applicable',
      ]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid document status update.' });
      return;
    }

    const [hh] = await db
      .select()
      .from(households)
      .where(eq(households.userId, req.authUser!.id));
    if (!hh) {
      res.status(400).json({ error: 'Please create a household profile before tracking documents.' });
      return;
    }

    const [saved] = await db
      .insert(documentProgress)
      .values({
        householdId: hh.id,
        schemeId: parsed.data.schemeId,
        documentName: parsed.data.documentName,
        status: parsed.data.status,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          documentProgress.householdId,
          documentProgress.schemeId,
          documentProgress.documentName,
        ],
        set: { status: parsed.data.status, updatedAt: new Date() },
      })
      .returning();

    res.json({ item: saved });
  } catch (error) {
    console.error('Update document error:', error);
    res.status(500).json({ error: 'Unable to update document status.' });
  }
});

// ---------- Digital Services Navigator ----------
app.get('/api/services', async (req, res) => {
  try {
    await ensureCatalogSeeded();
    const category = String(req.query['category'] ?? '').trim();
    const search = String(req.query['q'] ?? '').trim().toLowerCase();
    const lang = normalizeLangParam(req.query['lang']);

    let rows = await db.select().from(digitalServices);
    if (category && category !== 'all') {
      rows = rows.filter((r) => r.category.toLowerCase() === category.toLowerCase());
    }

    let trMap = new Map<number, TranslatedDigitalService>();
    let translationStatus: 'original' | 'translated' | 'fallback' = 'original';

    if (lang !== 'en' && rows.length > 0) {
      const cached = await db
        .select()
        .from(serviceTranslations)
        .where(eq(serviceTranslations.languageCode, lang));
      const cacheById = new Map(cached.map((c) => [c.serviceId, c]));
      const missing: typeof rows = [];

      for (const r of rows) {
        const hit = cacheById.get(r.id);
        if (hit && hit.translatedJson) {
          trMap.set(r.id, hit.translatedJson as TranslatedDigitalService);
        } else {
          missing.push(r);
        }
      }

      if (missing.length > 0) {
        try {
          const translated = await translateServicesBatch(
            missing.map((m) => ({
              slug: m.slug,
              name: m.name,
              category: m.category,
              department: m.department,
              description: m.description,
              requiredInfo: (m.requiredInfoJson ?? []) as string[],
              documents: (m.documentsJson ?? []) as string[],
              steps: (m.stepsJson ?? []) as string[],
              verificationStatus: m.verificationStatus,
            })),
            lang,
          );
          const bySlug = new Map(translated.map((t) => [t.slug, t]));

          for (const m of missing) {
            const tr = bySlug.get(m.slug);
            if (!tr) continue;
            trMap.set(m.id, tr);
            await db
              .insert(serviceTranslations)
              .values({
                serviceId: m.id,
                languageCode: lang,
                translatedJson: tr,
                updatedAt: new Date(),
              })
              .onConflictDoUpdate({
                target: [serviceTranslations.serviceId, serviceTranslations.languageCode],
                set: { translatedJson: tr, updatedAt: new Date() },
              });
          }
          translationStatus = 'translated';
        } catch (err) {
          console.error(`Service translation fallback for ${lang}:`, err);
          translationStatus = trMap.size > 0 ? 'translated' : 'fallback';
        }
      } else {
        translationStatus = 'translated';
      }
    }

    let localized = rows.map((r) => {
      const tr = trMap.get(r.id);
      return {
        ...r,
        canonicalName: r.name,
        name: tr?.name ?? r.name,
        categoryLabel: tr?.categoryLabel ?? r.category,
        department: tr?.department ?? r.department,
        description: tr?.description ?? r.description,
        requiredInfoJson: tr?.requiredInfo ?? r.requiredInfoJson,
        documentsJson: tr?.documents ?? r.documentsJson,
        stepsJson: tr?.steps ?? r.stepsJson,
        verificationStatus: tr?.verificationStatus ?? r.verificationStatus,
      };
    });

    if (search) {
      localized = localized.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          r.canonicalName.toLowerCase().includes(search) ||
          r.description.toLowerCase().includes(search) ||
          r.department.toLowerCase().includes(search),
      );
    }

    res.json({ services: localized, languageCode: lang, translationStatus });
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ error: 'Unable to load digital services.' });
  }
});

// ---------- Gemini AI Grounded Assistant & Profile Intelligence ----------
app.post('/api/ai/chat', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!checkRateLimit(`ai:${req.authUser!.id}`, 25, 60_000)) {
      res.status(429).json({ error: 'Please wait a moment before sending another question.' });
      return;
    }
    const schema = z.object({
      message: z.string().trim().min(1).max(2000),
      languageCode: z.string().trim().max(12).default('en'),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'assistant']),
            text: z.string().max(3000),
          }),
        )
        .max(12)
        .default([]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please type a question for the assistant.' });
      return;
    }

    await ensureCatalogSeeded();
    const allSchemes = await db.select().from(schemes).where(eq(schemes.isActive, true));

    const [hh] = await db
      .select()
      .from(households)
      .where(eq(households.userId, req.authUser!.id));
    let householdSummary = 'No household profile has been saved yet.';
    if (hh) {
      const members = await db
        .select()
        .from(familyMembers)
        .where(eq(familyMembers.householdId, hh.id));
      householdSummary = JSON.stringify({
        label: hh.label,
        isDemo: hh.isDemo,
        state: hh.state,
        district: hh.district,
        ruralUrban: hh.ruralUrban,
        annualIncomeInr: hh.annualIncomeInr,
        landOwnedAcres: hh.landOwnedAcres,
        rationCardType: hh.rationCardType,
        confirmed: hh.confirmed,
        members: members.map((m) => ({
          relation: m.relation,
          age: m.age,
          gender: m.gender,
          occupation: m.occupation,
          educationLevel: m.educationLevel,
          isStudent: m.isStudent,
          isFarmer: m.isFarmer,
          isWidow: m.isWidow,
          hasDisability: m.hasDisability,
          disabilityPercent: m.disabilityPercent,
          isPregnantOrLactating: m.isPregnantOrLactating,
        })),
      });
    }

    const result = await runGroundedAssistant({
      message: parsed.data.message,
      languageCode: parsed.data.languageCode,
      history: parsed.data.history,
      householdSummary,
      schemesCatalog: allSchemes.map((s) => ({
        slug: s.slug,
        name: s.name,
        category: s.category,
        level: s.level,
        stateScope: s.stateScope,
        department: s.department,
        description: s.description,
        benefitsSummary: s.benefitsSummary,
        benefitAmountNote: s.benefitAmountNote,
        officialSourceUrl: s.officialSourceUrl,
        sourceVerificationStatus: s.sourceVerificationStatus,
        eligibilityRules: s.eligibilityRulesJson,
        documents: s.documentsJson,
        applicationSteps: s.applicationStepsJson,
      })),
    });

    res.json({ result });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(502).json({
      error:
        'The AI assistant is temporarily unavailable. You can still browse verified schemes, run eligibility checks, and review document checklists directly.',
    });
  }
});

app.post('/api/ai/extract-profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!checkRateLimit(`ai-ext:${req.authUser!.id}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please pause for a moment.' });
      return;
    }
    const schema = z.object({
      description: z.string().trim().min(10).max(2000),
      languageCode: z.string().trim().max(12).default('en'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a short description of your household (at least 10 characters).' });
      return;
    }

    const extracted = await extractHouseholdProfile(
      parsed.data.description,
      parsed.data.languageCode,
    );
    res.json({ extracted });
  } catch (error) {
    console.error('AI extract error:', error);
    res.status(502).json({
      error: 'Unable to parse household details automatically right now. Please enter them directly in the form below.',
    });
  }
});

// ---------- Feedback ----------
app.get('/api/feedback', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows =
      req.authUser!.role === 'admin'
        ? await db.select().from(feedback).orderBy(desc(feedback.createdAt))
        : await db
            .select()
            .from(feedback)
            .where(eq(feedback.userId, req.authUser!.id))
            .orderBy(desc(feedback.createdAt));
    res.json({ feedback: rows });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ error: 'Unable to load feedback records.' });
  }
});

app.post('/api/feedback', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      category: z.enum([
        'Incorrect information',
        'Translation problem',
        'Technical issue',
        'Eligibility confusion',
        'Application difficulty',
        'General suggestion',
      ]),
      priority: z.enum(['low', 'medium', 'high']).default('medium'),
      subject: z.string().trim().min(3).max(160),
      message: z.string().trim().min(10).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a subject and a detailed message (at least 10 characters).' });
      return;
    }

    const [created] = await db
      .insert(feedback)
      .values({
        userId: req.authUser!.id,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: 'open',
        subject: parsed.data.subject,
        message: parsed.data.message,
      })
      .returning();

    await logAuditEvent({
      actorUserId: req.authUser!.id,
      actorLabel: req.authUser!.email ?? req.authUser!.displayName,
      action: 'feedback_submitted',
      entityType: 'feedback',
      entityId: String(created.id),
      summary: `Submitted feedback (${created.category}).`,
    });

    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ error: 'Unable to submit feedback right now.' });
  }
});

// ---------- Administrator Routes (RBAC Protected) ----------
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const allSchemes = await db.select().from(schemes).orderBy(schemes.name);
    const allFeedback = await db.select().from(feedback).orderBy(desc(feedback.createdAt));
    const allServices = await db.select().from(digitalServices).orderBy(digitalServices.name);
    const recentLogs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(50);
    const userCountRows = await db.select({ id: users.id }).from(users);
    const householdCountRows = await db.select({ id: households.id }).from(households);

    res.json({
      stats: {
        usersCount: userCountRows.length,
        householdsCount: householdCountRows.length,
        schemesCount: allSchemes.length,
        servicesCount: allServices.length,
        openFeedbackCount: allFeedback.filter((f) => f.status !== 'resolved').length,
      },
      schemes: allSchemes,
      services: allServices,
      feedback: allFeedback,
      auditLogs: recentLogs,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Unable to load administrator overview.' });
  }
});

app.put('/api/admin/schemes/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid scheme ID.' });
      return;
    }
    const schema = z.object({
      name: z.string().trim().min(3).max(200),
      department: z.string().trim().min(3).max(200),
      description: z.string().trim().min(10).max(2000),
      benefitsSummary: z.string().trim().min(5).max(1000),
      benefitAmountNote: z.string().trim().min(3).max(500),
      officialSourceUrl: z.string().trim().min(8).max(300),
      applicationPortalUrl: z.string().trim().min(8).max(300),
      sourceVerificationStatus: z.string().trim().min(3).max(200),
      lastVerifiedDate: z.string().trim().min(8).max(20),
      isActive: z.boolean().default(true),
      changeNote: z.string().trim().min(3).max(300).default('Administrator verification update'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please review all scheme fields before saving.' });
      return;
    }
    if (!isSafeHttpUrl(parsed.data.officialSourceUrl) || !isSafeHttpUrl(parsed.data.applicationPortalUrl)) {
      res.status(400).json({ error: 'Official source and application URLs must start with https:// or http://.' });
      return;
    }

    const [existing] = await db.select().from(schemes).where(eq(schemes.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Scheme not found.' });
      return;
    }

    const nextVersion = existing.version + 1;
    const [updated] = await db
      .update(schemes)
      .set({
        name: parsed.data.name,
        department: parsed.data.department,
        description: parsed.data.description,
        benefitsSummary: parsed.data.benefitsSummary,
        benefitAmountNote: parsed.data.benefitAmountNote,
        officialSourceUrl: parsed.data.officialSourceUrl,
        applicationPortalUrl: parsed.data.applicationPortalUrl,
        sourceVerificationStatus: parsed.data.sourceVerificationStatus,
        lastVerifiedDate: parsed.data.lastVerifiedDate,
        isActive: parsed.data.isActive,
        version: nextVersion,
        updatedAt: new Date(),
      })
      .where(eq(schemes.id, id))
      .returning();

    await db.insert(schemeVersions).values({
      schemeId: id,
      version: nextVersion,
      changedByUserId: req.authUser!.id,
      changeNote: parsed.data.changeNote,
      snapshotJson: updated,
    });

    await logAuditEvent({
      actorUserId: req.authUser!.id,
      actorLabel: req.authUser!.email ?? req.authUser!.displayName,
      action: 'scheme_updated',
      entityType: 'scheme',
      entityId: String(id),
      summary: `Updated scheme "${updated.name}" to v${nextVersion}.`,
    });

    res.json({ scheme: updated });
  } catch (error) {
    console.error('Admin update scheme error:', error);
    res.status(500).json({ error: 'Unable to update scheme.' });
  }
});

app.patch('/api/admin/feedback/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    const schema = z.object({
      status: z.enum(['open', 'in_review', 'resolved']),
      resolutionNotes: z.string().trim().max(1000).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid feedback update.' });
      return;
    }

    const [updated] = await db
      .update(feedback)
      .set({
        status: parsed.data.status,
        resolutionNotes: parsed.data.resolutionNotes,
        updatedAt: new Date(),
      })
      .where(eq(feedback.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }

    await logAuditEvent({
      actorUserId: req.authUser!.id,
      actorLabel: req.authUser!.email ?? req.authUser!.displayName,
      action: 'feedback_triaged',
      entityType: 'feedback',
      entityId: String(id),
      summary: `Set feedback #${id} status to ${updated.status}.`,
    });

    res.json({ item: updated });
  } catch (error) {
    console.error('Admin feedback update error:', error);
    res.status(500).json({ error: 'Unable to update feedback.' });
  }
});

// ---------- Full-Site UI Translation Cache ----------
app.get('/api/translate/ui', async (req, res) => {
  try {
    const lang = normalizeLangParam(req.query['lang']);
    if (lang === 'en') {
      res.json({ languageCode: 'en', translations: {} });
      return;
    }
    const rows = await db
      .select({
        sourceText: uiTranslations.sourceText,
        translatedText: uiTranslations.translatedText,
      })
      .from(uiTranslations)
      .where(eq(uiTranslations.languageCode, lang));

    const translations: Record<string, string> = {};
    for (const row of rows) {
      translations[row.sourceText] = row.translatedText;
    }
    res.json({ languageCode: lang, translations });
  } catch (error) {
    console.error('Get UI translations error:', error);
    res.status(500).json({ error: 'Unable to load cached translations.' });
  }
});

app.post('/api/translate/ui', async (req, res) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'anon';
    if (!checkRateLimit(`ui-translate:${clientIp}`, 60, 60_000)) {
      res.status(429).json({ error: 'Too many translation requests. Please wait a moment.' });
      return;
    }

    const schema = z.object({
      lang: z.string().min(2).max(16),
      texts: z.array(z.string().min(1).max(2000)).min(1).max(80),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid translation request.' });
      return;
    }

    const lang = normalizeLangParam(parsed.data.lang);
    if (lang === 'en') {
      res.json({ languageCode: 'en', translations: {}, translationStatus: 'original' });
      return;
    }

    // Deduplicate and compute hashes
    const uniqueTexts = Array.from(
      new Set(parsed.data.texts.map((t) => t.trim()).filter((t) => t.length > 0)),
    );
    if (uniqueTexts.length === 0) {
      res.json({ languageCode: lang, translations: {}, translationStatus: 'original' });
      return;
    }

    const hashToText = new Map<string, string>();
    for (const t of uniqueTexts) {
      hashToText.set(hashToken(t), t);
    }
    const hashes = Array.from(hashToText.keys());

    const cachedRows = await db
      .select({
        sourceHash: uiTranslations.sourceHash,
        sourceText: uiTranslations.sourceText,
        translatedText: uiTranslations.translatedText,
      })
      .from(uiTranslations)
      .where(and(eq(uiTranslations.languageCode, lang), inArray(uiTranslations.sourceHash, hashes)));

    const translations: Record<string, string> = {};
    const cachedHashes = new Set<string>();
    for (const row of cachedRows) {
      cachedHashes.add(row.sourceHash);
      translations[row.sourceText] = row.translatedText;
    }

    const missingTexts = hashes
      .filter((h) => !cachedHashes.has(h))
      .map((h) => hashToText.get(h)!)
      .filter(Boolean);

    let translationStatus: 'original' | 'translated' | 'fallback' = 'translated';

    if (missingTexts.length > 0) {
      try {
        const freshMap = await translateUiStringsBatch(missingTexts, lang);
        const now = new Date();
        for (const [sourceText, translatedText] of Object.entries(freshMap)) {
          translations[sourceText] = translatedText;
          const sourceHash = hashToken(sourceText);
          await db
            .insert(uiTranslations)
            .values({
              languageCode: lang,
              sourceHash,
              sourceText,
              translatedText,
              updatedAt: now,
            })
            .onConflictDoUpdate({
              target: [uiTranslations.languageCode, uiTranslations.sourceHash],
              set: {
                translatedText,
                updatedAt: now,
              },
            });
        }
      } catch (err) {
        console.error(`UI batch translation error for ${lang}:`, err);
        translationStatus = Object.keys(translations).length > 0 ? 'translated' : 'fallback';
      }
    }

    res.json({ languageCode: lang, translations, translationStatus });
  } catch (error) {
    console.error('POST /api/translate/ui error:', error);
    res.status(500).json({ error: 'Unable to translate UI text right now.' });
  }
});

// Helper export guard to prevent unused import warnings
export type _DocCheck = SchemeDocumentDefinition;

// ---------- Serve Frontend ----------
async function startServer() {
  const port = Number(process.env['PORT'] ?? 3000);
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BenefitBridge AI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
