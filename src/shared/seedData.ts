export interface EligibilityRuleDefinition {
  id: string;
  label: string;
  type:
    | 'state_match'
    | 'max_annual_income'
    | 'member_is_student'
    | 'member_education_keyword'
    | 'member_is_farmer'
    | 'member_min_age'
    | 'member_is_widow'
    | 'member_has_disability'
    | 'member_disability_min_percent'
    | 'member_pregnant_or_lactating'
    | 'member_social_category_check'
    | 'member_religion_check'
    | 'official_verification_note';
  expectedValue?: string | number | string[];
  explanation: string;
  sourceLabel: string;
}

export interface SchemeDocumentDefinition {
  name: string;
  required: boolean;
  purpose: string;
  verificationNote?: string;
}

export interface SeedScheme {
  slug: string;
  name: string;
  department: string;
  category:
    | 'Education'
    | 'Scholarships'
    | 'Agriculture'
    | 'Social security'
    | 'Pension'
    | 'Disability assistance'
    | 'Women and child welfare';
  level: 'central' | 'state';
  stateScope: string;
  description: string;
  purpose: string;
  benefitsSummary: string;
  benefitAmountNote: string;
  eligibilityRulesJson: EligibilityRuleDefinition[];
  documentsJson: SchemeDocumentDefinition[];
  applicationStepsJson: string[];
  whereToApply: string;
  officialSourceUrl: string;
  applicationPortalUrl: string;
  sourceVerificationStatus: string;
  lastVerifiedDate: string;
  imageKey: 'education' | 'agriculture' | 'welfare';
}

