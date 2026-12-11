import { cx } from '../lib/cx'
import type { AnswerBlock } from '../imported/answers'

/*
  Renders imported article text as real elements. The import converts the source
  HTML to blocks, so nothing is ever injected as raw HTML.
*/
export function ProseBlocks({ blocks, className }: { blocks: AnswerBlock[]; className?: string }) {
  let firstParagraph = true
  return (
    <div className={cx('prose-page', className)}>
      {blocks.map((block, i) => {
        if ('items' in block) {
          const items = block.items.map((item, n) => (
            <li key={n} className="pl-1">
              {item}
            </li>
          ))
          return block.t === 'ol' ? (
            <ol key={i} className="mt-4 grid list-decimal gap-2 pl-5 text-[16px] leading-[1.75] text-body">
              {items}
            </ol>
          ) : (
            <ul key={i} className="mt-4 grid list-disc gap-2 pl-5 text-[16px] leading-[1.75] text-body">
              {items}
            </ul>
          )
        }
        if (block.t === 'quote') {
          return (
            <blockquote key={i} className="reading mt-5 border-l-2 border-flame-tint pl-4 text-[19px] leading-[1.7] text-body/85">
              {block.text}
            </blockquote>
          )
        }
        if (block.t === 'h2') {
          return (
            <h2 key={i} className="mt-9 font-display text-[25px] font-medium leading-[1.2] tracking-[-0.02em] text-ink first:mt-0 sm:text-[28px]">
              {block.text}
            </h2>
          )
        }
        if (block.t === 'h3') {
          return (
            <h3 key={i} className="mt-7 font-display text-[20px] font-medium leading-[1.3] tracking-[-0.015em] text-ink">
              {block.text}
            </h3>
          )
        }
        if (block.t === 'h4') {
          return (
            <h4 key={i} className="mt-6 font-display text-[17px] font-medium leading-[1.35] text-ink">
              {block.text}
            </h4>
          )
        }
        const drop = firstParagraph
        firstParagraph = false
        return (
          <p key={i} className={cx('text-[16.5px] leading-[1.8] text-body', drop && 'drop-first')}>
            {block.text}
          </p>
        )
      })}
    </div>
  )
}
