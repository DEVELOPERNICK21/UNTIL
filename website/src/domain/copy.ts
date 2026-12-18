/**
 * Landing & marketing copy — Single Source of Truth.
 * No duplicated strings; components import from here.
 */

import { PRICING_DISPLAY, WEBSITE_PRICING, formatInr } from './pricing';

export const LANDING_COPY = {
  /** Top-of-page price line */
  introPriceLine: PRICING_DISPLAY.introLine,

  hero: {
    title: 'See your time.',
    headline: 'Day, month, year, and life. Always visible.',
    subtitle:
      'Ember, home widgets, Apple Watch and Wear OS Day %, deadlines, tasks, and shareable snapshots. Check them without opening the app.',
    cta: 'Get the app',
    /** One button for every phone: the smart link picks the store (ROUTES.download). */
    ctaDownload: 'Download UNTIL',
    ctaApple: 'Download on the App Store',
    ctaPlay: 'Get it on Google Play',
    playLink: 'or play the full game',
    toyHint: 'Tap the clock. Tap fast to spin it harder.',
    toyWarmup: 'Keep tapping.',
    toySpinning: '{n} spins',
    toyResult: '{n} spins. Still {time}.',
    toyBest: 'Best {n}.',
    toyNewBest: 'New best.',
    toyMilestones: ['Faster.', 'Keep going.', 'Time still wins.', 'Okay, that is a lot.'],
    toyAria: 'Knock the clock',
  },

  /** Cinematic scroll-pinned hero (GSAP) */
  cinematicHero: {
    tagline1: 'See your time,',
    tagline2: 'not just the clock.',
    brandName: 'UNTIL',
    cardHeading: 'Know where your time goes.',
    cardDescription:
      'Until shows day, month, year, and life progress. Ember on widgets, Wear OS Day %, deadlines, counters, and daily tasks stay visible when you need a glance.',
    metricValue: 247,
    metricLabel: 'Days Left',
    ctaHeading: 'Start seeing time clearly.',
    ctaDescription:
      'Free on iPhone and Android. Widgets, Ember, and Day % on your watch without opening the app.',
  },

  /** Feature cards (with optional category for layout) */
  features: [
    {
      category: 'Core',
      title: 'Live day, month, year, life progress',
      description:
        'Real-time progress with left vs passed view so you always know where your time is going.',
    },
    {
      category: 'Widgets',
      title: 'Home + lock screen widgets',
      description:
        'Today, month, year, life, deadlines, tasks, counters, and hour timer. Ember shows on Day and Daily Tasks widgets.',
    },
    {
      category: 'Companion',
      title: 'Meet Ember',
      description:
        'A small companion in the app and on widgets. Ember’s mood follows your day progress. Not another notification.',
    },
    {
      category: 'Wrist',
      title: 'Day % on Wear OS',
      description:
        'Glance Day % from a Wear OS tile or complication on Android watches. Synced from your phone after you open UNTIL.',
    },
    {
      category: 'Focus',
      title: 'Deadlines, counters, and daily tasks',
      description:
        'Countdown to important dates, tap-to-increment custom counters, and track daily tasks with reports.',
    },
    {
      category: 'Sharing',
      title: 'Share snapshot',
      description:
        'Generate a clean story-style image of your progress to post or send in one tap.',
    },
  ],

  /** Blurb above the screenshot gallery on the home page */
  screenshotsBlurb:
    'Day, month, year, and life progress. Widgets with Ember, countdowns, counters, and Wear OS Day % on Android.',

  /** Desktop companion download section */
  desktop: {
    title: 'UNTIL on your Mac or PC',
    subtitle:
      'Day % in your menu bar or tray, a floating island at the top of your screen, and desktop widgets. Always dark. Sign in with the same account as your phone.',
    mac: 'Download for Mac',
    windows: 'Download for Windows',
    requirements: 'macOS 11 or later · Windows 10 or later',
    firstOpen:
      'First time on a Mac: open UNTIL, click Done, then go to System Settings, Privacy & Security, and choose Open Anyway. On Windows, choose More info, then Run anyway. The app is not notarized yet.',
    comingSoon: 'Desktop downloads are coming soon.',
  },

  /** Value prop bullets */
  valueProps: {
    tagline: "That's why Until exists",
    items: [
      {
        label: 'Less time blindness',
        desc: 'See what is left, not only what is gone.',
      },
      {
        label: 'Faster decisions',
        desc: 'A glance at widgets helps you course-correct during the day.',
      },
      {
        label: 'Consistent action',
        desc: 'Tasks, counters, and deadlines keep your priorities visible.',
      },
    ],
  },

  /** FAQ */
  faq: {
    title: 'FAQ',
    items: [
      {
        question: 'What is Until?',
        answer:
          'Until shows how much of your day, month, year, and life has passed and how much is left. You can keep that visible on home and lock screen widgets.',
      },
      {
        question: 'How does it work?',
        answer:
          'Set your profile (including optional birth date), then add deadlines, custom counters, and daily tasks. Until calculates progress continuously and syncs widget data so your key numbers stay visible.',
      },
      {
        question: 'Is Until free or paid?',
        answer:
          `Until has a free core experience (day/year progress and sharing). Premium unlocks month/life widgets, full Life progress, lost-time alerts, widget accents, Dynamic Island on iOS, and floating overlay on Android. Start with a ${WEBSITE_PRICING.trialDays}-day free app preview, then ${formatInr(WEBSITE_PRICING.yearlyInr)}/year, ${formatInr(WEBSITE_PRICING.monthlyInr)}/month, ${formatInr(WEBSITE_PRICING.weeklyInr)}/week, ${formatInr(WEBSITE_PRICING.lifetimeInr)} lifetime, or ${formatInr(WEBSITE_PRICING.yearlyStudentInr)}/year student.`,
      },
      {
        question: 'What can I put on widgets?',
        answer:
          'You can show day, month, year, life, deadlines, daily task progress, custom counters, and hour timer state. Day and Daily Tasks widgets also show Ember, whose mood follows day progress. Widget options vary by device and platform.',
      },
      {
        question: 'Does Until work on Wear OS?',
        answer:
          'Yes. On Android, UNTIL syncs Day % to Wear OS so you can add a tile or complication on a compatible watch. On iPhone, UNTIL puts Day % on Apple Watch. Open the phone app so Day data stays fresh.',
      },
      {
        question: 'Who is Until for?',
        answer:
          'Anyone who wants a clearer sense of remaining time without another noisy productivity app. Students, creators, professionals, and anyone who likes seeing progress at a glance.',
      },
      {
        question: 'How do I get started?',
        answer:
          'Download on Google Play, open the app, and set up one thing first (a deadline, task list, or counter). Then add an Until widget so the app stays useful even when closed.',
      },
    ],
  },

  /** "Why people choose Until" */
  whyChoose: {
    title: 'Why people choose Until',
    subtitle: 'Time awareness without opening the app.',
    items: [
      {
        title: 'One glance, full context',
        description:
          'See today, this month, this year, and life progress in one place.',
      },
      {
        title: 'Built for surfaces',
        description:
          'Widgets first (with Ember on Day and Tasks), Wear OS Day % on Android watches, Dynamic Island on iOS, and floating overlay on Android.',
      },
      {
        title: 'Action + reflection',
        description:
          'Deadlines, counters, and daily tasks turn awareness into something you can act on.',
      },
      {
        title: 'Simple, serious design',
        description:
          'No ads, low friction, and focused visuals that keep attention on time.',
      },
    ],
  },

  /** Testimonials — replace with real quotes when you have them */
  testimonials: {
    title: 'Loved by people who care about time',
    items: [
      {
        quote:
          'The day progress bar made me actually aware of how I spend hours. Simple and sobering.',
        author: 'Alex M.',
        role: 'iPhone user',
        stars: 5,
      },
      {
        quote:
          'Home screen widget shows my year progress. No opening the app. Just a glance.',
        author: 'Sam K.',
        role: 'Android user',
        stars: 5,
      },
      {
        quote:
          'Life view hit different. One app that does time progress and countdowns well.',
        author: 'Jordan L.',
        role: 'Design lover',
        stars: 5,
      },
    ],
  },

  /** Pricing CTA block */
  pricingCta: {
    title: 'Start free, upgrade when ready',
    subtitle: PRICING_DISPLAY.trialLine,
    checkmarks: [
      'Free forever: day + year widgets and share snapshot',
      `Best value: ${PRICING_DISPLAY.yearly} (${PRICING_DISPLAY.yearlyPerDay})`,
      `${PRICING_DISPLAY.weekly} · ${PRICING_DISPLAY.monthly} · ${PRICING_DISPLAY.lifetime}`,
      `${PRICING_DISPLAY.studentYearly} with school email verify`,
      'Premium: month/life widgets, overlay, intervention alerts',
    ],
    ctaLabelAndroid: 'Get on Google Play',
  },

  cta: {
    title: 'Start seeing time clearly.',
    subtitle: 'Free on iPhone and Android.',
  },

  /** The /download page people reach from a computer: both stores and a QR code for the phone. */
  download: {
    title: 'Get UNTIL',
    subtitle: 'Free on iPhone and Android.',
    storesHeading: 'Choose your store',
    scanHeading: 'On a computer? Scan with your phone.',
    scanHint:
      'Open your phone camera and point it at the code. It opens the right store for your phone.',
    qrLabel: 'QR code. Scan it with your phone to open the UNTIL download link.',
    desktopLine: 'Looking for the Mac or Windows app?',
    desktopLink: 'See the desktop downloads',
    metaDescription:
      'Get UNTIL free on iPhone and Android. Scan the code with your phone or choose your store.',
  },

  footer: {
    appName: 'UNTIL : Countdown & Time Left',
    tagline: 'See your time.',
    links: {
      terms: 'Terms of Service',
      privacy: 'Privacy Policy',
      copyright: 'Copyright',
      contact: 'Contact',
    },
    community: {
      title: 'Join the community',
      subtitle:
        'Share feedback, get updates, and connect with others who care about time.',
      cta: 'Coming soon',
    },
  },

  emberCompanion: {
    ariaLabel: 'Ember, UNTIL companion',
    whispers: [
      'I\u2019m Ember. I stick around while you look around.',
      'Your day is still open. UNTIL keeps it visible on your home screen.',
      'When you\u2019re ready, iPhone and Android have widgets, Ember, and Day % for your watch.',
      'No rush. Scroll a little more. I\u2019ll stay nearby.',
    ],
  },
} as const;
