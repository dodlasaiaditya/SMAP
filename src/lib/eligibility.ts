import type { EligibilityRuleDefinition } from '../shared/seedData.ts';

export type ConditionStatus =
  | 'satisfied'
  | 'not_satisfied'
  | 'more_information_required'
  | 'official_verification_required';

export interface EvaluatedCondition {
  ruleId: string;
  label: string;
  status: ConditionStatus;
  explanation: string;
  observedValue: string;
  sourceLabel: string;
}

export interface HouseholdInput {
  state: string;
  district: string;
  ruralUrban: string;
  annualIncomeInr: number | null;
  landOwnedAcres: string | null;
  rationCardType: string;
  confirmed: boolean;
}

export interface FamilyMemberInput {
  relation: string;
  nameLabel: string;
  age: number | null;
  gender: string;
  occupation: string;
  educationLevel: string;
  isStudent: boolean;
  institutionType: string;
  isFarmer: boolean;
  cultivatesLand: boolean | null;
  isWidow: boolean | null;
  hasDisability: boolean | null;
  disabilityPercent: number | null;
  socialCategory: string;
  religion: string;
  maritalStatus: string;
  isPregnantOrLactating: boolean | null;
  annualIncomeInr: number | null;
}

export interface AssessmentOutput {
  overallStatus: ConditionStatus;
  matchedMemberLabel: string;
  relevanceScore: number;
  conditions: EvaluatedCondition[];
  missingInfo: string[];
  relevanceReason: string;
}

const KNOWN_DISCLOSED = (val: string | null | undefined) =>
  Boolean(
    val &&
      !['prefer_not_to_disclose', 'not_sure', 'not_provided', ''].includes(
        val.trim().toLowerCase(),
      ),
  );

