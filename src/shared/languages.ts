export interface LanguageCapability {
  code: string;
  name: string;
  nativeName: string;
  script: string;
  bhashiniCatalogue: boolean;
  uiTranslated: boolean;
  aiTextSupported: boolean;
  browserSttCode: string | null;
  browserTtsSupported: boolean;
}

/**
 * Full BHASHINI Eighth-Schedule Indian Language Catalogue (22 scheduled languages + English).
 * Speech capabilities are marked conservatively and never assumed universally available.
 */
export const LANGUAGE_REGISTRY: LanguageCapability[] = [
  { code: 'en', name: 'English', nativeName: 'English', script: 'Latin', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'en-IN', browserTtsSupported: true },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'te-IN', browserTtsSupported: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'hi-IN', browserTtsSupported: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'ta-IN', browserTtsSupported: true },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'kn-IN', browserTtsSupported: true },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'ml-IN', browserTtsSupported: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', script: 'Bengali', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'bn-IN', browserTtsSupported: true },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'mr-IN', browserTtsSupported: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'gu-IN', browserTtsSupported: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'pa-IN', browserTtsSupported: true },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', script: 'Bengali-Assamese', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', script: 'Perso-Arabic', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'ur-IN', browserTtsSupported: false },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', script: 'Ol Chiki', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', script: 'Perso-Arabic', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: 'ne-NP', browserTtsSupported: false },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', script: 'Perso-Arabic', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'mni', name: 'Manipuri (Meitei)', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', script: 'Meitei Mayek', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', script: 'Devanagari', bhashiniCatalogue: true, uiTranslated: true, aiTextSupported: true, browserSttCode: null, browserTtsSupported: false },
];

export function getLanguageByCode(code: string): LanguageCapability {
  return LANGUAGE_REGISTRY.find((l) => l.code === code) ?? LANGUAGE_REGISTRY[0];
}

export interface UiStrings {
  tagline: string;
  dashboard: string;
  profile: string;
  assistant: string;
  schemes: string;
  services: string;
  feedback: string;
  settings: string;
  admin: string;
  architecture: string;
  signIn: string;
  signOut: string;
  getStarted: string;
  welcomeBack: string;
  discoverSchemes: string;
  askAssistant: string;
  householdProfile: string;
  documentReadiness: string;
  actionPlan: string;
  officialDisclaimer: string;
  purposeTitle: string;
  benefitsSummaryTitle: string;
  eligibilityTitle: string;
  documentsChecklistTitle: string;
  howToApplyTitle: string;
  whereToApplyLabel: string;
  officialSourcesTitle: string;
  openOfficialSource: string;
  openApplicationPortal: string;
  openDetails: string;
  statusSatisfied: string;
  statusNotSatisfied: string;
  statusMoreInfo: string;
  statusOfficialCheck: string;
  docAvailable: string;
  docMissing: string;
  docRequired: string;
  docNeedsVerification: string;
  docNotApplicable: string;
  requiredDocsLabel: string;
  stepsLabel: string;
  allCategories: string;
  searchPlaceholder: string;
  searchButton: string;
  translatingLabel: string;
  translationFallbackNotice: string;
}

