import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useApp } from '../context/AppContext.tsx';

export const WelcomePage: React.FC = () => {
  const { user, strings, lowBandwidthMode } = useApp();

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-teal-700">
                PS-INFRA-01 · Multilingual Public-Service Access
              </p>
              <h1
                className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Government benefits should find citizens, not the other way around.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Describe your family in plain words or voice. BenefitBridge AI checks verified
                government scheme rules condition by condition, lists the documents you need, and
                points you to the official portal.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-base font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors min-h-[48px] whitespace-nowrap"
                >
                  {user ? 'Open citizen dashboard' : strings.getStarted}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/schemes"
                  className="inline-flex items-center px-5 py-3.5 text-base font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors min-h-[48px] whitespace-nowrap"
                >
                  Browse 10 verified schemes
                </Link>
              </div>
              <p className="text-xs text-slate-500 max-w-lg">
                Guidance only — BenefitBridge AI never submits applications on your behalf and never
                asks for real Aadhaar or bank account numbers in demonstration profiles.
              </p>
            </div>

            <div className="lg:col-span-6">
              {!lowBandwidthMode ? (
                <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden bg-slate-200 border border-slate-200">
                  <img
                    src="/src/assets/images/hero_citizen_access_1797958500336.jpg"
                    alt="Multi-generational family speaking with a public-service facilitator at a community centre in Andhra Pradesh"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              ) : (
                <div className="h-full min-h-[260px] rounded-xl border border-slate-200 bg-slate-100 p-8 flex flex-col justify-center space-y-3">
                  <p className="text-sm font-semibold text-slate-900">Low-bandwidth view active</p>
                  <p className="text-sm text-slate-600">
                    Images are paused to save mobile data. All scheme discovery, AI guidance, and
                    eligibility checks work normally.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 4-Column Full-Width Capability Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-10 mt-10 border-t border-slate-200">
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">23</p>
              <p className="text-sm text-slate-600 mt-1">
                Indian languages in BHASHINI capability registry
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">10</p>
              <p className="text-sm text-slate-600 mt-1">
                Verified demonstration schemes across AP and India
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">6</p>
              <p className="text-sm text-slate-600 mt-1">
                Essential digital government service guides
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">100%</p>
              <p className="text-sm text-slate-600 mt-1">
                Rule-based eligibility checks backed by official sources
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Simple steps from family need to official portal
          </h2>
          <p className="text-slate-600 mt-2">
            Built for first-time digital users, community volunteers, and multi-generational
            households.
          </p>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          {[
            {
              step: '01. Choose language & consent',
              body: 'Pick your preferred language and decide exactly what household information you want saved.',
            },
            {
              step: '02. Describe your family',
              body: 'Type or speak in everyday words. Review every extracted detail before confirming your profile.',
            },
            {
              step: '03. Check clear conditions',
              body: 'See which conditions are satisfied, which need more information, and which require official verification.',
            },
            {
              step: '04. Prepare documents & apply',
              body: 'Track required certificates and follow numbered steps directly to official government portals.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <h3 className="text-base font-semibold text-slate-900">{item.step}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Focus Areas with Documentary Imagery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Priority welfare categories
            </h2>
            <p className="text-slate-600 mt-1">
              Every record includes department details, verification status, and official reference links.
            </p>
          </div>
          <Link to="/schemes" className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap">
            View full catalogue
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              title: 'Agriculture & Farmers',
              meta: 'PM-KISAN · PMFBY · Kisan Credit Card',
              body: 'Direct income support, crop insurance, and institutional agricultural credit guidance.',
              img: '/src/assets/images/scheme_agriculture_1797958500980.jpg',
              alt: 'Green rice paddy fields in coastal Andhra Pradesh during early morning light',
              to: '/schemes?category=Agriculture',
            },
            {
              title: 'Education & Scholarships',
              meta: 'Jnanabhumi RTF/MTF · Overseas Vidya Nidhi',
              body: 'Fee reimbursement, maintenance support, and overseas postgraduate scholarship checklists.',
              img: '/src/assets/images/scheme_education_1797958501824.jpg',
              alt: 'Students studying together at a sunlit library desk',
              to: '/schemes?category=Scholarships',
            },
            {
              title: 'Social Security & Family Welfare',
              meta: 'NTR Bharosa Pensions · PMMVY',
              body: 'Senior citizen, widow, disability pension guidance and maternal health benefit pathways.',
              img: '/src/assets/images/scheme_welfare_1797958501591.jpg',
              alt: 'Elderly grandmother and younger woman smiling on a sunlit veranda',
              to: '/schemes?category=Pension',
            },
          ].map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-blue-300 transition-colors"
            >
              {!lowBandwidthMode && (
                <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                  <img
                    src={card.img}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">{card.meta}</p>
                  <h3 className="text-lg font-semibold text-slate-900">{card.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{card.body}</p>
                </div>
                <span className="text-sm font-medium text-blue-700 group-hover:underline">
                  Explore schemes
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};