export function evaluateSchemeEligibility(
  schemeName: string,
  rules: EligibilityRuleDefinition[],
  household: HouseholdInput,
  members: FamilyMemberInput[],
): AssessmentOutput {
  const conditions: EvaluatedCondition[] = [];
  const missingInfo: string[] = [];
  let matchedMemberLabel = 'Household';
  let hasNotSatisfied = false;
  let hasMoreInfo = false;
  let hasOfficialCheck = false;
  let satisfiedCount = 0;

  for (const rule of rules) {
    let status: ConditionStatus = 'official_verification_required';
    let observedValue = 'Not verified';

    switch (rule.type) {
      case 'state_match': {
        const expected = String(rule.expectedValue ?? '').toLowerCase();
        if (!household.state.trim()) {
          status = 'more_information_required';
          observedValue = 'State not provided';
          missingInfo.push('Household state of residence');
        } else if (household.state.trim().toLowerCase() === expected) {
          status = 'satisfied';
          observedValue = household.state;
        } else {
          status = 'not_satisfied';
          observedValue = `${household.state} (scheme requires ${rule.expectedValue})`;
        }
        break;
      }

      case 'max_annual_income': {
        const limit = Number(rule.expectedValue ?? 0);
        if (household.annualIncomeInr === null || household.annualIncomeInr === undefined) {
          status = 'more_information_required';
          observedValue = 'Annual income not provided';
          missingInfo.push('Annual household income');
        } else if (household.annualIncomeInr <= limit) {
          status = 'satisfied';
          observedValue = `₹${household.annualIncomeInr.toLocaleString('en-IN')} / year (limit ₹${limit.toLocaleString('en-IN')})`;
        } else {
          status = 'not_satisfied';
          observedValue = `₹${household.annualIncomeInr.toLocaleString('en-IN')} / year (exceeds ₹${limit.toLocaleString('en-IN')})`;
        }
        break;
      }

      case 'member_is_student': {
        const studentMembers = members.filter((m) => m.isStudent);
        if (members.length === 0) {
          status = 'more_information_required';
          observedValue = 'No household members added';
          missingInfo.push('Household member education details');
        } else if (studentMembers.length > 0) {
          status = 'satisfied';
          const names = studentMembers.map((m) => `${m.nameLabel} (${m.educationLevel || 'Student'})`);
          observedValue = names.join(', ');
          // Prefer post-matric students if present
          const postMatric = studentMembers.find((m) => {
            const ed = m.educationLevel.toLowerCase();
            return (
              (m.age ?? 0) >= 16 ||
              ed.includes('eng') ||
              ed.includes('b.tech') ||
              ed.includes('degree') ||
              ed.includes('inter') ||
              ed.includes('diploma') ||
              ed.includes('pg')
            );
          });
          matchedMemberLabel = (postMatric ?? studentMembers[0]).nameLabel;
        } else {
          status = 'not_satisfied';
          observedValue = 'No enrolled student listed in household';
        }
        break;
      }

      case 'member_is_farmer': {
        const farmerMembers = members.filter((m) => m.isFarmer);
        if (members.length === 0) {
          status = 'more_information_required';
          observedValue = 'No household members added';
          missingInfo.push('Occupation of adult household members');
        } else if (farmerMembers.length > 0) {
          status = 'satisfied';
          observedValue = farmerMembers.map((m) => m.nameLabel).join(', ');
          matchedMemberLabel = farmerMembers[0].nameLabel;
        } else {
          status = 'not_satisfied';
          observedValue = 'No farmer listed in household';
        }
        break;
      }

      case 'member_min_age': {
        const minAge = Number(rule.expectedValue ?? 60);
        if (members.length === 0 || members.every((m) => m.age === null)) {
          status = 'more_information_required';
          observedValue = 'Member ages not provided';
          missingInfo.push('Ages of household members');
        } else {
          const matching = members.filter((m) => (m.age ?? -1) >= minAge);
          if (matching.length > 0) {
            status = 'satisfied';
            observedValue = matching.map((m) => `${m.nameLabel} (${m.age} yrs)`).join(', ');
            matchedMemberLabel = matching[0].nameLabel;
          } else {
            status = 'not_satisfied';
            observedValue = `No member aged ${minAge}+ listed`;
          }
        }
        break;
      }

      case 'member_is_widow': {
        const confirmedWidows = members.filter((m) => m.isWidow === true);
        const unknownWidowStatus = members.filter((m) => m.isWidow === null && m.gender === 'female');
        if (confirmedWidows.length > 0) {
          status = 'satisfied';
          observedValue = confirmedWidows.map((m) => m.nameLabel).join(', ');
          matchedMemberLabel = confirmedWidows[0].nameLabel;
        } else if (unknownWidowStatus.length > 0) {
          status = 'more_information_required';
          observedValue = `Not provided for ${unknownWidowStatus.map((m) => m.nameLabel).join(', ')}`;
          missingInfo.push('Marital / widow status (optional, required only for widow pension check)');
        } else {
          status = 'not_satisfied';
          observedValue = 'No member marked as widow';
        }
        break;
      }

      case 'member_has_disability': {
        const disabled = members.filter((m) => m.hasDisability === true);
        const unknown = members.filter((m) => m.hasDisability === null);
        if (disabled.length > 0) {
          status = 'satisfied';
          observedValue = disabled.map((m) => m.nameLabel).join(', ');
          matchedMemberLabel = disabled[0].nameLabel;
        } else if (unknown.length > 0) {
          status = 'more_information_required';
          observedValue = 'Optional disability info not provided';
          missingInfo.push('Certified disability status (optional)');
        } else {
          status = 'not_satisfied';
          observedValue = 'No member marked as having a disability';
        }
        break;
      }

      case 'member_disability_min_percent': {
        const minPct = Number(rule.expectedValue ?? 40);
        const disabled = members.filter((m) => m.hasDisability === true);
        if (disabled.length === 0) {
          status = 'not_satisfied';
          observedValue = 'No eligible member listed';
        } else {
          const matched = disabled.find((m) => (m.disabilityPercent ?? -1) >= minPct);
          if (matched) {
            status = 'satisfied';
            observedValue = `${matched.nameLabel} (${matched.disabilityPercent}%)`;
          } else if (disabled.some((m) => m.disabilityPercent === null)) {
            status = 'more_information_required';
            observedValue = 'Disability percentage not provided';
            missingInfo.push('SADAREM certified disability percentage');
          } else {
            status = 'not_satisfied';
            observedValue = `Below ${minPct}% threshold`;
          }
        }
        break;
      }

      case 'member_pregnant_or_lactating': {
        const matched = members.filter((m) => m.isPregnantOrLactating === true);
        const unknown = members.filter(
          (m) =>
            m.isPregnantOrLactating === null &&
            m.gender === 'female' &&
            (m.age ?? 0) >= 18 &&
            (m.age ?? 100) <= 50,
        );
        if (matched.length > 0) {
          status = 'satisfied';
          observedValue = matched.map((m) => m.nameLabel).join(', ');
          matchedMemberLabel = matched[0].nameLabel;
        } else if (unknown.length > 0) {
          status = 'more_information_required';
          observedValue = 'Not provided';
          missingInfo.push('Pregnancy / lactating mother status (optional)');
        } else {
          status = 'not_satisfied';
          observedValue = 'No pregnant or lactating mother listed';
        }
        break;
      }

      case 'member_social_category_check': {
        const allowed = Array.isArray(rule.expectedValue) ? rule.expectedValue : [];
        const disclosedStudents = members.filter(
          (m) => m.isStudent && KNOWN_DISCLOSED(m.socialCategory),
        );
        if (disclosedStudents.length === 0) {
          status = 'more_information_required';
          observedValue = 'Optional category not disclosed';
          missingInfo.push('Social category (optional — only needed for category-specific quota verification)');
        } else {
          const match = disclosedStudents.find((m) =>
            allowed.map((a) => a.toLowerCase()).includes(m.socialCategory.toLowerCase()),
          );
          if (match) {
            status = 'satisfied';
            observedValue = `${match.nameLabel}: ${match.socialCategory}`;
          } else {
            status = 'official_verification_required';
            observedValue = `Verify current quota rules for ${disclosedStudents[0].socialCategory}`;
          }
        }
        break;
      }

      case 'member_religion_check': {
        const disclosedStudents = members.filter(
          (m) => m.isStudent && KNOWN_DISCLOSED(m.religion),
        );
        if (disclosedStudents.length === 0) {
          status = 'more_information_required';
          observedValue = 'Optional religion not disclosed';
          missingInfo.push('Minority community status (optional — you may keep this undisclosed)');
        } else {
          const minority = disclosedStudents.find(
            (m) => !['hindu', 'none'].includes(m.religion.trim().toLowerCase()),
          );
          if (minority) {
            status = 'satisfied';
            observedValue = `${minority.nameLabel}: ${minority.religion}`;
          } else {
            status = 'not_satisfied';
            observedValue = `Declared religion (${disclosedStudents[0].religion}) is outside notified minority scope`;
          }
        }
        break;
      }

      case 'official_verification_note':
      default: {
        status = 'official_verification_required';
        observedValue = 'Must be verified on official portal / department';
        break;
      }
    }

    if (status === 'satisfied') satisfiedCount += 1;
    if (status === 'not_satisfied') hasNotSatisfied = true;
    if (status === 'more_information_required') hasMoreInfo = true;
    if (status === 'official_verification_required') hasOfficialCheck = true;

    conditions.push({
      ruleId: rule.id,
      label: rule.label,
      status,
      explanation: rule.explanation,
      observedValue,
      sourceLabel: rule.sourceLabel,
    });
  }

  let overallStatus: ConditionStatus = 'official_verification_required';
  if (hasNotSatisfied) {
    overallStatus = 'not_satisfied';
  } else if (hasMoreInfo) {
    overallStatus = 'more_information_required';
  } else if (hasOfficialCheck) {
    overallStatus = 'official_verification_required';
  } else {
    overallStatus = 'satisfied';
  }

  const total = Math.max(rules.length, 1);
  const relevanceScore = Math.round(
    ((satisfiedCount + (hasMoreInfo && !hasNotSatisfied ? 0.4 : 0)) / total) * 100,
  );

  let relevanceReason = '';
  if (overallStatus === 'satisfied') {
    relevanceReason = `Matches all checked household conditions for ${matchedMemberLabel}. Final approval requires official verification.`;
  } else if (overallStatus === 'official_verification_required') {
    relevanceReason = `Core household profile aligns for ${matchedMemberLabel}. Remaining criteria require verification on the official portal.`;
  } else if (overallStatus === 'more_information_required') {
    relevanceReason = `Potentially relevant for ${matchedMemberLabel} — add ${missingInfo.length} missing detail${missingInfo.length === 1 ? '' : 's'} to refine this check.`;
  } else {
    const failed = conditions.find((c) => c.status === 'not_satisfied');
    relevanceReason = failed
      ? `Currently not matched for ${schemeName}: ${failed.label} (${failed.observedValue}).`
      : `Does not match the current household profile.`;
  }

  return {
    overallStatus,
    matchedMemberLabel,
    relevanceScore,
    conditions,
    missingInfo: Array.from(new Set(missingInfo)),
    relevanceReason,
  };
}
