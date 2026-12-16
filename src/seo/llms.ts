/**
 * Builds the machine-readable copies of the site for LLMs and AI agents
 * (https://llmstxt.org): /llms.txt, /llms-full.txt and one Markdown file per project and post.
 *
 * Everything is derived from the same data the page renders, so these files can't drift from the site.
 * Called at build time by the `llmsTxt` plugin in vite.config.ts; pure string work, no DOM or Node APIs.
 */
import { ARCHIVE, BIO, PRACTICE, PROFILE, RECEIPTS, STATS, WORKS, type Work } from '../content'
import { BLOG_POSTS, type BlogPost, type Block } from '../blog'
import { CHARTS, type ChartId, type ChartSpec } from '../components/charts/data'

export const SITE_URL = 'https://sachin0496.github.io'

const TITLE = `${titleCase(PROFILE.name)} — ${PROFILE.role}`

export const projectPath = (w: Work) => `/projects/${w.id}.md`
export const postPath = (p: BlogPost) => `/blog/${p.slug}.md`

/** Joins two phrases with a full stop, unless the first already ends in punctuation. */
const sentence = (a: string, b: string) => `${a}${/[.!?]$/.test(a) ? '' : '.'} ${b}`

function titleCase(s: string) {
  return s
    .toLowerCase()
    .split(' ')
    .map((w) => (w.length <= 1 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ')
}

const cell = (s: string | number | null | undefined) =>
  s === null || s === undefined || s === '' ? '–' : String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ')

function table(columns: string[], rows: (string | number | null | undefined)[][]) {
  return [
    `| ${columns.map(cell).join(' | ')} |`,
    `| ${columns.map(() => '---').join(' | ')} |`,
    ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`),
  ].join('\n')
}

function contactLines() {
  return [
    `- Website: ${SITE_URL}/`,
    `- Email: ${PROFILE.email}`,
    `- GitHub: ${PROFILE.github}`,
    `- LinkedIn: ${PROFILE.linkedin}`,
    `- Hugging Face: ${PROFILE.huggingface}`,
    `- Kaggle: ${PROFILE.kaggle}`,
    `- Education: B.E. Computer Science and Engineering, KPR Institute of Engineering and Technology, Coimbatore (2024–2028)`,
    `- Location: ${PROFILE.location} (time zone ${PROFILE.timeZone})`,
  ].join('\n')
}

/* ---------- projects ---------- */

export function projectMarkdown(w: Work, level = 1): string {
  const h = '#'.repeat(level)
  const out = [
    `${h} ${w.title}: ${w.subtitle}`,
    '',
    `${w.kicker} · ${w.year} · ${w.badge}`,
    '',
    `**Recognition:** ${w.recognition}`,
    '',
    w.summary,
    '',
    `${h}# How it works`,
    '',
    ...w.how.map((s) => `- ${s}`),
    '',
    `${h}# Numbers`,
    '',
    table(
      ['Value', 'What', 'Note'],
      w.numbers.map((n) => [n.value, n.label, n.note]),
    ),
    '',
    `**Stack:** ${w.stack.join(', ')}`,
    '',
    `**Tags:** ${w.tags.join(', ')}`,
  ]
  if (w.repo) out.push('', `**Code:** ${w.repo}`)
  return out.join('\n')
}

/* ---------- blog posts ---------- */

function chartMarkdown(id: string, caption?: string): string {
  const spec: ChartSpec | undefined = CHARTS[id as ChartId]
  if (!spec) return caption ? `*Chart: ${caption}*` : ''
  const out = [`**Chart: ${spec.title}**`, '', `Units: ${spec.units}`, '']

  if (spec.kind === 'bar') {
    out.push(
      table(
        ['', 'Value'],
        spec.bars.map((b) => [b.label, b.valueLabel ?? b.value]),
      ),
    )
  } else if (spec.kind === 'line') {
    out.push(
      table(
        [spec.xTitle ?? '', ...spec.series.map((s) => s.name)],
        spec.xLabels.map((x, i) => [x, ...spec.series.map((s) => s.values[i])]),
      ),
    )
  } else {
    out.push(
      table(
        ['Point', 'Group', spec.xAxis.title, spec.yAxis.title],
        spec.points.map((p) => [p.name, spec.groups[p.group]?.name, p.x, p.y]),
      ),
    )
  }

  out.push('', `Source: ${spec.source}`)
  if (spec.annotation) out.push('', `Note: ${spec.annotation}`)
  if (caption) out.push('', `*${caption}*`)
  return out.join('\n')
}

function blockMarkdown(b: Block, level: number): string {
  const h = (n: number) => '#'.repeat(Math.min(6, level + n))
  switch (b.type) {
    case 'p':
      return b.text
    case 'h2':
      return `${h(1)} ${b.text}`
    case 'h3':
      return `${h(2)} ${b.text}`
    case 'list':
      return b.items.map((it, i) => `${b.ordered ? `${i + 1}.` : '-'} ${it}`).join('\n')
    case 'quote':
      return `> ${b.text}${b.cite ? `\n>\n> — ${b.cite}` : ''}`
    case 'callout':
      return `> **${b.label}:** ${b.text}`
    case 'table':
      return [b.caption ? `**${b.caption}**\n` : '', table(b.columns, b.rows)].join('')
    case 'chart':
      return chartMarkdown(b.chartId, b.caption)
    case 'stats':
      return b.items.map((s) => `- **${s.value}**: ${s.label}`).join('\n')
    case 'divider':
      return '---'
  }
}

export function postMarkdown(p: BlogPost, level = 1): string {
  return [
    `${'#'.repeat(level)} ${p.title}`,
    '',
    `*${p.subtitle}*`,
    '',
    `By ${titleCase(PROFILE.name)} · ${p.date} · ${p.readingMinutes} min read · Tags: ${p.tags.join(', ')}`,
    '',
    `> ${p.summary}`,
    '',
    ...p.blocks.map((b) => blockMarkdown(b, level)).filter(Boolean).flatMap((s) => [s, '']),
  ]
    .join('\n')
    .trimEnd()
}

/* ---------- index files ---------- */

/** /llms.txt: the short index, in the llmstxt.org format (H1, blockquote, then H2 link lists). */
export function llmsTxt(): string {
  return [
    `# ${TITLE}`,
    '',
    `> ${BIO}`,
    '',
    `${titleCase(PROFILE.name)} works across the stack between silicon and language: LLM inference kernels, quantized models on edge NPUs, computer vision for semiconductor metrology, and tool-using agent systems with human approval gates. The portfolio at ${SITE_URL}/ is a single-page app; the Markdown files linked below hold the same content as plain text.`,
    '',
    `The whole site, including the full text of every blog post, is in one file: ${SITE_URL}/llms-full.txt`,
    '',
    contactLines(),
    '',
    '## Selected work',
    '',
    ...WORKS.map((w) => `- [${w.title}](${SITE_URL}${projectPath(w)}): ${sentence(w.subtitle, w.recognition)}.`),
    '',
    '## Writing',
    '',
    ...BLOG_POSTS.map((p) => `- [${p.title}](${SITE_URL}${postPath(p)}): ${p.summary} (${p.date})`),
    '',
    '## Awards and research',
    '',
    ...RECEIPTS.map((r) => `- ${r.year}: ${r.title}, ${r.event}. ${r.note}`),
    '',
    '## Optional',
    '',
    ...ARCHIVE.filter((a) => a.url).map((a) => `- [${a.name}](${a.url}): ${sentence(a.role, a.note)}`),
    '',
  ].join('\n')
}

/** /llms-full.txt: the whole site in one Markdown document. */
export function llmsFullTxt(): string {
  return [
    `# ${TITLE}`,
    '',
    `> ${BIO}`,
    '',
    contactLines(),
    '',
    '## Practice',
    '',
    ...PRACTICE.map((p) => `- **${p.title}**: ${p.line} Tools: ${p.tools.join(', ')}.`),
    '',
    '## Headline numbers',
    '',
    ...STATS.map((s) => `- ${s.prefix ?? ''}${s.value.toFixed(s.decimals)}${s.suffix}: ${s.label}`),
    '',
    '## Selected work',
    '',
    ...WORKS.flatMap((w) => [projectMarkdown(w, 3), '']),
    '## Archive',
    '',
    table(
      ['Year', 'Project', 'What', 'Note', 'Link'],
      ARCHIVE.map((a) => [a.year, a.name, a.role, a.note, a.url]),
    ),
    '',
    '## Awards and research',
    '',
    table(
      ['Year', 'Result', 'Event', 'Note'],
      RECEIPTS.map((r) => [r.year, r.title, r.event, r.note]),
    ),
    '',
    '## Writing',
    '',
    ...BLOG_POSTS.flatMap((p) => [postMarkdown(p, 3), '']),
  ]
    .join('\n')
    .trimEnd()
    .concat('\n')
}

export function sitemapXml(): string {
  const lastmod = '2026-12-16'
  const urls: { loc: string; priority: string }[] = [
    { loc: `${SITE_URL}/`, priority: '1.0' },
    { loc: `${SITE_URL}/llms.txt`, priority: '0.9' },
    { loc: `${SITE_URL}/llms-full.txt`, priority: '0.9' },
    ...WORKS.map((w) => ({ loc: `${SITE_URL}${projectPath(w)}`, priority: '0.8' })),
    ...BLOG_POSTS.map((p) => ({ loc: `${SITE_URL}${postPath(p)}`, priority: '0.8' })),
  ]
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
    '',
  ].join('\n')
}

/** Every generated file, keyed by its path under the site root. */
export function llmsFiles(): Record<string, string> {
  const files: Record<string, string> = {
    'llms.txt': llmsTxt(),
    'llms-full.txt': llmsFullTxt(),
    'sitemap.xml': sitemapXml(),
  }
  for (const w of WORKS) files[projectPath(w).slice(1)] = `${projectMarkdown(w)}\n\nMore: ${SITE_URL}/llms.txt\n`
  for (const p of BLOG_POSTS) files[postPath(p).slice(1)] = `${postMarkdown(p)}\n\nMore: ${SITE_URL}/llms.txt\n`
  return files
}