export const SEED_SCHEMES: SeedScheme[] = [
  {
    slug: 'ap-post-matric-scholarship',
    name: 'Andhra Pradesh Post-Matric Scholarship (RTF/MTF)',
    department: 'Social Welfare & Higher Education, Government of Andhra Pradesh',
    category: 'Scholarships',
    level: 'state',
    stateScope: 'Andhra Pradesh',
    description:
      'State fee reimbursement (RTF) and maintenance fee (MTF) support administered through the Jnanabhumi portal for eligible post-matric students studying in recognised institutions in Andhra Pradesh.',
    purpose: 'Help eligible students continue intermediate, degree, diploma, engineering, and postgraduate education without tuition burden.',
    benefitsSummary:
      'Reimbursement of Tuition Fee (RTF) and Maintenance Fee (MTF) subject to official category, attendance, and income rules.',
    benefitAmountNote: 'Exact amounts depend on course group, hostel/day-scholar status, and annual Government Orders. Official verification required.',
    eligibilityRulesJson: [
      {
        id: 'state',
        label: 'State residency',
        type: 'state_match',
        expectedValue: 'Andhra Pradesh',
        explanation: 'Applicant must be a permanent resident/domicile of Andhra Pradesh.',
        sourceLabel: 'Jnanabhumi AP Portal',
      },
      {
        id: 'student',
        label: 'Enrolled post-matric student',
        type: 'member_is_student',
        explanation: 'A household member must be enrolled in a post-matric course (Class 11/12, diploma, degree, engineering, or PG).',
        sourceLabel: 'Jnanabhumi AP Portal',
      },
      {
        id: 'income',
        label: 'Annual household income limit',
        type: 'max_annual_income',
        expectedValue: 250000,
        explanation: 'Annual family income generally must not exceed ₹2,50,000 (verify category-specific thresholds on Jnanabhumi).',
        sourceLabel: 'AP Social Welfare Department',
      },
      {
        id: 'institution',
        label: 'Institution recognition & attendance',
        type: 'official_verification_note',
        explanation: 'Enrolled college must be recognised on Jnanabhumi and student must maintain required attendance (commonly 75%).',
        sourceLabel: 'Jnanabhumi AP Portal',
      },
    ],
    documentsJson: [
      { name: 'Integrated Community / Caste Certificate (if applicable)', required: false, purpose: 'Verify category eligibility where required by scheme rules.' },
      { name: 'Income Certificate / White Ration Card', required: true, purpose: 'Confirm household annual income is within the notified limit.' },
      { name: 'Aadhaar-linked identity record (do not upload in demo)', required: true, purpose: 'Identity and bank-seeding verification on the official portal.', verificationNote: 'Verify directly on Jnanabhumi during application.' },
      { name: 'College admission / Bonafide Certificate', required: true, purpose: 'Confirm enrolment in a recognised post-matric course.' },
      { name: 'SSC (Class 10) marks memo', required: true, purpose: 'Academic qualification proof.' },
      { name: 'Active bank passbook (student / mother joint as notified)', required: true, purpose: 'Direct benefit transfer verification.' },
    ],
    applicationStepsJson: [
      'Confirm that the student is enrolled in a recognised post-matric institution registered on Jnanabhumi.',
      'Check household income certificate validity at your Village / Ward Secretariat (Grama / Ward Sachivalayam).',
      'Visit the official Jnanabhumi portal (https://jnanabhumi.ap.gov.in/) or approach the college scholarship desk.',
      'Submit academic details, course details, and required certificates through biometric / e-KYC verification.',
      'Track verification status from the college principal and district welfare officer on Jnanabhumi.',
    ],
    whereToApply: 'Jnanabhumi Portal (online) and your college scholarship desk / Grama or Ward Sachivalayam.',
    officialSourceUrl: 'https://jnanabhumi.ap.gov.in/',
    applicationPortalUrl: 'https://jnanabhumi.ap.gov.in/',
    sourceVerificationStatus: 'Official portal verified · Confirm current academic-year circular',
    lastVerifiedDate: '2026-03-15',
    imageKey: 'education',
  },
  {
    slug: 'ambedkar-overseas-vidya-nidhi',
    name: 'Ambedkar Overseas Vidya Nidhi',
    department: 'Social Welfare Department, Government of Andhra Pradesh',
    category: 'Education',
    level: 'state',
    stateScope: 'Andhra Pradesh',
    description:
      'Financial assistance scheme to help eligible students from Andhra Pradesh pursue postgraduate and doctoral studies at recognised universities abroad.',
    purpose: 'Support higher education overseas for eligible talented students from economically weaker households.',
    benefitsSummary: 'Partial or full tuition and travel assistance for approved overseas PG/PhD programmes as per current AP Government Orders.',
    benefitAmountNote: 'Exact ceiling, university ranking list, and intake limits change by notification. Official source verification required.',
    eligibilityRulesJson: [
      {
        id: 'state',
        label: 'State residency',
        type: 'state_match',
        expectedValue: 'Andhra Pradesh',
        explanation: 'Applicant must belong to Andhra Pradesh.',
        sourceLabel: 'AP Social Welfare Department',
      },
      {
        id: 'student',
        label: 'Higher education applicant',
        type: 'member_is_student',
        explanation: 'Applicable to graduates applying for PG/PhD admission abroad.',
        sourceLabel: 'Jnanabhumi AP Portal',
      },
      {
        id: 'income',
        label: 'Household income ceiling',
        type: 'max_annual_income',
        expectedValue: 800000,
        explanation: 'Check the latest Government Order for current income ceiling (historically up to ₹8,00,000 for certain categories).',
        sourceLabel: 'Official verification required',
      },
      {
        id: 'category',
        label: 'Category eligibility (optional field)',
        type: 'member_social_category_check',
        expectedValue: ['SC', 'ST', 'BC', 'EBC'],
        explanation: 'Caste/community category is only needed if checking category-specific overseas scholarship quotas. You may leave it undisclosed.',
        sourceLabel: 'AP Social Welfare Department',
      },
      {
        id: 'admission',
        label: 'Valid foreign university offer & GRE/IELTS/TOEFL score',
        type: 'official_verification_note',
        explanation: 'Requires confirmed admission offer from a notified university and qualifying test scores.',
        sourceLabel: 'Jnanabhumi AP Portal',
      },
    ],
    documentsJson: [
      { name: 'Degree Certificate and marks memos', required: true, purpose: 'Verify minimum academic eligibility.' },
      { name: 'Overseas university offer letter', required: true, purpose: 'Confirm admission into an eligible programme.' },
      { name: 'English/aptitude test score (IELTS/TOEFL/GRE as notified)', required: true, purpose: 'Meet overseas admission requirement.' },
      { name: 'Income Certificate', required: true, purpose: 'Verify family annual income against current GO.' },
      { name: 'Community Certificate (if applying under reserved category)', required: false, purpose: 'Category verification only when required.' },
      { name: 'Valid Passport', required: true, purpose: 'Required for overseas travel and visa.' },
    ],
    applicationStepsJson: [
      'Confirm the current academic-year notification and eligible university list on Jnanabhumi.',
      'Secure an unconditional admission offer from a listed foreign university.',
      'Prepare degree certificates, income proof, passport, and test score reports.',
      'Submit the online application through Jnanabhumi within the notified window.',
      'Attend document scrutiny and selection committee verification as scheduled.',
    ],
    whereToApply: 'Jnanabhumi Portal (online) and State Social Welfare Office.',
    officialSourceUrl: 'https://jnanabhumi.ap.gov.in/',
    applicationPortalUrl: 'https://jnanabhumi.ap.gov.in/',
    sourceVerificationStatus: 'Portal verified · Specific current-year GO verification required',
    lastVerifiedDate: '2026-03-10',
    imageKey: 'education',
  },
  {
    slug: 'abdul-kalam-overseas-minorities',
    name: 'Dr. A.P.J. Abdul Kalam Overseas Education Scheme for Minorities',
    department: 'Minorities Welfare Department, Government of Andhra Pradesh',
    category: 'Education',
    level: 'state',
    stateScope: 'Andhra Pradesh',
    description:
      'Overseas education scholarship programme intended for eligible minority students from Andhra Pradesh pursuing higher studies abroad.',
    purpose: 'Expand global postgraduate and doctoral study opportunities for eligible minority students.',
    benefitsSummary: 'Tuition/grant assistance subject to current state Minorities Welfare Department notification.',
    benefitAmountNote: 'Verify current grant amount, country list, and application cycle directly with the AP Minorities Welfare Department.',
    eligibilityRulesJson: [
      {
        id: 'state',
        label: 'State residency',
        type: 'state_match',
        expectedValue: 'Andhra Pradesh',
        explanation: 'Must be a native/resident of Andhra Pradesh.',
        sourceLabel: 'AP Minorities Welfare Department',
      },
      {
        id: 'student',
        label: 'Higher education student',
        type: 'member_is_student',
        explanation: 'Must hold a qualifying undergraduate degree and seek overseas PG/PhD study.',
        sourceLabel: 'Jnanabhumi AP Portal',
      },
      {
        id: 'religion',
        label: 'Minority community status (optional)',
        type: 'member_religion_check',
        explanation: 'This scheme applies to notified minority communities. Religion is optional here — you may choose "Prefer not to disclose".',
        sourceLabel: 'AP Minorities Welfare Department',
      },
      {
        id: 'income',
        label: 'Household income limit',
        type: 'max_annual_income',
        expectedValue: 600000,
        explanation: 'Verify current family income limit in the latest official Government Order.',
        sourceLabel: 'Official verification required',
      },
    ],
    documentsJson: [
      { name: 'Minority Community / Self-declaration Certificate', required: true, purpose: 'Verify eligibility under Minorities Welfare Department guidelines.' },
      { name: 'Income Certificate', required: true, purpose: 'Confirm annual household income.' },
      { name: 'Undergraduate degree and transcripts', required: true, purpose: 'Verify academic qualification.' },
      { name: 'Foreign university admission offer letter', required: true, purpose: 'Confirm overseas programme enrolment.' },
      { name: 'Passport & visa details (when available)', required: true, purpose: 'Required prior to grant disbursement.' },
    ],
    applicationStepsJson: [
      'Check whether applications are currently open on Jnanabhumi and AP Government welfare notices.',
      'Obtain required academic, income, and community certificates.',
      'Register and apply online through the official Jnanabhumi portal.',
      'Submit copies for verification by the District Minorities Welfare Officer.',
      'Await selection list publication before relying on grant disbursement.',
    ],
    whereToApply: 'Jnanabhumi Portal / AP Minorities Welfare Department.',
    officialSourceUrl: 'https://jnanabhumi.ap.gov.in/',
    applicationPortalUrl: 'https://jnanabhumi.ap.gov.in/',
    sourceVerificationStatus: 'Official source verification required for active cycle & GO',
    lastVerifiedDate: '2026-03-05',
    imageKey: 'education',
  },
  {
    slug: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    department: 'Ministry of Agriculture & Farmers Welfare, Government of India',
    category: 'Agriculture',
    level: 'central',
    stateScope: 'All India',
    description:
      'Central Sector scheme providing direct income support to eligible landholding farmer families across India to meet agricultural and household input needs.',
    purpose: 'Supplement financial needs of small and marginal/eligible landholding farmer families.',
    benefitsSummary: 'Income support of ₹6,000 per year transferred in three equal instalments of ₹2,000 directly to Aadhaar-seeded bank accounts (subject to active e-KYC and eligibility verification).',
    benefitAmountNote: '₹6,000/year in three instalments. Exclusion rules apply (e.g., income-tax payers, institutional landholders). Verify official status on pmkisan.gov.in.',
    eligibilityRulesJson: [
      {
        id: 'farmer',
        label: 'Farmer household member',
        type: 'member_is_farmer',
        explanation: 'At least one household member must be engaged in farming.',
        sourceLabel: 'pmkisan.gov.in',
      },
      {
        id: 'land',
        label: 'Cultivable landholding & exclusion check',
        type: 'official_verification_note',
        explanation: 'Family must hold cultivable land recorded in official land records and must not fall under PM-KISAN exclusion categories (such as income-tax payers or certain salaried posts).',
        sourceLabel: 'pmkisan.gov.in',
      },
      {
        id: 'ekyc',
        label: 'Mandatory e-KYC & bank Aadhaar seeding',
        type: 'official_verification_note',
        explanation: 'Beneficiaries must complete e-KYC via OTP, CSC biometric, or face authentication.',
        sourceLabel: 'pmkisan.gov.in',
      },
    ],
    documentsJson: [
      { name: 'Land ownership record (Pattadar Passbook / RoR / 1B)', required: true, purpose: 'Verify cultivable landholding in official records.' },
      { name: 'Aadhaar-linked identity record (do not upload in demo)', required: true, purpose: 'Required for mandatory PM-KISAN e-KYC.' },
      { name: 'Bank account details (NPCI / Aadhaar-seeded)', required: true, purpose: 'Direct benefit transfer of instalments.' },
      { name: 'Active mobile number', required: true, purpose: 'OTP-based e-KYC and instalment alerts.' },
    ],
    applicationStepsJson: [
      'Visit https://pmkisan.gov.in/ and review the official eligibility and exclusion criteria.',
      'Check if already registered using "Know Your Status" or register via "New Farmer Registration".',
      'Alternatively, visit your nearest Common Service Centre (CSC) or Grama Sachivalayam with land records.',
      'Complete e-KYC verification once registration is submitted.',
      'Confirm state/district verification status on the official portal.',
    ],
    whereToApply: 'https://pmkisan.gov.in/, Common Service Centres (CSCs), or state agriculture nodal officers.',
    officialSourceUrl: 'https://pmkisan.gov.in/',
    applicationPortalUrl: 'https://pmkisan.gov.in/',
    sourceVerificationStatus: 'Official portal verified',
    lastVerifiedDate: '2026-03-18',
    imageKey: 'agriculture',
  },
  {
    slug: 'pmfby',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    department: 'Ministry of Agriculture & Farmers Welfare, Government of India',
    category: 'Agriculture',
    level: 'central',
    stateScope: 'All India',
    description:
      'Government-supported crop insurance scheme protecting farmers against non-preventable natural crop risks from pre-sowing to post-harvest stages.',
    purpose: 'Stabilise farm income by providing insurance cover and financial support in the event of crop loss or damage.',
    benefitsSummary: 'Low farmer premium caps (typically 2% for Kharif, 1.5% for Rabi, 5% for annual commercial/horticultural crops) with balance subsidised by governments; exact AP enrolment depends on state notification.',
    benefitAmountNote: 'Verify whether your district, crop, and season are currently notified on pmfby.gov.in before applying.',
    eligibilityRulesJson: [
      {
        id: 'farmer',
        label: 'Cultivating farmer (owner or tenant)',
        type: 'member_is_farmer',
        explanation: 'Available to farmers (including notified sharecroppers/tenant farmers) growing notified crops in notified areas.',
        sourceLabel: 'pmfby.gov.in',
      },
      {
        id: 'notification',
        label: 'Notified crop, area, and seasonal cut-off date',
        type: 'official_verification_note',
        explanation: 'Enrolment is valid only for notified crops within the current Kharif/Rabi cut-off date in your district.',
        sourceLabel: 'pmfby.gov.in',
      },
    ],
    documentsJson: [
      { name: 'Land ownership record or tenancy agreement (as notified)', required: true, purpose: 'Verify cultivated area and crop location.' },
      { name: 'Sowing certificate / crop declaration', required: true, purpose: 'Confirm notified crop sown in the current season.' },
      { name: 'Bank passbook', required: true, purpose: 'Premium payment and claim payout.' },
      { name: 'Identity proof (do not enter real Aadhaar in demo)', required: true, purpose: 'Farmer verification during enrolment.' },
    ],
    applicationStepsJson: [
      'Check notified crops and cut-off dates for your district on https://pmfby.gov.in/.',
      'Calculate indicative premium using the portal Insurance Premium Calculator.',
      'Apply online at pmfby.gov.in, or through your bank branch / CSC / agriculture office.',
      'Save the policy receipt and keep track of crop-loss reporting timelines (usually within 72 hours of localized calamity).',
    ],
    whereToApply: 'https://pmfby.gov.in/, participating bank branches, CSCs, or state agriculture office.',
    officialSourceUrl: 'https://pmfby.gov.in/',
    applicationPortalUrl: 'https://pmfby.gov.in/',
    sourceVerificationStatus: 'Official portal verified · Confirm state/season notification',
    lastVerifiedDate: '2026-03-16',
    imageKey: 'agriculture',
  },
  {
    slug: 'kisan-credit-card',
    name: 'Kisan Credit Card (KCC)',
    department: 'Department of Financial Services & Ministry of Agriculture, Government of India',
    category: 'Agriculture',
    level: 'central',
    stateScope: 'All India',
    description:
      'Credit facility providing farmers with timely, affordable short-term credit for crop cultivation, post-harvest expenses, and allied activities like dairy and fisheries.',
    purpose: 'Reduce reliance on high-interest informal loans by offering regulated agricultural credit.',
    benefitsSummary: 'Revolving credit limit based on landholding and scale of finance, with interest subvention benefits subject to timely repayment and RBI/bank norms.',
    benefitAmountNote: 'Exact credit limit and interest rate depend on the lending bank, crop scale of finance, and repayment history. Official verification required.',
    eligibilityRulesJson: [
      {
        id: 'farmer',
        label: 'Farmer / allied agriculture worker',
        type: 'member_is_farmer',
        explanation: 'Open to individual/joint owner-cultivators, tenant farmers, SHGs, or allied activity producers.',
        sourceLabel: 'myscheme.gov.in',
      },
      {
        id: 'bank',
        label: 'Bank credit & land record verification',
        type: 'official_verification_note',
        explanation: 'Final sanction, collateral requirement, and credit limit are assessed by the lending bank.',
        sourceLabel: 'myscheme.gov.in',
      },
    ],
    documentsJson: [
      { name: 'Filled KCC application form (from bank/portal)', required: true, purpose: 'Formal credit request.' },
      { name: 'Identity and address proof', required: true, purpose: 'KYC compliance as required by RBI/bank.' },
      { name: 'Landholding / cropping pattern record', required: true, purpose: 'Calculate scale-of-finance credit limit.' },
      { name: 'Passport-size photographs', required: true, purpose: 'Bank account record.' },
    ],
    applicationStepsJson: [
      'Review KCC eligibility guidelines on https://www.myscheme.gov.in/.',
      'Contact your nearest commercial bank, Regional Rural Bank (RRB), cooperative bank, or Grama Sachivalayam helpdesk.',
      'Submit the KCC application along with land and cropping details.',
      'Complete bank field verification and review loan terms before signing.',
    ],
    whereToApply: 'Commercial banks, RRBs, Cooperative banks, or CSC/myScheme guidance.',
    officialSourceUrl: 'https://www.myscheme.gov.in/',
    applicationPortalUrl: 'https://www.myscheme.gov.in/',
    sourceVerificationStatus: 'Directory verified · Bank-specific application required',
    lastVerifiedDate: '2026-03-14',
    imageKey: 'agriculture',
  },
  {
    slug: 'ntr-bharosa-old-age-pension',
    name: 'NTR Bharosa Old Age Pension',
    department: 'Society for Elimination of Rural Poverty (SERP) / Social Welfare, Govt. of Andhra Pradesh',
    category: 'Pension',
    level: 'state',
    stateScope: 'Andhra Pradesh',
    description:
      'Monthly social security pension provided by the Government of Andhra Pradesh to eligible senior citizens from financially vulnerable households.',
    purpose: 'Ensure monthly financial dignity and basic livelihood support for elderly citizens.',
    benefitsSummary: 'Monthly pension disbursed directly/doorstep through Village and Ward Secretariats as per current AP Government Orders.',
    benefitAmountNote: 'Verify the latest monthly amount, age threshold, and asset/income criteria at your Grama/Ward Sachivalayam or official AP portal.',
    eligibilityRulesJson: [
      {
        id: 'state',
        label: 'Andhra Pradesh residency',
        type: 'state_match',
        expectedValue: 'Andhra Pradesh',
        explanation: 'Applicant must reside in Andhra Pradesh.',
        sourceLabel: 'socialwelfare.ap.gov.in',
      },
      {
        id: 'age',
        label: 'Senior citizen age threshold (60+ years)',
        type: 'member_min_age',
        expectedValue: 60,
        explanation: 'A household member must meet the minimum old-age pension age threshold (generally 60 years and above; verify special community rules).',
        sourceLabel: 'AP Government Social Security Guidelines',
      },
      {
        id: 'income',
        label: 'Household income & asset check',
        type: 'max_annual_income',
        expectedValue: 144000,
        explanation: 'Must satisfy current BPL / White Ration Card / monthly income and asset limits (check latest AP rural/urban limits).',
        sourceLabel: 'Official verification required',
      },
      {
        id: 'no_other',
        label: 'Not receiving conflicting government pension',
        type: 'official_verification_note',
        explanation: 'Applicant must not already receive another government pension or exceed notified land/vehicle/electricity limits.',
        sourceLabel: 'socialwelfare.ap.gov.in',
      },
    ],
    documentsJson: [
      { name: 'Age proof (Birth certificate / SSC / Voter ID / Aadhaar)', required: true, purpose: 'Verify minimum age eligibility.' },
      { name: 'White Ration Card / Rice Card / Income Certificate', required: true, purpose: 'Verify household economic eligibility.' },
      { name: 'Residence proof in Andhra Pradesh', required: true, purpose: 'Confirm local secretariat jurisdiction.' },
      { name: 'Bank / Post Office passbook (if applicable)', required: false, purpose: 'Used where digital payment is notified.' },
    ],
    applicationStepsJson: [
      'Gather age proof, household rice card / income proof, and local address proof.',
      'Visit your Grama or Ward Sachivalayam (Village/Ward Secretariat) to request the pension application form.',
      'Submit the application for verification by the Welfare & Education Assistant / Digital Assistant.',
      'Await sanction verification from the Mandal Parishad Development Officer (MPDO) / Municipal Commissioner.',
      'Check official AP welfare notices for current disbursement dates.',
    ],
    whereToApply: 'Grama / Ward Sachivalayam in Andhra Pradesh.',
    officialSourceUrl: 'https://socialwelfare.ap.gov.in/',
    applicationPortalUrl: 'https://ap.gov.in/',
    sourceVerificationStatus: 'Official department verified · Deep application link verification required',
    lastVerifiedDate: '2026-03-12',
    imageKey: 'welfare',
  },
  {
    slug: 'ntr-bharosa-widow-pension',
    name: 'NTR Bharosa Widow Pension',
    department: 'SERP / Social Welfare Department, Government of Andhra Pradesh',
    category: 'Social security',
    level: 'state',
    stateScope: 'Andhra Pradesh',
    description:
      'Monthly social security pension intended for eligible widows residing in Andhra Pradesh from economically vulnerable households.',
    purpose: 'Provide steady monthly financial support to women following the loss of a spouse.',
    benefitsSummary: 'Monthly financial assistance disbursed per current AP Government notification.',
    benefitAmountNote: 'Exact monthly benefit and current eligibility limits must be verified at your Grama/Ward Sachivalayam.',
    eligibilityRulesJson: [
      {
        id: 'state',
        label: 'Andhra Pradesh residency',
        type: 'state_match',
        expectedValue: 'Andhra Pradesh',
        explanation: 'Applicant must be a resident of Andhra Pradesh.',
        sourceLabel: 'socialwelfare.ap.gov.in',
      },
      {
        id: 'widow',
        label: 'Widow status',
        type: 'member_is_widow',
        explanation: 'Applicable to eligible widows with valid spouse death certificate verification.',
        sourceLabel: 'AP Social Security Guidelines',
      },
      {
        id: 'income',
        label: 'Household income criteria',
        type: 'max_annual_income',
        expectedValue: 144000,
        explanation: 'Must meet notified household income and asset limits.',
        sourceLabel: 'Official verification required',
      },
    ],
    documentsJson: [
      { name: 'Spouse Death Certificate', required: true, purpose: 'Verify widow pension eligibility.' },
      { name: 'Age & identity proof', required: true, purpose: 'Confirm applicant identity and age (18+ years).' },
      { name: 'Rice Card / Income Certificate', required: true, purpose: 'Verify household economic criteria.' },
      { name: 'Residence proof', required: true, purpose: 'Secretariat jurisdiction check.' },
    ],
    applicationStepsJson: [
      'Confirm you have the official Death Certificate (if not, apply via Meeseva / Grama Sachivalayam).',
      'Visit your Grama or Ward Sachivalayam with household income and identity documents.',
      'Request and submit the NTR Bharosa Widow Pension application.',
      'Follow up with the Welfare Assistant for field verification and MPDO/Municipal approval.',
    ],
    whereToApply: 'Grama / Ward Sachivalayam in Andhra Pradesh.',
    officialSourceUrl: 'https://socialwelfare.ap.gov.in/',
    applicationPortalUrl: 'https://ap.gov.in/',
    sourceVerificationStatus: 'Official department verified · Deep application link verification required',
    lastVerifiedDate: '2026-03-12',
    imageKey: 'welfare',
  },
  {
    slug: 'ntr-bharosa-disability-pension',
    name: 'NTR Bharosa Disability Pension',
    department: 'SERP / Department for Welfare of Differently Abled, Govt. of Andhra Pradesh',
    category: 'Disability assistance',
    level: 'state',
    stateScope: 'Andhra Pradesh',
    description:
      'Monthly financial support scheme for eligible persons with disabilities holding valid official disability certification (SADAREM) in Andhra Pradesh.',
    purpose: 'Support independent living, healthcare, and daily needs of eligible persons with disabilities.',
    benefitsSummary: 'Monthly pension tiered by official certified disability percentage and severity per AP Government Orders.',
    benefitAmountNote: 'Exact monthly pension tier depends on official SADAREM assessment. Official verification required.',
    eligibilityRulesJson: [
      {
        id: 'state',
        label: 'Andhra Pradesh residency',
        type: 'state_match',
        expectedValue: 'Andhra Pradesh',
        explanation: 'Applicant must reside in Andhra Pradesh.',
        sourceLabel: 'socialwelfare.ap.gov.in',
      },
      {
        id: 'disability',
        label: 'Person with disability',
        type: 'member_has_disability',
        explanation: 'Applies to household members with a certified disability (disclosure is completely optional).',
        sourceLabel: 'AP Social Security Guidelines',
      },
      {
        id: 'percent',
        label: 'Certified disability percentage (40%+)',
        type: 'member_disability_min_percent',
        expectedValue: 40,
        explanation: 'Generally requires 40% or greater disability certified by SADAREM / competent medical board.',
        sourceLabel: 'Official verification required',
      },
      {
        id: 'sadarem',
        label: 'Valid SADAREM certificate',
        type: 'official_verification_note',
        explanation: 'An official medical board certificate (SADAREM) is required before pension sanction.',
        sourceLabel: 'socialwelfare.ap.gov.in',
      },
    ],
    documentsJson: [
      { name: 'SADAREM Disability Certificate (showing % of disability)', required: true, purpose: 'Mandatory medical verification of disability.' },
      { name: 'Identity and age proof', required: true, purpose: 'Verify applicant identity.' },
      { name: 'Rice Card / Income Certificate', required: true, purpose: 'Confirm economic eligibility rules.' },
      { name: 'Residence proof', required: true, purpose: 'Confirm secretariat jurisdiction.' },
    ],
    applicationStepsJson: [
      'If not already certified, schedule a SADAREM assessment through Meeseva / Grama Sachivalayam.',
      'Collect the official SADAREM certificate showing disability percentage.',
      'Submit the pension application at your Grama or Ward Sachivalayam.',
      'Track field verification and sanction status through the secretariat welfare desk.',
    ],
    whereToApply: 'Grama / Ward Sachivalayam in Andhra Pradesh.',
    officialSourceUrl: 'https://socialwelfare.ap.gov.in/',
    applicationPortalUrl: 'https://ap.gov.in/',
    sourceVerificationStatus: 'Official department verified · Deep application link verification required',
    lastVerifiedDate: '2026-03-12',
    imageKey: 'welfare',
  },
  {
    slug: 'pmmvy',
    name: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    department: 'Ministry of Women and Child Development, Government of India',
    category: 'Women and child welfare',
    level: 'central',
    stateScope: 'All India',
    description:
      'Maternity benefit programme providing partial wage-loss compensation and health-seeking incentives to eligible pregnant women and lactating mothers.',
    purpose: 'Improve maternal nutrition, rest before/after delivery, and institutional health check-ups.',
    benefitsSummary: 'Cash benefit disbursed in instalments upon registration, antenatal check-up, and child birth/immunisation verification (e.g., ₹5,000 for first child; verify updated rules for second girl child).',
    benefitAmountNote: 'Verify current instalment schedule and eligibility for first/second child on official myScheme / WCD portal.',
    eligibilityRulesJson: [
      {
        id: 'maternity',
        label: 'Pregnant woman or lactating mother',
        type: 'member_pregnant_or_lactating',
        explanation: 'Applies to eligible pregnant women and lactating mothers (excluding regular central/state government employees and similar exclusions).',
        sourceLabel: 'myscheme.gov.in',
      },
      {
        id: 'health',
        label: 'MCP card & antenatal registration',
        type: 'official_verification_note',
        explanation: 'Registration must be completed with an Anganwadi Worker / ASHA / Health Facility using a Mother and Child Protection (MCP) card.',
        sourceLabel: 'myscheme.gov.in',
      },
    ],
    documentsJson: [
      { name: 'Mother and Child Protection (MCP) Card', required: true, purpose: 'Verify pregnancy registration, antenatal check-up, and immunisation.' },
      { name: 'Identity proof of beneficiary', required: true, purpose: 'Identity verification (do not enter real Aadhaar in demo).' },
      { name: 'Bank / Post Office account details (Aadhaar-seeded)', required: true, purpose: 'Direct benefit transfer.' },
      { name: 'Income/category document if applying under updated notified criteria', required: false, purpose: 'Required where current guidelines specify socioeconomic verification.' },
    ],
    applicationStepsJson: [
      'Register early pregnancy at the nearest Anganwadi Centre (AWC) or government health facility to receive the MCP card.',
      'Complete at least one antenatal check-up and verify required details.',
      'Ask the Anganwadi Worker / ASHA facilitator to assist with PMMVY registration or review guidance on https://www.myscheme.gov.in/.',
      'Update child birth registration and immunisation cycle records to qualify for subsequent instalments.',
    ],
    whereToApply: 'Nearest Anganwadi Centre (AWC) / Health Facility / official WCD PMMVY portal.',
    officialSourceUrl: 'https://www.myscheme.gov.in/',
    applicationPortalUrl: 'https://www.myscheme.gov.in/',
    sourceVerificationStatus: 'Directory verified · Confirm current local AWC submission flow',
    lastVerifiedDate: '2026-03-11',
    imageKey: 'welfare',
  },
];

