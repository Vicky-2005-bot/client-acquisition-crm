interface DemoContent {
  theme: { primaryColor: string; secondaryColor: string }
  hero: { headline: string; subheadline: string }
  about: { heading: string; body: string }
  programs: { heading: string; items: { title: string; description: string }[] }
  admissions: { heading: string; body: string; ctaLabel: string }
  enquiry: { heading: string; body: string }
  events: { heading: string; items: { title: string; description: string }[] }
  testimonials: { heading: string; items: { quote: string; author: string }[] }
  faq: { heading: string; items: { question: string; answer: string }[] }
  contact: { heading: string; body: string }
}

export function EducationStandardTemplate({ institutionName, content }: { institutionName: string; content: DemoContent }) {
  const { theme } = content
  return (
    <div style={{ ['--primary' as string]: theme?.primaryColor || '#2563eb', ['--secondary' as string]: theme?.secondaryColor || '#1e3a8a' }}>
      <section className="px-6 py-20 text-center text-white" style={{ background: `linear-gradient(135deg, var(--primary), var(--secondary))` }}>
        <p className="text-sm uppercase tracking-wide opacity-80">{institutionName}</p>
        <h1 className="mx-auto mt-3 max-w-2xl text-4xl font-bold">{content.hero.headline}</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg opacity-90">{content.hero.subheadline}</p>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-14 text-center">
        <h2 className="text-2xl font-semibold text-slate-900">{content.about.heading}</h2>
        <p className="mt-3 text-slate-600">{content.about.body}</p>
      </section>

      <section className="bg-slate-50 px-6 py-14">
        <h2 className="text-center text-2xl font-semibold text-slate-900">{content.programs.heading}</h2>
        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {content.programs.items.map((item, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-14 text-center">
        <h2 className="text-2xl font-semibold text-slate-900">{content.admissions.heading}</h2>
        <p className="mt-3 text-slate-600">{content.admissions.body}</p>
        <button className="mt-5 rounded-md px-5 py-2.5 text-sm font-medium text-white" style={{ background: 'var(--primary)' }}>
          {content.admissions.ctaLabel}
        </button>
      </section>

      <section className="bg-slate-50 px-6 py-14 text-center">
        <h2 className="text-2xl font-semibold text-slate-900">{content.enquiry.heading}</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-600">{content.enquiry.body}</p>
        <div className="mx-auto mt-5 flex max-w-sm flex-col gap-2">
          <input placeholder="Your name" className="rounded-md border border-slate-300 px-3 py-2 text-sm" disabled />
          <input placeholder="Email" className="rounded-md border border-slate-300 px-3 py-2 text-sm" disabled />
          <button className="rounded-md px-4 py-2 text-sm font-medium text-white" style={{ background: 'var(--primary)' }} disabled>
            Submit Enquiry (concept)
          </button>
        </div>
      </section>

      {content.events.items.length > 0 && (
        <section className="mx-auto max-w-4xl px-6 py-14">
          <h2 className="text-center text-2xl font-semibold text-slate-900">{content.events.heading}</h2>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {content.events.items.map((item, i) => (
              <div key={i} className="rounded-lg border border-slate-200 p-4">
                <h3 className="font-medium text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {content.testimonials.items.length > 0 && (
        <section className="bg-slate-50 px-6 py-14">
          <h2 className="text-center text-2xl font-semibold text-slate-900">{content.testimonials.heading}</h2>
          <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3">
            {content.testimonials.items.map((t, i) => (
              <blockquote key={i} className="rounded-xl bg-white p-5 text-sm italic text-slate-600 shadow-sm">
                &ldquo;{t.quote}&rdquo;
                <footer className="mt-2 text-xs font-medium not-italic text-slate-400">— {t.author}</footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-3xl px-6 py-14">
        <h2 className="text-center text-2xl font-semibold text-slate-900">{content.faq.heading}</h2>
        <div className="mt-8 space-y-4">
          {content.faq.items.map((f, i) => (
            <div key={i} className="border-b border-slate-200 pb-4">
              <h3 className="font-medium text-slate-900">{f.question}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 py-14 text-center text-white" style={{ background: 'var(--secondary)' }}>
        <h2 className="text-2xl font-semibold">{content.contact.heading}</h2>
        <p className="mx-auto mt-3 max-w-xl opacity-90">{content.contact.body}</p>
      </section>
    </div>
  )
}