const EN_STRINGS: UiStrings = {
  tagline: 'Government benefits should find citizens, not the other way around.',
  dashboard: 'Dashboard',
  profile: 'Household Profile',
  assistant: 'AI Assistant',
  schemes: 'Schemes',
  services: 'Digital Services',
  feedback: 'Feedback',
  settings: 'Settings',
  admin: 'Admin',
  architecture: 'Architecture',
  signIn: 'Sign in',
  signOut: 'Sign out',
  getStarted: 'Get started',
  welcomeBack: 'Welcome back',
  discoverSchemes: 'Discover schemes',
  askAssistant: 'Ask the AI assistant',
  householdProfile: 'Household profile',
  documentReadiness: 'Document readiness',
  actionPlan: 'My action plan',
  officialDisclaimer:
    'BenefitBridge AI provides guidance grounded in official public records. Final eligibility and benefit approval are always determined by the relevant government authority.',
  purposeTitle: 'Purpose',
  benefitsSummaryTitle: 'Benefits summary',
  eligibilityTitle: 'Eligibility assessment',
  documentsChecklistTitle: 'Document readiness checklist',
  howToApplyTitle: 'How to apply (guidance steps)',
  whereToApplyLabel: 'Where to apply',
  officialSourcesTitle: 'Original official government sources',
  openOfficialSource: 'Open official source',
  openApplicationPortal: 'Open application portal',
  openDetails: 'Open details',
  statusSatisfied: 'Satisfied',
  statusNotSatisfied: 'Not satisfied',
  statusMoreInfo: 'More information required',
  statusOfficialCheck: 'Official verification required',
  docAvailable: 'Available / Ready',
  docMissing: 'Missing',
  docRequired: 'Required to obtain',
  docNeedsVerification: 'Needs verification',
  docNotApplicable: 'Not applicable',
  requiredDocsLabel: 'Required documents',
  stepsLabel: 'Steps',
  allCategories: 'All categories',
  searchPlaceholder: 'Search by scheme name, department, or keyword…',
  searchButton: 'Search',
  translatingLabel: 'Translating schemes and application steps into',
  translationFallbackNotice:
    'Automatic translation is temporarily unavailable right now. Showing the verified English source text.',
};

const TE_STRINGS: UiStrings = {
  tagline: 'ప్రభుత్వ పథకాలు పౌరులను చేరాలి, పౌరులు పథకాల కోసం తిరగాల్సిన అవసరం ఉండకూడదు.',
  dashboard: 'డ్యాష్‌బోర్డ్',
  profile: 'కుటుంబ ప్రొఫైల్',
  assistant: 'AI సహాయకుడు',
  schemes: 'పథకాలు',
  services: 'డిజిటల్ సేవలు',
  feedback: 'అభిప్రాయం',
  settings: 'సెట్టింగ్‌లు',
  admin: 'అడ్మిన్',
  architecture: 'నిర్మాణం',
  signIn: 'సైన్ ఇన్',
  signOut: 'సైన్ అవుట్',
  getStarted: 'ప్రారంభించండి',
  welcomeBack: 'తిరిగి స్వాగతం',
  discoverSchemes: 'పథకాలను కనుగొనండి',
  askAssistant: 'AI సహాయకుడిని అడగండి',
  householdProfile: 'కుటుంబ ప్రొఫైల్',
  documentReadiness: 'పత్రాల సిద్ధత',
  actionPlan: 'నా కార్యాచరణ ప్రణాళిక',
  officialDisclaimer:
    'BenefitBridge AI అధికారిక ప్రభుత్వ సమాచారం ఆధారంగా మార్గదర్శకత్వం అందిస్తుంది. తుది అర్హతను సంబంధిత ప్రభుత్వ శాఖ మాత్రమే నిర్ణయిస్తుంది.',
  purposeTitle: 'ఉద్దేశ్యం',
  benefitsSummaryTitle: 'ప్రయోజనాల సారాంశం',
  eligibilityTitle: 'అర్హత పరిశీలన',
  documentsChecklistTitle: 'అవసరమైన పత్రాల జాబితా',
  howToApplyTitle: 'దరఖాస్తు విధానం (దశలవారీగా)',
  whereToApplyLabel: 'ఎక్కడ దరఖాస్తు చేయాలి',
  officialSourcesTitle: 'అధికారిక ప్రభుత్వ వెబ్‌సైట్లు',
  openOfficialSource: 'అధికారిక మూలాన్ని తెరవండి',
  openApplicationPortal: 'దరఖాస్తు పోర్టల్ తెరవండి',
  openDetails: 'వివరాలు చూడండి',
  statusSatisfied: 'అర్హత ఉంది',
  statusNotSatisfied: 'ప్రస్తుతం సరిపోలలేదు',
  statusMoreInfo: 'మరింత సమాచారం అవసరం',
  statusOfficialCheck: 'అధికారిక ధృవీకరణ అవసరం',
  docAvailable: 'అందుబాటులో ఉంది / సిద్ధం',
  docMissing: 'అందుబాటులో లేదు',
  docRequired: 'పొందాల్సిన పత్రం',
  docNeedsVerification: 'ధృవీకరణ అవసరం',
  docNotApplicable: 'వర్తించదు',
  requiredDocsLabel: 'అవసరమైన పత్రాలు',
  stepsLabel: 'దశలు',
  allCategories: 'అన్ని విభాగాలు',
  searchPlaceholder: 'పథకం పేరు లేదా శాఖ ద్వారా వెతకండి…',
  searchButton: 'వెతకండి',
  translatingLabel: 'పథకాలు మరియు దరఖాస్తు వివరాలను అనువదిస్తున్నాము:',
  translationFallbackNotice:
    'అనువాద సేవ తాత్కాలికంగా అందుబాటులో లేదు. అధికారిక ఆంగ్ల సమాచారం చూపబడుతోంది.',
};

