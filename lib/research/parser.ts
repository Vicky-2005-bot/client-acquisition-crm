import * as cheerio from 'cheerio'

export interface ParsedObservation {
  category:
    | 'WEBSITE_UX'
    | 'MOBILE'
    | 'SEO'
    | 'CONTACT'
    | 'ADMISSIONS'
    | 'ENQUIRY'
    | 'APPOINTMENT'
    | 'EVENTS'
    | 'NEWS'
    | 'GALLERY'
    | 'TESTIMONIALS'
    | 'FAQ'
    | 'ACCESSIBILITY'
    | 'PERFORMANCE'
    | 'OTHER'
  key: string
  value: unknown
  source: 'VERIFIED' | 'UNVERIFIED'
  sourceReference?: string
  confidence?: number
  reasonUnverified?: string
}

const KEYWORD_SECTIONS: { key: string; category: ParsedObservation['category']; words: string[] }[] = [
  { key: 'has_enquiry_form', category: 'ENQUIRY', words: ['enquiry', 'inquiry', 'enquire', 'contact us', 'get in touch'] },
  { key: 'has_admissions_info', category: 'ADMISSIONS', words: ['admission', 'apply now', 'application form'] },
  { key: 'has_appointment_booking', category: 'APPOINTMENT', words: ['book an appointment', 'schedule a visit', 'book a tour', 'book a call'] },
  { key: 'has_events_section', category: 'EVENTS', words: ['events', 'upcoming events', 'calendar'] },
  { key: 'has_news_section', category: 'NEWS', words: ['news', 'announcements', 'blog'] },
  { key: 'has_gallery', category: 'GALLERY', words: ['gallery', 'photo gallery', 'our campus'] },
  { key: 'has_testimonials', category: 'TESTIMONIALS', words: ['testimonial', 'what parents say', 'reviews'] },
  { key: 'has_faq', category: 'FAQ', words: ['faq', 'frequently asked questions'] },
]

export function parseHtml(html: string, url: string): ParsedObservation[] {
  const $ = cheerio.load(html)
  const observations: ParsedObservation[] = []
  const bodyText = $('body').text().toLowerCase().replace(/\s+/g, ' ')
  const ref = { sourceReference: url }

  // Mobile responsiveness
  const viewport = $('meta[name="viewport"]').attr('content')
  observations.push({
    category: 'MOBILE',
    key: 'has_mobile_viewport_meta',
    value: Boolean(viewport),
    source: 'VERIFIED',
    ...ref,
  })

  // SEO basics
  const title = $('title').text().trim()
  observations.push({ category: 'SEO', key: 'has_title_tag', value: Boolean(title), source: 'VERIFIED', ...ref })
  observations.push({ category: 'SEO', key: 'title_text', value: title || null, source: 'VERIFIED', ...ref })

  const metaDescription = $('meta[name="description"]').attr('content')
  observations.push({
    category: 'SEO',
    key: 'has_meta_description',
    value: Boolean(metaDescription),
    source: 'VERIFIED',
    ...ref,
  })

  // Contact info
  const mailtoLinks = $('a[href^="mailto:"]').length
  const telLinks = $('a[href^="tel:"]').length
  observations.push({
    category: 'CONTACT',
    key: 'has_visible_email_link',
    value: mailtoLinks > 0,
    source: 'VERIFIED',
    ...ref,
  })
  observations.push({
    category: 'CONTACT',
    key: 'has_visible_phone_link',
    value: telLinks > 0,
    source: 'VERIFIED',
    ...ref,
  })

  // Navigation structure
  const navLinkCount = $('nav a, header a').length
  observations.push({ category: 'WEBSITE_UX', key: 'nav_link_count', value: navLinkCount, source: 'VERIFIED', ...ref })

  // Forms present at all (proxy for "has any kind of enquiry/contact form")
  const formCount = $('form').length
  observations.push({ category: 'WEBSITE_UX', key: 'form_count_on_page', value: formCount, source: 'VERIFIED', ...ref })

  // Keyword-based section presence (text + link text heuristics)
  const linkTexts = $('a')
    .map((_, el) => $(el).text().toLowerCase())
    .get()
    .join(' | ')

  for (const section of KEYWORD_SECTIONS) {
    const present = section.words.some((w) => bodyText.includes(w) || linkTexts.includes(w))
    observations.push({
      category: section.category,
      key: section.key,
      value: present,
      source: 'VERIFIED',
      confidence: 0.7, // keyword heuristic, not a guarantee the feature actually functions
      ...ref,
    })
  }

  // Accessibility proxy: alt text coverage on images
  const images = $('img')
  const imagesWithAlt = images.filter((_, el) => Boolean($(el).attr('alt')?.trim())).length
  observations.push({
    category: 'ACCESSIBILITY',
    key: 'image_alt_text_coverage',
    value: images.length > 0 ? Math.round((imagesWithAlt / images.length) * 100) : null,
    source: images.length > 0 ? 'VERIFIED' : 'UNVERIFIED',
    reasonUnverified: images.length === 0 ? 'No images found on page' : undefined,
    ...ref,
  })

  return observations
}

/** Returns likely-relevant internal links to crawl next, capped by maxPages. */
export function discoverInternalLinks(html: string, baseUrl: string, maxPages: number): string[] {
  const $ = cheerio.load(html)
  const base = new URL(baseUrl)
  const keywords = ['admission', 'contact', 'about', 'enquiry', 'inquiry', 'program', 'course', 'event', 'faq']
  const found = new Set<string>()

  $('a[href]').each((_, el) => {
    if (found.size >= maxPages) return
    const href = $(el).attr('href')
    if (!href) return
    try {
      const resolved = new URL(href, base)
      if (resolved.hostname !== base.hostname) return
      const lower = (resolved.pathname + $(el).text()).toLowerCase()
      if (keywords.some((k) => lower.includes(k))) {
        resolved.hash = ''
        found.add(resolved.toString())
      }
    } catch {
      // ignore unparsable hrefs
    }
  })

  return Array.from(found).slice(0, maxPages)
}
