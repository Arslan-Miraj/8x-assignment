import type { ReactNode } from 'react'
import { StoreSection } from '@/apps/guest/layout/store-frame'
import { parseStory, type StorySpan } from '@/shared/brand-story'

export function BrandStory({ source }: { source: string }) {
  const blocks = parseStory(source)
  if (blocks.length === 0) return null

  return (
    <StoreSection>
      <div className="max-w-[var(--gs-text-width)]">
        <h2 className="gs-h2">Brand story</h2>
        <div className="gs-story gs-body-large mt-6">
          {blocks.map((block, index) =>
            block.kind === 'list' ? (
              <ul key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <StorySpans spans={item} />
                  </li>
                ))}
              </ul>
            ) : (
              <p key={index}>
                <StorySpans spans={block.spans} />
              </p>
            ),
          )}
        </div>
      </div>
    </StoreSection>
  )
}

function StorySpans({ spans }: { spans: StorySpan[] }) {
  return spans.map((span, index) => {
    const pieces = span.text.split('\n')
    let text: ReactNode = pieces.map((piece, pieceIndex) => (
      <span key={pieceIndex}>
        {pieceIndex > 0 ? <br /> : null}
        {piece}
      </span>
    ))
    if (span.italic) text = <em>{text}</em>
    if (span.bold) text = <strong>{text}</strong>
    return <span key={index}>{text}</span>
  })
}