const HI_STRINGS: UiStrings = {
  tagline: 'सरकारी लाभ नागरिकों तक पहुँचें, न कि नागरिकों को लाभ खोजने पड़ें।',
  dashboard: 'डैशबोर्ड',
  profile: 'परिवार प्रोफ़ाइल',
  assistant: 'AI सहायक',
  schemes: 'योजनाएँ',
  services: 'डिजिटल सेवाएँ',
  feedback: 'प्रतिक्रिया',
  settings: 'सेटिंग्स',
  admin: 'प्रशासक',
  architecture: 'आर्किटेक्चर',
  signIn: 'साइन इन',
  signOut: 'साइन आउट',
  getStarted: 'शुरू करें',
  welcomeBack: 'पुनः स्वागत है',
  discoverSchemes: 'योजनाएँ खोजें',
  askAssistant: 'AI सहायक से पूछें',
  householdProfile: 'परिवार प्रोफ़ाइल',
  documentReadiness: 'दस्तावेज़ तैयारी',
  actionPlan: 'मेरी कार्य योजना',
  officialDisclaimer:
    'BenefitBridge AI आधिकारिक सरकारी स्रोतों के आधार पर मार्गदर्शन प्रदान करता है। अंतिम पात्रता का निर्णय केवल संबंधित सरकारी विभाग द्वारा किया जाता है।',
  purposeTitle: 'उद्देश्य',
  benefitsSummaryTitle: 'लाभ का सारांश',
  eligibilityTitle: 'पात्रता जाँच',
  documentsChecklistTitle: 'आवश्यक दस्तावेज़ सूची',
  howToApplyTitle: 'आवेदन कैसे करें (चरण-दर-चरण)',
  whereToApplyLabel: 'कहाँ आवेदन करें',
  officialSourcesTitle: 'मूल आधिकारिक सरकारी स्रोत',
  openOfficialSource: 'आधिकारिक स्रोत खोलें',
  openApplicationPortal: 'आवेदन पोर्टल खोलें',
  openDetails: 'विवरण देखें',
  statusSatisfied: 'पूर्ण',
  statusNotSatisfied: 'वर्तमान में लागू नहीं',
  statusMoreInfo: 'अधिक जानकारी आवश्यक',
  statusOfficialCheck: 'आधिकारिक सत्यापन आवश्यक',
  docAvailable: 'उपलब्ध / तैयार',
  docMissing: 'उपलब्ध नहीं',
  docRequired: 'प्राप्त करना आवश्यक',
  docNeedsVerification: 'सत्यापन आवश्यक',
  docNotApplicable: 'लागू नहीं',
  requiredDocsLabel: 'आवश्यक दस्तावेज़',
  stepsLabel: 'चरण',
  allCategories: 'सभी श्रेणियाँ',
  searchPlaceholder: 'योजना का नाम या विभाग खोजें…',
  searchButton: 'खोजें',
  translatingLabel: 'योजनाओं और आवेदन विवरण का अनुवाद हो रहा है:',
  translationFallbackNotice:
    'अनुवाद सेवा अभी अस्थायी रूप से अनुपलब्ध है। सत्यापित अंग्रेज़ी स्रोत दिखाया जा रहा है।',
};

