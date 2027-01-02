/**
 * The words on `/terms`, which the owner approved on January 2, 2027 (D-150).
 * The page tells readers that new words come with a new date, so change both
 * together, with the owner's approval. `null` takes the page and its footer link
 * off the live site, and a preview then shows it with a draft notice.
 */
export const TERMS_EFFECTIVE_DATE: string | null = 'January 2, 2027'

export const TERMS_PUBLISHED = TERMS_EFFECTIVE_DATE !== null

export interface TermsSection {
  readonly title: string
  readonly text: readonly string[]
}

export const TERMS_SECTIONS: readonly TermsSection[] = [
  {
    title: 'What Sluglines is',
    text: [
      'Sluglines is a free guide to slug lines in Northern Virginia and Washington, DC. Its ride board is a place where commuters find each other.',
      'Sluglines is not a transportation company. We do not own cars, employ drivers or provide rides. We do not check anyone’s identity, license, insurance, car or background.',
    ],
  },
  {
    title: 'Who can use it',
    text: [
      'Anyone can read the guide. You must be at least 18 to sign in, check in, or post or reserve a ride.',
    ],
  },
  {
    title: 'Rides are between you and the other people in the car',
    text: [
      'You decide whether to offer or accept a ride. You can say no, or leave a line, at any time and for any reason.',
      'Drivers are responsible for having a valid license and insurance, a safe car, and the right E-ZPass setting, and for following traffic and HOV laws. Ask your insurer if you are unsure whether carpooling is covered.',
      'Do not charge for a ride. Slugging is free for riders.',
    ],
  },
  {
    title: 'Check the details at the curb',
    text: [
      'Much of the pickup information comes from the old Sluglines site, and lines move. Follow posted signs and police instructions where they differ from this site.',
      'Have another way home. A ride on the board can be cancelled, and no ride is guaranteed.',
    ],
  },
  {
    title: 'What is not allowed',
    text: [
      'Do not harass or threaten anyone, discriminate against them, pretend to be someone else, or post rides you do not intend to take.',
      'Do not share another person’s details without their permission, or collect information about members.',
      'We can remove a post or close an account that breaks these rules.',
    ],
  },
  {
    title: 'Safety',
    text: [
      'In an emergency, call 911. We do not watch the ride board or the pickup spots, and we cannot send help.',
    ],
  },
  {
    title: 'No guarantee',
    text: [
      'We provide the site as it is. It can be wrong, out of date or unavailable.',
      'As far as the law allows, Sluglines and the people who run it are not responsible for what happens on or around a ride, or for losses from relying on the site.',
    ],
  },
  {
    title: 'Changes',
    text: [
      'If we change these terms, we will post the new version here with a new date. If you keep using the site after that, the new version applies to you.',
    ],
  },
]
