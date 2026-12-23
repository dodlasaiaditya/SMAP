import { GoogleGenAI } from '@google/genai';
import { getLanguageByCode } from '../shared/languages.ts';

let sharedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

export interface ChatTurnInput {
  message: string;
  languageCode: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  householdSummary: string;
  schemesCatalog: Array<{
    slug: string;
    name: string;
    category: string;
    level: string;
    stateScope: string;
    department: string;
    description: string;
    benefitsSummary: string;
    benefitAmountNote: string;
    officialSourceUrl: string;
    sourceVerificationStatus: string;
    eligibilityRules: unknown;
    documents: unknown;
    applicationSteps: unknown;
  }>;
}

export interface ChatResponsePayload {
  reply: string;
  detectedIntent: string;
  referencedSchemeSlugs: string[];
  clarificationQuestions: string[];
  missingInformation: string[];
  suggestedNextStep: string;
  officialVerificationNote: string;
}

export async function runGroundedAssistant(input: ChatTurnInput): Promise<ChatResponsePayload> {
  const ai = getAiClient();
  const lang = getLanguageByCode(input.languageCode);

  const systemInstruction = [
    'You are BenefitBridge AI, a helpful, calm, respectful public-service guidance assistant helping citizens access verified government schemes.',
    `Respond strictly in ${lang.name} (${lang.nativeName}) unless the user explicitly asks for another language. Use simple, clear language suitable for citizens with low digital literacy.`,
    'GROUNDING RULES (MANDATORY):',
    '1. Rely ONLY on the verified scheme records and household profile provided below.',
    '2. NEVER invent government schemes, eligibility limits, benefit amounts, deadlines, documents, or URLs.',
    '3. If a fact, deep URL, exact current-year benefit amount, or deadline is not in the provided records, explicitly say that official verification is required.',
    '4. NEVER silently infer sensitive attributes such as caste, religion, or disability.',
    '5. Always remind the citizen that final eligibility is determined solely by the relevant government authority.',
    '6. Keep replies clear, concise, structured with simple paragraphs or numbered steps, and easy to read on mobile devices.',
  ].join('\n');

  const compactHistory = input.history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Citizen' : 'Assistant'}: ${h.text}`)
    .join('\n');

  const prompt = [
    `USER PREFERRED LANGUAGE: ${lang.name} (${lang.code})`,
    `CONFIRMED HOUSEHOLD CONTEXT:\n${input.householdSummary}`,
    `VERIFIED SCHEME KNOWLEDGE BASE (ONLY SOURCE OF FACTS):\n${JSON.stringify(input.schemesCatalog)}`,
    compactHistory ? `RECENT CONVERSATION:\n${compactHistory}` : '',
    `CURRENT CITIZEN MESSAGE:\n${input.message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string', description: 'Clear citizen-friendly answer in the preferred language.' },
          detectedIntent: {
            type: 'string',
            description: 'Short label like scheme_discovery, eligibility_explanation, document_guidance, application_steps, household_update, terminology_help, or general_query.',
          },
          referencedSchemeSlugs: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exact slugs from the provided verified scheme knowledge base that are relevant.',
          },
          clarificationQuestions: {
            type: 'array',
            items: { type: 'string' },
            description: 'Up to 3 helpful follow-up questions to refine eligibility checks.',
          },
          missingInformation: {
            type: 'array',
            items: { type: 'string' },
            description: 'Household facts missing that would clarify eligibility.',
          },
          suggestedNextStep: {
            type: 'string',
            description: 'Single clear next action for the citizen.',
          },
          officialVerificationNote: {
            type: 'string',
            description: 'Short reminder noting what must be verified on the official portal or office.',
          },
        },
        required: [
          'reply',
          'detectedIntent',
          'referencedSchemeSlugs',
          'clarificationQuestions',
          'missingInformation',
          'suggestedNextStep',
          'officialVerificationNote',
        ],
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('The AI assistant returned an empty response. Please try again.');
  }
  const parsed = JSON.parse(raw) as ChatResponsePayload;
  // Filter referenced slugs strictly against verified catalog to prevent hallucinated links
  const validSlugs = new Set(input.schemesCatalog.map((s) => s.slug));
  parsed.referencedSchemeSlugs = (parsed.referencedSchemeSlugs ?? []).filter((slug) =>
    validSlugs.has(slug),
  );
  return parsed;
}

export interface ExtractedHouseholdPayload {
  state: string | null;
  district: string | null;
  ruralUrban: 'rural' | 'urban' | 'not_provided';
  annualIncomeInr: number | null;
  landOwnedAcres: string | null;
  members: Array<{
    relation: string;
    nameLabel: string;
    age: number | null;
    gender: 'male' | 'female' | 'other' | 'not_provided';
    occupation: string;
    educationLevel: string;
    isStudent: boolean;
    isFarmer: boolean;
    isWidow: boolean | null;
    hasDisability: boolean | null;
    disabilityPercent: number | null;
    isPregnantOrLactating: boolean | null;
  }>;
  missingDetails: string[];
  clarificationQuestions: string[];
  extractionNote: string;
}

export async function extractHouseholdProfile(
  freeText: string,
  languageCode: string,
): Promise<ExtractedHouseholdPayload> {
  const ai = getAiClient();
  const lang = getLanguageByCode(languageCode);

  const systemInstruction = [
    'Extract structured household details strictly from what the citizen explicitly stated.',
    'NEVER infer or guess age, income, caste, religion, disability, widow status, or pregnancy if not explicitly stated.',
    'Set unknown numeric/boolean fields to null and unknown text fields to empty string or "not_provided".',
    `Write missingDetails, clarificationQuestions, and extractionNote in ${lang.name} (${lang.nativeName}).`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: `Citizen household description:\n"${freeText}"`,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          state: { type: ['string', 'null'] },
          district: { type: ['string', 'null'] },
          ruralUrban: { type: 'string', enum: ['rural', 'urban', 'not_provided'] },
          annualIncomeInr: { type: ['number', 'null'] },
          landOwnedAcres: { type: ['string', 'null'] },
          members: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                relation: { type: 'string' },
                nameLabel: { type: 'string' },
                age: { type: ['number', 'null'] },
                gender: { type: 'string', enum: ['male', 'female', 'other', 'not_provided'] },
                occupation: { type: 'string' },
                educationLevel: { type: 'string' },
                isStudent: { type: 'boolean' },
                isFarmer: { type: 'boolean' },
                isWidow: { type: ['boolean', 'null'] },
                hasDisability: { type: ['boolean', 'null'] },
                disabilityPercent: { type: ['number', 'null'] },
                isPregnantOrLactating: { type: ['boolean', 'null'] },
              },
              required: [
                'relation',
                'nameLabel',
                'age',
                'gender',
                'occupation',
                'educationLevel',
                'isStudent',
                'isFarmer',
                'isWidow',
                'hasDisability',
                'disabilityPercent',
                'isPregnantOrLactating',
              ],
            },
          },
          missingDetails: { type: 'array', items: { type: 'string' } },
          clarificationQuestions: { type: 'array', items: { type: 'string' } },
          extractionNote: { type: 'string' },
        },
        required: [
          'state',
          'district',
          'ruralUrban',
          'annualIncomeInr',
          'landOwnedAcres',
          'members',
          'missingDetails',
          'clarificationQuestions',
          'extractionNote',
        ],
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('Could not parse household details from the description.');
  }
  return JSON.parse(raw) as ExtractedHouseholdPayload;
}

export interface TranslatedSchemeSummary {
  slug: string;
  name: string;
  department: string;
  categoryLabel: string;
  description: string;
  sourceVerificationStatus: string;
}

export async function translateSchemeSummaries(
  items: Array<{
    slug: string;
    name: string;
    department: string;
    category: string;
    description: string;
    sourceVerificationStatus: string;
  }>,
  languageCode: string,
): Promise<TranslatedSchemeSummary[]> {
  if (items.length === 0) return [];
  const ai = getAiClient();
  const lang = getLanguageByCode(languageCode);

  const systemInstruction = [
    `Translate every text field in this government scheme list into natural, clear ${lang.name} (${lang.nativeName}).`,
    'Preserve official acronyms (like PM-KISAN, PMFBY, KCC, RTF/MTF, PMMVY) in parentheses or alongside the translated name when helpful for recognition.',
    'Keep every slug value EXACTLY unchanged.',
    'Do NOT invent facts, amounts, deadlines, or URLs. Translate strictly what is provided in simple language suitable for citizens.',
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: JSON.stringify(items),
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            slug: { type: 'string' },
            name: { type: 'string' },
            department: { type: 'string' },
            categoryLabel: { type: 'string' },
            description: { type: 'string' },
            sourceVerificationStatus: { type: 'string' },
          },
          required: [
            'slug',
            'name',
            'department',
            'categoryLabel',
            'description',
            'sourceVerificationStatus',
          ],
        },
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) throw new Error('Empty translation response for scheme list.');
  return JSON.parse(raw) as TranslatedSchemeSummary[];
}

export interface TranslatedFullScheme {
  name: string;
  department: string;
  categoryLabel: string;
  stateScopeLabel: string;
  description: string;
  purpose: string;
  benefitsSummary: string;
  benefitAmountNote: string;
  whereToApply: string;
  sourceVerificationStatus: string;
  eligibilityRules: Array<{
    id: string;
    label: string;
    explanation: string;
    sourceLabel: string;
  }>;
  documents: Array<{
    canonicalName: string;
    name: string;
    purpose: string;
    verificationNote: string;
  }>;
  applicationSteps: string[];
}

export async function translateFullScheme(
  scheme: {
    name: string;
    department: string;
    category: string;
    stateScope: string;
    description: string;
    purpose: string;
    benefitsSummary: string;
    benefitAmountNote: string;
    whereToApply: string;
    sourceVerificationStatus: string;
    eligibilityRules: Array<{ id: string; label: string; explanation: string; sourceLabel: string }>;
    documents: Array<{ name: string; purpose: string; verificationNote?: string }>;
    applicationSteps: string[];
  },
  languageCode: string,
): Promise<TranslatedFullScheme> {
  const ai = getAiClient();
  const lang = getLanguageByCode(languageCode);

  const systemInstruction = [
    `Translate this complete government scheme record, all eligibility conditions, all document checklist items, and all numbered application steps into clear, simple ${lang.name} (${lang.nativeName}).`,
    'CRITICAL PRESERVATION RULES:',
    '- Keep every eligibilityRules[i].id EXACTLY unchanged.',
    '- Keep every documents[i].canonicalName EXACTLY equal to the input document name (English key) so checklist saving continues working.',
    '- Keep all URLs (like https://pmkisan.gov.in/ or https://jnanabhumi.ap.gov.in/) EXACTLY unchanged inside applicationSteps.',
    '- Preserve key official acronyms (PM-KISAN, PMFBY, KCC, RTF/MTF, SADAREM, PMMVY, e-KYC, CSC) clearly alongside translated terms.',
    '- Do NOT invent amounts, deadlines, eligibility conditions, or links.',
  ].join('\n');

  const payload = {
    ...scheme,
    documents: scheme.documents.map((d) => ({
      canonicalName: d.name,
      name: d.name,
      purpose: d.purpose,
      verificationNote: d.verificationNote ?? '',
    })),
  };

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: JSON.stringify(payload),
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          department: { type: 'string' },
          categoryLabel: { type: 'string' },
          stateScopeLabel: { type: 'string' },
          description: { type: 'string' },
          purpose: { type: 'string' },
          benefitsSummary: { type: 'string' },
          benefitAmountNote: { type: 'string' },
          whereToApply: { type: 'string' },
          sourceVerificationStatus: { type: 'string' },
          eligibilityRules: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                explanation: { type: 'string' },
                sourceLabel: { type: 'string' },
              },
              required: ['id', 'label', 'explanation', 'sourceLabel'],
            },
          },
          documents: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                canonicalName: { type: 'string' },
                name: { type: 'string' },
                purpose: { type: 'string' },
                verificationNote: { type: 'string' },
              },
              required: ['canonicalName', 'name', 'purpose', 'verificationNote'],
            },
          },
          applicationSteps: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: [
          'name',
          'department',
          'categoryLabel',
          'stateScopeLabel',
          'description',
          'purpose',
          'benefitsSummary',
          'benefitAmountNote',
          'whereToApply',
          'sourceVerificationStatus',
          'eligibilityRules',
          'documents',
          'applicationSteps',
        ],
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) throw new Error('Empty translation response for scheme detail.');
  return JSON.parse(raw) as TranslatedFullScheme;
}

export interface TranslatedDigitalService {
  slug: string;
  name: string;
  categoryLabel: string;
  department: string;
  description: string;
  requiredInfo: string[];
  documents: string[];
  steps: string[];
  verificationStatus: string;
}

export async function translateServicesBatch(
  services: Array<{
    slug: string;
    name: string;
    category: string;
    department: string;
    description: string;
    requiredInfo: string[];
    documents: string[];
    steps: string[];
    verificationStatus: string;
  }>,
  languageCode: string,
): Promise<TranslatedDigitalService[]> {
  if (services.length === 0) return [];
  const ai = getAiClient();
  const lang = getLanguageByCode(languageCode);

  const systemInstruction = [
    `Translate all digital government service guides into clear, natural ${lang.name} (${lang.nativeName}).`,
    'Keep every slug EXACTLY unchanged and keep any https:// URLs inside steps unchanged.',
    'Preserve official names/acronyms (NSP, myScheme, PM-KISAN, e-KYC, SADAREM, Meeseva) clearly.',
    'Do NOT invent facts or steps.',
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: JSON.stringify(services),
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            slug: { type: 'string' },
            name: { type: 'string' },
            categoryLabel: { type: 'string' },
            department: { type: 'string' },
            description: { type: 'string' },
            requiredInfo: { type: 'array', items: { type: 'string' } },
            documents: { type: 'array', items: { type: 'string' } },
            steps: { type: 'array', items: { type: 'string' } },
            verificationStatus: { type: 'string' },
          },
          required: [
            'slug',
            'name',
            'categoryLabel',
            'department',
            'description',
            'requiredInfo',
            'documents',
            'steps',
            'verificationStatus',
          ],
        },
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) throw new Error('Empty translation response for digital services.');
  return JSON.parse(raw) as TranslatedDigitalService[];
}

export async function translateUiStringsBatch(
  texts: string[],
  languageCode: string,
): Promise<Record<string, string>> {
  if (texts.length === 0) return {};
  const ai = getAiClient();
  const lang = getLanguageByCode(languageCode);

  const numbered = texts.map((text, index) => ({ index, text }));

  const systemInstruction = [
    `Translate every UI text string in this JSON array into natural, clear, concise ${lang.name} (${lang.nativeName}) suitable for a public government-service web app.`,
    'Return one entry for EVERY input index with the exact same integer index.',
    'STRICT PRESERVATION RULES:',
    '- Keep brand name "BenefitBridge AI", official acronyms (PM-KISAN, PMFBY, KCC, RTF/MTF, SADAREM, PMMVY, APAAR, BHASHINI, DigiLocker, e-KYC, CSC, OTP, PDF, URL, API, AI, SC, ST, BC, EBC, OBC, BPL, APL, UTs, AP), URLs, emails, numbers, dates, and ₹ currency values accurate and recognizable.',
    '- Keep translations concise so buttons, navigation links, table headers, and form labels fit cleanly.',
    '- Do NOT add extra explanations or commentary. Return only the translated text for each index.',
    '- If a string is purely a technical identifier or proper brand name with nothing to translate, return it unchanged.',
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: JSON.stringify(numbered),
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            index: { type: 'integer' },
            translated: { type: 'string' },
          },
          required: ['index', 'translated'],
        },
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) throw new Error('Empty UI translation response.');
  const items = JSON.parse(raw) as Array<{ index: number; translated: string }>;
  const map: Record<string, string> = {};
  for (const item of items) {
    const source = texts[item.index];
    if (typeof source === 'string' && typeof item.translated === 'string' && item.translated.trim()) {
      map[source] = item.translated.trim();
    }
  }
  return map;
}


