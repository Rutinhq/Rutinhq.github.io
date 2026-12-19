import type { ReactNode } from 'react'

export const TOOL_MARK_IDS = [
  'chatgpt',
  'claude',
  'grok',
  'gemini',
  'cursor',
  'make',
  'zapier',
  'elevenlabs',
  'notion',
  'google',
  'shopify',
  'canva',
  'github',
  'cloudflare',
] as const

export type ToolMarkId = (typeof TOOL_MARK_IDS)[number]

function Svg({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      width="40"
      height="40"
      role="img"
      aria-label={label}
      className="h-10 w-10 shrink-0 text-foreground"
    >
      {children}
    </svg>
  )
}

export function ToolMark({ id, label }: { id: ToolMarkId; label: string }) {
  switch (id) {
    case 'chatgpt':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M16.2 4.2c1.5-.9 3.4-.9 4.9 0l5.2 3c1.5.9 2.4 2.5 2.4 4.3v6.1c0 1.8-.9 3.4-2.4 4.3l-5.2 3c-1.5.9-3.4.9-4.9 0l-5.2-3c-1.5-.9-2.4-2.5-2.4-4.3v-6.1c0-1.8.9-3.4 2.4-4.3l5.2-3Zm.6 3.3-4.4 2.5c-.5.3-.8.8-.8 1.4v5.2c0 .6.3 1.1.8 1.4l4.4 2.5c.5.3 1.1.3 1.6 0l4.4-2.5c.5-.3.8-.8.8-1.4v-5.2c0-.6-.3-1.1-.8-1.4l-4.4-2.5c-.5-.3-1.1-.3-1.6 0Z"
          />
        </Svg>
      )
    case 'claude':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M16 3.5 18.7 12H27l-6.8 5 2.6 8.5L16 20.7 9.2 25.5 11.8 17 5 12h8.3L16 3.5Z"
          />
        </Svg>
      )
    case 'grok':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M7 7h6.2l5.4 7.4L23.8 7H27l-8.2 10.2L27 25h-6.2l-5.6-7.6L10.2 25H7l8.4-10.4L7 7Z"
          />
        </Svg>
      )
    case 'gemini':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M16 3c.4 4.8 2.3 8.4 7 11-4.7 2.6-6.6 6.2-7 11-.4-4.8-2.3-8.4-7-11 4.7-2.6 6.6-6.2 7-11Z"
          />
        </Svg>
      )
    case 'cursor':
      return (
        <Svg label={label}>
          <path fill="currentColor" d="M8 5.5 24 16l-7.2 1.6L14 26.5 8 5.5Z" />
        </Svg>
      )
    case 'make':
      return (
        <Svg label={label}>
          <circle cx="8" cy="16" r="3.2" fill="currentColor" />
          <circle cx="16" cy="16" r="3.2" fill="currentColor" />
          <circle cx="24" cy="16" r="3.2" fill="currentColor" />
        </Svg>
      )
    case 'zapier':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M14.2 4h3.6l-2 7.2H22L12.8 28h-3.4l2.1-7.6H10L14.2 4Z"
          />
        </Svg>
      )
    case 'elevenlabs':
      return (
        <Svg label={label}>
          <rect x="7" y="8" width="4" height="16" fill="currentColor" />
          <rect x="14" y="5" width="4" height="22" fill="currentColor" />
          <rect x="21" y="10" width="4" height="12" fill="currentColor" />
        </Svg>
      )
    case 'notion':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M8 6h13.5L24 8.8V26H10.2L8 23.4V6Zm3.2 3.2v13.2h8.4V10.4l-2-1.2h-6.4Z"
          />
        </Svg>
      )
    case 'google':
      return (
        <Svg label={label}>
          <rect x="5" y="5" width="10" height="10" fill="currentColor" />
          <rect x="17" y="5" width="10" height="10" fill="currentColor" opacity="0.75" />
          <rect x="5" y="17" width="10" height="10" fill="currentColor" opacity="0.55" />
          <rect x="17" y="17" width="10" height="10" fill="currentColor" opacity="0.35" />
        </Svg>
      )
    case 'shopify':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M10 10.5 12.2 6h7.1l4.7 16.2-9.6 3.3L8 22.7l2-12.2Zm3.4 1.4c.2 2.3 1.3 3.6 3.3 3.6 1.4 0 2.3-.7 2.3-1.8 0-2.6-3.8-2.2-5.6-1.8Z"
          />
        </Svg>
      )
    case 'canva':
      return (
        <Svg label={label}>
          <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <path
            fill="currentColor"
            d="M13.2 11.2c2.6-1.4 6.2-.4 6.8 2.7.5 2.6-1.2 4.5-3.4 5.1-1.6.4-2.8-.2-3.1-1.5h2.3c.1.4.6.7 1.3.5 1.1-.3 1.6-1.2 1.4-2.3-.3-1.5-1.8-2-3.2-1.3l-2.1 4.4h-2.4l2.4-5.6Z"
          />
        </Svg>
      )
    case 'github':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M16 4.5A11.5 11.5 0 0 0 4.5 16.2c0 5.2 3.3 9.6 8 11.1.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.7 1.2 3.3.9.1-.8.4-1.2.7-1.5-2.6-.3-5.4-1.3-5.4-6 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.6.1-3.3 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 3 .1 3.3.8.8 1.2 1.9 1.2 3.2 0 4.7-2.8 5.7-5.4 6 .4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6a11.5 11.5 0 0 0 8-11.1A11.5 11.5 0 0 0 16 4.5Z"
          />
        </Svg>
      )
    case 'cloudflare':
      return (
        <Svg label={label}>
          <path
            fill="currentColor"
            d="M8.2 19.4c-2.6 0-4.7-2-4.7-4.5 0-2.3 1.8-4.2 4.1-4.5.8-2.5 3.1-4.2 5.8-4.2 2.4 0 4.5 1.4 5.5 3.4 3.1.2 5.6 2.8 5.6 6 0 .3 0 .6-.1.9H8.2Zm14.3.9c.9 0 1.7-.4 2.2-1.1.3-.4.8-1.3.3-2.2l-2.8 3.3H22.5Z"
          />
        </Svg>
      )
    default: {
      const _exhaustive: never = id
      return _exhaustive
    }
  }
}

export function isToolMarkId(value: string): value is ToolMarkId {
  return (TOOL_MARK_IDS as readonly string[]).includes(value)
}
