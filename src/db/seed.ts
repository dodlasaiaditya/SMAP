import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { digitalServices, schemes, schemeVersions } from './schema.ts';
import { SEED_DIGITAL_SERVICES, SEED_SCHEMES } from '../shared/seedData.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = (async () => {
    try {
      const existingSchemes = await db.select({ slug: schemes.slug }).from(schemes);
      const existingSlugs = new Set(existingSchemes.map((s) => s.slug));

      for (const s of SEED_SCHEMES) {
        if (!existingSlugs.has(s.slug)) {
          const inserted = await db
            .insert(schemes)
            .values({
              slug: s.slug,
              name: s.name,
              department: s.department,
              category: s.category,
              level: s.level,
              stateScope: s.stateScope,
              description: s.description,
              purpose: s.purpose,
              benefitsSummary: s.benefitsSummary,
              benefitAmountNote: s.benefitAmountNote,
              eligibilityRulesJson: s.eligibilityRulesJson,
              documentsJson: s.documentsJson,
              applicationStepsJson: s.applicationStepsJson,
              whereToApply: s.whereToApply,
              officialSourceUrl: s.officialSourceUrl,
              applicationPortalUrl: s.applicationPortalUrl,
              sourceVerificationStatus: s.sourceVerificationStatus,
              lastVerifiedDate: s.lastVerifiedDate,
              imageKey: s.imageKey,
              isActive: true,
              version: 1,
            })
            .onConflictDoNothing()
            .returning();

          if (inserted[0]) {
            await db.insert(schemeVersions).values({
              schemeId: inserted[0].id,
              version: 1,
              changeNote: 'Initial verified demonstration scheme record',
              snapshotJson: inserted[0],
            });
          }
        }
      }

      const existingServices = await db
        .select({ slug: digitalServices.slug })
        .from(digitalServices);
      const existingServiceSlugs = new Set(existingServices.map((s) => s.slug));

      for (const svc of SEED_DIGITAL_SERVICES) {
        if (!existingServiceSlugs.has(svc.slug)) {
          await db
            .insert(digitalServices)
            .values({
              slug: svc.slug,
              name: svc.name,
              category: svc.category,
              department: svc.department,
              description: svc.description,
              requiredInfoJson: svc.requiredInfoJson,
              documentsJson: svc.documentsJson,
              stepsJson: svc.stepsJson,
              officialPortalUrl: svc.officialPortalUrl,
              verificationStatus: svc.verificationStatus,
              lastVerifiedDate: svc.lastVerifiedDate,
            })
            .onConflictDoNothing();
        }
      }
    } catch (error) {
      seedPromise = null;
      console.error('Catalog seed error:', error);
      throw new Error('Failed to load scheme catalogue. Please retry shortly.', { cause: error });
    }
  })();

  return seedPromise;
}

export async function logAuditEvent(params: {
  actorUserId?: number | null;
  actorLabel: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}) {
  try {
    const { auditLogs } = await import('./schema.ts');
    await db.insert(auditLogs).values({
      actorUserId: params.actorUserId ?? null,
      actorLabel: params.actorLabel,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      summary: params.summary,
    });
  } catch (error) {
    console.error('Audit log write failed:', error);
  }
}

export async function getUserById(id: number) {
  const rows = await db.select().from(
    (await import('./schema.ts')).users,
  ).where(eq((await import('./schema.ts')).users.id, id));
  return rows[0] ?? null;
}