export interface SeedDigitalService {
  slug: string;
  name: string;
  category: string;
  department: string;
  description: string;
  requiredInfoJson: string[];
  documentsJson: string[];
  stepsJson: string[];
  officialPortalUrl: string;
  verificationStatus: string;
  lastVerifiedDate: string;
}

export const SEED_DIGITAL_SERVICES: SeedDigitalService[] = [
  {
    slug: 'ap-income-certificate',
    name: 'Income Certificate',
    category: 'Certificates',
    department: 'Revenue Department, Government of Andhra Pradesh',
    description: 'Official certificate confirming annual household income, commonly required for scholarships, fee reimbursement, and welfare pensions.',
    requiredInfoJson: ['Full name of applicant and head of family', 'Household address and mandal/ward', 'Declared annual income from all sources', 'Purpose (scholarship / pension / other)'],
    documentsJson: ['Application form', 'Ration / Rice Card copy', 'Address / identity proof', 'Self-declaration of income or salary/crop statement'],
    stepsJson: ['Visit your nearest Grama / Ward Sachivalayam or Meeseva centre.', 'Submit the Income Certificate application with supporting documents.', 'Local revenue field enquiry verifies declared income.', 'Download the signed certificate once approved.'],
    officialPortalUrl: 'https://ap.gov.in/',
    verificationStatus: 'Official state portal verified',
    lastVerifiedDate: '2026-03-10',
  },
  {
    slug: 'ap-integrated-community-certificate',
    name: 'Integrated Caste / Community Certificate',
    category: 'Certificates',
    department: 'Revenue Department, Government of Andhra Pradesh',
    description: 'Permanent certificate verifying community category when required for reserved scholarships, admissions, or employment.',
    requiredInfoJson: ['Applicant name and family details', 'Residence history', 'Existing family certificate reference (if any)'],
    documentsJson: ['School study/SSC certificate', 'Existing family community proof (if available)', 'Address proof'],
    stepsJson: ['Apply at Grama / Ward Sachivalayam or Meeseva only if you need the certificate for an official scheme.', 'Submit supporting school/family records.', 'Track verification by the Tahsildar office.', 'Collect the digitally signed certificate.'],
    officialPortalUrl: 'https://ap.gov.in/',
    verificationStatus: 'Official state portal verified',
    lastVerifiedDate: '2026-03-10',
  },
  {
    slug: 'national-scholarship-portal',
    name: 'National Scholarship Portal (NSP) Guidance',
    category: 'Education',
    department: 'Ministry of Electronics & IT / Respective Central Ministries',
    description: 'Unified national portal for central sector pre-matric, post-matric, and merit-cum-means scholarships.',
    requiredInfoJson: ['Academic level & course', 'Institution AISHE/UDISE code', 'State of domicile', 'Bank account status'],
    documentsJson: ['Previous exam marksheet', 'Bonafide student certificate', 'Income certificate', 'Identity record'],
    stepsJson: ['Visit https://scholarships.gov.in/ and check active scheme windows.', 'Complete One-Time Registration (OTR) if required.', 'Match schemes relevant to your course and academic performance.', 'Submit and have your school/college nodal officer verify your application.'],
    officialPortalUrl: 'https://scholarships.gov.in/',
    verificationStatus: 'Official portal verified',
    lastVerifiedDate: '2026-03-15',
  },
  {
    slug: 'myscheme-national-directory',
    name: 'myScheme National Scheme Discovery Portal',
    category: 'Welfare services',
    department: 'Digital India / Ministry of Electronics & IT',
    description: 'Official Government of India platform indexing central and state schemes across sectors.',
    requiredInfoJson: ['State of residence', 'Age and occupation', 'Household category or need'],
    documentsJson: ['No documents needed to browse; scheme-specific documents listed on each page.'],
    stepsJson: ['Open https://www.myscheme.gov.in/.', 'Use the "Find Schemes For You" wizard to cross-check central schemes.', 'Verify exact official application links linked from each verified scheme page.'],
    officialPortalUrl: 'https://www.myscheme.gov.in/',
    verificationStatus: 'Official portal verified',
    lastVerifiedDate: '2026-03-18',
  },
  {
    slug: 'pmkisan-ekyc-status',
    name: 'PM-KISAN e-KYC & Status Check',
    category: 'Agriculture',
    department: 'Ministry of Agriculture & Farmers Welfare',
    description: 'Check instalment status, Aadhaar-seeding status, and complete mandatory e-KYC for PM-KISAN.',
    requiredInfoJson: ['PM-KISAN Registration Number or linked mobile number'],
    documentsJson: ['Active mobile linked to Aadhaar (for OTP e-KYC) or visit CSC for biometric e-KYC.'],
    stepsJson: ['Visit https://pmkisan.gov.in/.', 'Select "e-KYC" or "Know Your Status" under Farmers Corner.', 'Follow OTP verification steps without sharing OTP with anyone else.', 'If seeding is pending, visit your bank branch to enable DBT/NPCI mapping.'],
    officialPortalUrl: 'https://pmkisan.gov.in/',
    verificationStatus: 'Official portal verified',
    lastVerifiedDate: '2026-03-18',
  },
  {
    slug: 'sadarem-disability-certificate',
    name: 'SADAREM Disability Assessment & Certificate',
    category: 'Social security',
    department: 'SERP / Medical & Health Department, Govt. of Andhra Pradesh',
    description: 'Official medical assessment process in Andhra Pradesh for issuing disability certificates used for pensions and assistive benefits.',
    requiredInfoJson: ['Type of disability', 'Preferred district assessment hospital', 'Address and contact'],
    documentsJson: ['Identity proof', 'Previous medical reports (if available)', 'Passport-size photo'],
    stepsJson: ['Book an assessment slot at your Grama / Ward Sachivalayam or Meeseva.', 'Attend the scheduled medical board camp at the notified hospital.', 'Collect the official SADAREM certificate once assessment is uploaded.'],
    officialPortalUrl: 'https://socialwelfare.ap.gov.in/',
    verificationStatus: 'Official department verified · Slot portal check required',
    lastVerifiedDate: '2026-03-09',
  },
];

