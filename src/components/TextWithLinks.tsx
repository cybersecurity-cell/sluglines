import { isShownExternalLinkUrl } from '@/lib/domain/locations'

export const OUTBOUND_LINK = 'break-words text-[#2E7D46] underline hover:text-[#245F37]'

/** Old-page text with its web addresses made into links again, as they were there. */
export default function TextWithLinks({ text }: { text: string }) {
  // Splitting on a captured group puts every address at an odd index.
  return text.split(/(https?:\/\/[^\s)]*[^\s).,])/).map((part, index) =>
    index % 2 === 1 && isShownExternalLinkUrl(part) ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer" className={OUTBOUND_LINK}>
        {part}
      </a>
    ) : (
      part
    )
  )
}