const TA_STRINGS: UiStrings = {
  tagline: 'அரசு நலத்திட்டங்கள் குடிமக்களைத் தேடிச் செல்ல வேண்டும்.',
  dashboard: 'முகப்பு',
  profile: 'குடும்ப விவரம்',
  assistant: 'AI உதவியாளர்',
  schemes: 'திட்டங்கள்',
  services: 'டிஜிட்டல் சேவைகள்',
  feedback: 'கருத்து',
  settings: 'அமைப்புகள்',
  admin: 'நிர்வாகம்',
  architecture: 'கட்டமைப்பு',
  signIn: 'உள்நுழைக',
  signOut: 'வெளியேறு',
  getStarted: 'தொடங்குங்கள்',
  welcomeBack: 'மீண்டும் வருக',
  discoverSchemes: 'திட்டங்களைக் கண்டறியவும்',
  askAssistant: 'AI உதவியாளரிடம் கேளுங்கள்',
  householdProfile: 'குடும்ப விவரம்',
  documentReadiness: 'ஆவணத் தயார்நிலை',
  actionPlan: 'எனது செயல் திட்டம்',
  officialDisclaimer:
    'BenefitBridge AI அதிகாரப்பூர்வ தகவல்களின் அடிப்படையில் வழிகாட்டுகிறது. இறுதித் தகுதியை சம்பந்தப்பட்ட அரசுத் துறையே தீர்மானிக்கும்.',
  purposeTitle: 'நோக்கம்',
  benefitsSummaryTitle: 'பயன்கள் சுருக்கம்',
  eligibilityTitle: 'தகுதி மதிப்பீடு',
  documentsChecklistTitle: 'தேவையான ஆவணங்கள் பட்டியல்',
  howToApplyTitle: 'விண்ணப்பிக்கும் முறை',
  whereToApplyLabel: 'விண்ணப்பிக்க வேண்டிய இடம்',
  officialSourcesTitle: 'அதிகாரப்பூர்வ அரசுத் தளங்கள்',
  openOfficialSource: 'அதிகாரப்பூர்வ தளத்தைத் திறக்கவும்',
  openApplicationPortal: 'விண்ணப்பப் போர்ட்டலைத் திறக்கவும்',
  openDetails: 'விவரங்களைப் பார்க்கவும்',
  statusSatisfied: 'பூர்த்தி செய்யப்பட்டது',
  statusNotSatisfied: 'தற்போது பொருந்தவில்லை',
  statusMoreInfo: 'மேலும் தகவல் தேவை',
  statusOfficialCheck: 'அதிகாரப்பூர்வ சரிபார்ப்பு தேவை',
  docAvailable: 'தயாராக உள்ளது',
  docMissing: 'இல்லை',
  docRequired: 'பெற வேண்டும்',
  docNeedsVerification: 'சரிபார்ப்பு தேவை',
  docNotApplicable: 'பொருந்தாது',
  requiredDocsLabel: 'தேவையான ஆவணங்கள்',
  stepsLabel: 'படிகள்',
  allCategories: 'அனைத்து வகைகளும்',
  searchPlaceholder: 'திட்டம் அல்லது துறையைத் தேடவும்…',
  searchButton: 'தேடு',
  translatingLabel: 'திட்டங்கள் மற்றும் விண்ணப்ப விவரங்கள் மொழிபெயர்க்கப்படுகின்றன:',
  translationFallbackNotice:
    'மொழிபெயர்ப்பு தற்காலிகமாக கிடைக்கவில்லை. அதிகாரப்பூர்வ ஆங்கில உரை காட்டப்படுகிறது.',
};

