import type { ReactNode } from 'react'
import { EmailLink } from '@/components/EmailLink'

/**
 * Renders the subset of Markdown used in Writing's privacy/cookies notices:
 * ATX headings, paragraphs, lists, tables, **bold**, autolinked http(s) URLs
 * and emails. No raw HTML, no inline scripts (CSP script-src 'self').
 */
function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const re =
    /(\*\*([^*]+)\*\*)|(https?:\/\/[^\s)<]+)|([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi
  let last = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = re.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    if (match[1]) {
      nodes.push(<strong key={key++}>{match[2]}</strong>)
    } else if (match[3]) {
      const href = match[3].replace(/[.,;:]+$/, '')
      const tail = match[3].slice(href.length)
      nodes.push(
        <a
          key={key++}
          href={href}
          className="underline underline-offset-2 hover:text-primary"
          rel={href.startsWith('https://') ? 'noopener noreferrer' : undefined}
          target={href.startsWith('https://') ? '_blank' : undefined}
        >
          {href}
        </a>,
      )
      if (tail) nodes.push(tail)
    } else if (match[4]) {
      nodes.push(
        <EmailLink
          key={key++}
          href={`mailto:${match[4]}`}
          className="underline underline-offset-2 hover:text-primary"
        >
          {match[4]}
        </EmailLink>,
      )
    }
    last = match.index + match[0].length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function isTableSeparator(line: string) {
  return /^\s*\|?[\s:|-]+\|[\s:|-]+/.test(line) && /---/.test(line)
}

function splitRow(line: string) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split('|').map((cell) => cell.trim())
}

export function LegalMarkdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i += 1
      continue
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      const level = heading[1].length
      const Tag = (level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3') as
        | 'h1'
        | 'h2'
        | 'h3'
      const className =
        level === 1
          ? 'font-heading text-[clamp(28px,5vw,48px)] font-extrabold tracking-[-0.03em]'
          : level === 2
            ? 'mt-10 font-heading text-xl font-bold tracking-[-0.02em] md:text-2xl'
            : 'mt-8 font-heading text-lg font-bold'
      blocks.push(
        <Tag key={key++} className={className}>
          {inline(heading[2])}
        </Tag>,
      )
      i += 1
      continue
    }

    if (line.trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = splitRow(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitRow(lines[i]))
        i += 1
      }
      blocks.push(
        <div key={key++} className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left text-[14px] leading-6">
            <thead>
              <tr>
                {header.map((cell, idx) => (
                  <th
                    key={idx}
                    className="border-b border-border px-3 py-2 font-heading font-semibold"
                  >
                    {inline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ridx) => (
                <tr key={ridx} className="align-top">
                  {row.map((cell, cidx) => (
                    <td key={cidx} className="border-b border-border px-3 py-2">
                      {inline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    const bullet = line.match(/^[-*]\s+(.+)$/)
    if (bullet) {
      const items: string[] = []
      while (i < lines.length) {
        const item = lines[i].match(/^[-*]\s+(.+)$/)
        if (!item) break
        items.push(item[1])
        i += 1
      }
      blocks.push(
        <ul key={key++} className="mt-4 list-disc space-y-2 pl-6 text-[16px] leading-7">
          {items.map((item, idx) => (
            <li key={idx}>{inline(item)}</li>
          ))}
        </ul>,
      )
      continue
    }

    const numbered = line.match(/^(\d+)\.\s+(.+)$/)
    if (numbered) {
      const start = Number(numbered[1])
      const items: string[] = []
      while (i < lines.length) {
        const item = lines[i].match(/^\d+\.\s+(.+)$/)
        if (!item) break
        items.push(item[1])
        i += 1
      }
      blocks.push(
        <ol
          key={key++}
          start={start}
          className="mt-4 list-decimal space-y-2 pl-6 text-[16px] leading-7"
        >
          {items.map((item, idx) => (
            <li key={idx}>{inline(item)}</li>
          ))}
        </ol>,
      )
      continue
    }

    const para: string[] = [line]
    i += 1
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith('#') &&
      !lines[i].trim().startsWith('|') &&
      !/^[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i])
    ) {
      para.push(lines[i])
      i += 1
    }
    blocks.push(
      <p key={key++} className="mt-4 text-[16px] leading-7 text-foreground/90">
        {inline(para.join(' '))}
      </p>,
    )
  }

  return <div className="max-w-3xl">{blocks}</div>
}