export const DEMO_HOUSEHOLD_PROFILE = {
  label: 'Demo Household (Fictional — Visakhapatnam)',
  isDemo: true,
  state: 'Andhra Pradesh',
  district: 'Visakhapatnam',
  ruralUrban: 'rural',
  annualIncomeInr: 120000,
  landOwnedAcres: '2.5',
  rationCardType: 'white_rice_card',
  housingType: 'own_pucca',
  members: [
    {
      relation: 'Father (Self)',
      nameLabel: 'Father (Demo)',
      age: 45,
      gender: 'male',
      occupation: 'Farmer',
      educationLevel: 'Secondary',
      isStudent: false,
      institutionType: 'not_provided',
      isFarmer: true,
      cultivatesLand: true,
      isWidow: false,
      hasDisability: false,
      disabilityPercent: null,
      socialCategory: 'prefer_not_to_disclose',
      religion: 'prefer_not_to_disclose',
      maritalStatus: 'married',
      isPregnantOrLactating: false,
      annualIncomeInr: 80000,
      notes: 'Fictional demo member — cultivates paddy on family land.',
    },
    {
      relation: 'Mother',
      nameLabel: 'Mother (Demo)',
      age: 40,
      gender: 'female',
      occupation: 'Self-employed',
      educationLevel: 'Higher Secondary',
      isStudent: false,
      institutionType: 'not_provided',
      isFarmer: false,
      cultivatesLand: false,
      isWidow: false,
      hasDisability: false,
      disabilityPercent: null,
      socialCategory: 'prefer_not_to_disclose',
      religion: 'prefer_not_to_disclose',
      maritalStatus: 'married',
      isPregnantOrLactating: false,
      annualIncomeInr: 40000,
      notes: 'Fictional demo member — small tailoring and home enterprise.',
    },
    {
      relation: 'Daughter',
      nameLabel: 'Daughter (Demo)',
      age: 15,
      gender: 'female',
      occupation: 'Student',
      educationLevel: 'Class 10',
      isStudent: true,
      institutionType: 'government_school',
      isFarmer: false,
      cultivatesLand: false,
      isWidow: false,
      hasDisability: false,
      disabilityPercent: null,
      socialCategory: 'prefer_not_to_disclose',
      religion: 'prefer_not_to_disclose',
      maritalStatus: 'single',
      isPregnantOrLactating: false,
      annualIncomeInr: 0,
      notes: 'Fictional demo member — studying in Class 10.',
    },
    {
      relation: 'Son',
      nameLabel: 'Son (Demo)',
      age: 19,
      gender: 'male',
      occupation: 'Student',
      educationLevel: 'Engineering (B.Tech)',
      isStudent: true,
      institutionType: 'recognised_college',
      isFarmer: false,
      cultivatesLand: false,
      isWidow: false,
      hasDisability: false,
      disabilityPercent: null,
      socialCategory: 'prefer_not_to_disclose',
      religion: 'prefer_not_to_disclose',
      maritalStatus: 'single',
      isPregnantOrLactating: false,
      annualIncomeInr: 0,
      notes: 'Fictional demo member — undergraduate engineering student.',
    },
    {
      relation: 'Grandmother',
      nameLabel: 'Grandmother (Demo)',
      age: 65,
      gender: 'female',
      occupation: 'Senior Citizen / Dependent',
      educationLevel: 'Primary',
      isStudent: false,
      institutionType: 'not_provided',
      isFarmer: false,
      cultivatesLand: false,
      isWidow: null,
      hasDisability: false,
      disabilityPercent: null,
      socialCategory: 'prefer_not_to_disclose',
      religion: 'prefer_not_to_disclose',
      maritalStatus: 'not_provided',
      isPregnantOrLactating: false,
      annualIncomeInr: 0,
      notes: 'Fictional demo member — widow status left as not provided to show missing-info handling.',
    },
  ],
};