const KN_STRINGS: UiStrings = {
  tagline: 'ಸರ್ಕಾರಿ ಸೌಲಭ್ಯಗಳು ನಾಗರಿಕರನ್ನು ಹುಡುಕಿಕೊಂಡು ಬರಬೇಕು.',
  dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  profile: 'ಕುಟುಂಬ ವಿವರ',
  assistant: 'AI ಸಹಾಯಕ',
  schemes: 'ಯೋಜನೆಗಳು',
  services: 'ಡಿಜಿಟಲ್ ಸೇವೆಗಳು',
  feedback: 'ಪ್ರತಿಕ್ರಿಯೆ',
  settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  admin: 'ನಿರ್ವಾಹಕ',
  architecture: 'ವಿನ್ಯಾಸ',
  signIn: 'ಸೈನ್ ಇನ್',
  signOut: 'ಸೈನ್ ಔಟ್',
  getStarted: 'ಪ್ರಾರಂಭಿಸಿ',
  welcomeBack: 'ಮತ್ತೆ ಸ್ವಾಗತ',
  discoverSchemes: 'ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ',
  askAssistant: 'AI ಸಹಾಯಕರನ್ನು ಕೇಳಿ',
  householdProfile: 'ಕುಟುಂಬ ವಿವರ',
  documentReadiness: 'ದಾಖಲೆ ಸಿದ್ಧತೆ',
  actionPlan: 'ನನ್ನ ಕ್ರಿಯಾ ಯೋಜನೆ',
  officialDisclaimer:
    'BenefitBridge AI ಅಧಿಕೃತ ಸರ್ಕಾರಿ ದಾಖಲೆಗಳ ಆಧಾರದ ಮೇಲೆ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತದೆ. ಅಂತಿಮ ಅರ್ಹತೆಯನ್ನು ಸಂಬಂಧಿತ ಸರ್ಕಾರಿ ಇಲಾಖೆಯೇ ನಿರ್ಧರಿಸುತ್ತದೆ.',
  purposeTitle: 'ಉದ್ದೇಶ',
  benefitsSummaryTitle: 'ಪ್ರಯೋಜನಗಳ ಸಾರಾಂಶ',
  eligibilityTitle: 'ಅರ್ಹತೆ ಪರಿಶೀಲನೆ',
  documentsChecklistTitle: 'ದಾಖಲೆಗಳ ಪಟ್ಟಿ',
  howToApplyTitle: 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನ',
  whereToApplyLabel: 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಸ್ಥಳ',
  officialSourcesTitle: 'ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಮೂಲಗಳು',
  openOfficialSource: 'ಅಧಿಕೃತ ಮೂಲ ತೆರೆಯಿರಿ',
  openApplicationPortal: 'ಅರ್ಜಿ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ',
  openDetails: 'ವಿವರ ನೋಡಿ',
  statusSatisfied: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
  statusNotSatisfied: 'ಪ್ರಸ್ತುತ ಹೊಂದಾಣಿಕೆಯಿಲ್ಲ',
  statusMoreInfo: 'ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯ',
  statusOfficialCheck: 'ಅಧಿಕೃತ ಪರಿಶೀಲನೆ ಅಗತ್ಯ',
  docAvailable: 'ಲಭ್ಯವಿದೆ / ಸಿದ್ಧ',
  docMissing: 'ಲಭ್ಯವಿಲ್ಲ',
  docRequired: 'ಪಡೆಯಬೇಕಾಗಿದೆ',
  docNeedsVerification: 'ಪರಿಶೀಲನೆ ಅಗತ್ಯ',
  docNotApplicable: 'ಅನ್ವಯಿಸುವುದಿಲ್ಲ',
  requiredDocsLabel: 'ಅಗತ್ಯ ದಾಖಲೆಗಳು',
  stepsLabel: 'ಹಂತಗಳು',
  allCategories: 'ಎಲ್ಲಾ ವಿಭಾಗಗಳು',
  searchPlaceholder: 'ಯೋಜನೆ ಅಥವಾ ಇಲಾಖೆಯನ್ನು ಹುಡುಕಿ…',
  searchButton: 'ಹುಡುಕಿ',
  translatingLabel: 'ಯೋಜನೆಗಳು ಮತ್ತು ಅರ್ಜಿ ವಿವರಗಳನ್ನು ಅನುವಾದಿಸಲಾಗುತ್ತಿದೆ:',
  translationFallbackNotice:
    'ಅನುವಾದ ಸೇವೆ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ. ಅಧಿಕೃತ ಇಂಗ್ಲಿಷ್ ಪಠ್ಯವನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
};

export function getUiStrings(langCode: string): UiStrings {
  switch (langCode) {
    case 'te':
      return TE_STRINGS;
    case 'hi':
      return HI_STRINGS;
    case 'ta':
      return TA_STRINGS;
    case 'kn':
      return KN_STRINGS;
    default:
      return EN_STRINGS;
  }
}
