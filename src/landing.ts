/*
  Copy and small data sets for the home page. Everything here is YourBible's
  own content: the books shown in the hero shelf, the reading dashboard, the
  feature cards, the steps, the stats and the reader quotes. Scripture is
  King James Version, in the public domain.
*/

export const hero = {
  badgeLabel: 'New',
  badge: 'A reading plan for every book of the Bible',
  badgeHref: '/bible',
  titleLead: 'The whole Bible,',
  titleAccent: 'one chapter a day.',
  lead: 'YourBible is one quiet place for Scripture: the whole King James Version, quizzes to test what you remember, the old hymns, a week of devotions and stories for the children in your life.',
  primary: { label: 'Start reading', href: '/read/john/1' },
  secondary: { label: 'Take a quiz', href: '/quizzes' },
  rating: '4.9',
  ratingNote: '10k+ reader reviews',
  avatars: ['/images/avatar-1.jpg', '/images/avatar-2.jpg', '/images/avatar-3.jpg'],
}

/* The hero's floating table: a shelf of books with reading progress. */
export const shelf = {
  title: 'Books',
  viewAll: '/bible',
  columns: ['Book', 'Read', 'Genre', 'Theme'] as const,
  rows: [
    { name: 'Genesis', read: 12, chapters: 50, genre: 'Law', theme: 'Beginnings', solid: false },
    { name: 'Psalms', read: 84, chapters: 150, genre: 'Poetry', theme: 'Songs', solid: true },
    { name: 'Isaiah', read: 22, chapters: 66, genre: 'Prophets', theme: 'Hope', solid: false },
    { name: 'John', read: 21, chapters: 21, genre: 'Gospel', theme: 'Life', solid: false },
    { name: 'Romans', read: 8, chapters: 16, genre: 'Epistle', theme: 'Grace', solid: false },
  ],
}

export const liveQuiz = {
  eyebrow: 'Quiz code',
  title: 'Join a live quiz',
  body: 'Enter the code your group leader shared to open the round.',
  label: 'Quiz code',
  placeholder: 'PSA23',
  hint: 'Try the demo code PSA23',
  action: 'Join the quiz',
}

export const scoreCard = {
  active: '3 readers active',
  score: 15,
  outOf: 20,
  scoreLabel: 'quiz score',
  badges: [
    { label: '60 points', icon: 'points' as const },
    { label: '#21 rank', icon: 'rank' as const },
    { label: 'Gold medal', icon: 'medal' as const },
  ],
  rounds: [
    { title: 'Old Testament basics', meta: '10 questions · 6 minutes', tone: 'flame' as const },
    { title: 'Names of Jesus', meta: '8 questions · 5 minutes', tone: 'plain' as const },
  ],
}

export const logosTitle = 'Read in churches, schools and homes'

export const logos = [
  { name: 'Grace Chapel', glyph: 'cross' as const, className: 'font-display text-[25px] font-medium tracking-[-0.03em] text-[#2f6b3a]' },
  { name: 'northgate', glyph: 'book' as const, className: 'font-sans text-[24px] font-bold tracking-[-0.04em] text-[#1d4ed8]' },
  { name: 'St Aldate’s', glyph: 'dove' as const, className: 'font-display text-[23px] font-semibold tracking-[-0.02em] text-[#0f766e]' },
  { name: 'psalter', glyph: 'none' as const, className: 'font-mono text-[22px] font-medium uppercase tracking-[-0.02em] text-ink [&>span]:border-2 [&>span]:border-ink [&>span]:px-1' },
  { name: 'Hillcrest', glyph: 'sun' as const, className: 'font-display text-[24px] font-medium tracking-[-0.02em] text-[#7c3aed]' },
  { name: 'lamp & light', glyph: 'none' as const, className: 'font-sans text-[27px] font-extrabold tracking-[-0.05em] text-ink [&_em]:not-italic [&_em]:text-flame-ink' },
]

export const workspace = {
  title: 'Run your reading life like never before',
  lead: 'Read, quiz, sing and remember from one calm place, so your attention stays on the text and not on the tools.',
  navInApp: [
    { label: 'Home', icon: 'home' as const, active: true },
    { label: 'Read', icon: 'read' as const, active: false },
    { label: 'Quizzes', icon: 'quiz' as const, active: false },
    { label: 'Hymns', icon: 'music' as const, active: false },
    { label: 'Kids', icon: 'kids' as const, active: false },
    { label: 'Devotions', icon: 'devotions' as const, active: false },
  ],
  hello: 'Good evening, friend',
  sub: 'Here is how your reading went this week',
  toggle: ['Week', 'Month'],
  stats: [
    { label: 'Chapters read', value: '47', delta: '+6' },
    { label: 'Days in a row', value: '21', delta: '+3' },
    { label: 'Psalms finished', value: '86%', delta: '+4.2%' },
  ],
  chart: { label: 'Chapters read', range: 'Last 12 days', bars: [38, 52, 44, 66, 58, 74, 62, 86, 71, 92, 80, 100] },
  sideCards: [
    {
      title: 'A habit that compounds',
      body: 'Four readings a week, a quiz on Friday, and the next chapter waiting where you left it.',
      icon: 'flame' as const,
    },
    {
      title: 'Verses you can share',
      body: 'Copy any verse with its reference, or send the whole chapter as a link that opens where you were reading.',
      icon: 'plain' as const,
    },
  ],
}

export const features = {
  eyebrow: 'Features',
  title: 'Quiet tools for better reading',
  lead: 'Everything you read, and everything that helps you keep reading.',
  items: [
    {
      title: 'A plan you can shape',
      body: 'Pick four readings a week, put them in the order that suits you, and drop in a quiz when you want to test the week.',
      href: '/bible',
    },
    {
      title: 'Quizzes that stick',
      body: 'Eight questions, a verse behind every answer, and your best score kept so you can beat it next Sunday.',
      href: '/quizzes',
    },
    {
      title: 'Stories for the small ones',
      body: 'Eight stories told in scenes, a memory verse for each, and a cover-the-words mode for practising them.',
      href: '/kids',
    },
    {
      title: 'See where you slow down',
      body: 'Completion by book, and the chapter you keep stopping at — so you know where to begin again.',
      href: '/devotions',
    },
  ],
}

export const planList = {
  title: 'This week: 4 readings',
  items: [
    { title: 'Psalm 121', meta: '6 verses', kind: 'read' as const },
    { title: 'John 1:1–18', meta: '18 verses', kind: 'read' as const },
    { title: 'The life of Jesus', meta: '8 questions', kind: 'quiz' as const },
    { title: 'Amazing Grace', meta: '4 verses', kind: 'music' as const },
  ],
}

export const quizMock = {
  title: 'Question 3 of 8',
  chip: 'Live quiz',
  question: 'Which book opens with “In the beginning God created”?',
  options: ['Genesis', 'Exodus', 'Job', 'Psalms'],
  answer: 0,
  board: [
    { name: 'Mei Tanaka', pts: 980 },
    { name: 'Ravi Desai', pts: 940 },
    { name: 'Amara Osei', pts: 915 },
  ],
  joinLabel: 'Join code',
  code: 'PSA23',
}

export const storyMock = [
  { title: 'The world God made', meta: '5 scenes · memory verse', icon: 'sun' as const, tone: 'flame' as const },
  { title: 'Noah and the ark', meta: '6 scenes · memory verse', icon: 'cloud' as const, tone: 'plain' as const },
  { title: 'David and the giant', meta: '5 scenes · memory verse', icon: 'shield' as const, tone: 'plain' as const },
]

export const steps = {
  eyebrow: 'How it works',
  title: 'From first verse to daily habit',
  items: [
    {
      step: 'Step 1',
      title: 'Open the text',
      body: 'Pick a book or start with John. The whole King James Version is here, one chapter at a time, with larger type when you want it.',
    },
    {
      step: 'Step 2',
      title: 'Mark what stays',
      body: 'Copy a verse with its reference, keep your place, and read the Psalms aloud the way they were sung.',
    },
    {
      step: 'Step 3',
      title: 'Test what you know',
      body: 'A short quiz after the reading, with the verse behind every answer, and a hymn to finish the evening.',
    },
  ],
  floatCard: { label: 'Now reading', value: 'Psalm 23 · 6 verses' },
}

export const band = {
  title: 'Read together, in your home and your church',
  lead: 'YourBible was built for households and small groups: the same readings, the same songs and the same stories, with nothing to sign up for.',
  points: [
    'A story for every evening',
    'Memory verses with a practice mode',
    'Hymns with the story behind them',
    'No accounts, no advertising',
  ],
  primary: { label: 'Start the kids’ corner', href: '/kids' },
  secondary: { label: 'See the devotions', href: '/devotions' },
}

export const proof = {
  eyebrow: 'Loved by readers',
  title: 'Readers who kept coming back',
  stats: [
    { value: '66', label: 'books, Genesis to Revelation' },
    { value: '1,189', label: 'chapters to read' },
    { value: '31,102', label: 'verses, King James Version' },
    { value: '0', label: 'ads, ever' },
  ],
  quotes: [
    {
      quote:
        '“We moved four small groups onto YourBible in a weekend. People actually finish the reading now, because the next chapter is always where they left it.”',
      name: 'Amara Osei',
      role: 'Small-group leader, Grace Chapel',
      avatar: '/images/avatar-1.jpg',
    },
    {
      quote:
        '“The quizzes showed me how much I had been skimming. I read John again with the questions beside me and it was a different book.”',
      name: 'Tomas Lindqvist',
      role: 'Reads with his family in Uppsala',
      avatar: '/images/avatar-2.jpg',
    },
    {
      quote:
        '“I teach nine-year-olds and I never touch a photocopier. The stories, the memory verses and the songs are already there.”',
      name: 'Mei Tanaka',
      role: 'Sunday school teacher',
      avatar: '/images/avatar-3.jpg',
    },
    {
      quote:
        '“I read Romans every year. Having the whole text, the hymns and a quiet quiz in one place is the first thing that has kept me at it past March.”',
      name: 'Ravi Desai',
      role: 'Reads Romans every year',
      avatar: '/images/avatar-4.jpg',
    },
    {
      quote:
        '“I read the Psalms aloud to my mother every evening. The larger type means she can follow along, and there is nothing blinking for attention.”',
      name: 'Helen Marsh',
      role: 'Retired teacher',
      avatar: '/images/avatar-5.jpg',
    },
  ],
}

export const closing = {
  title: 'Your next chapter could be open by tonight',
  lead: 'Start free with no card. Bring your questions; the text is already here.',
  primary: { label: 'Start reading', href: '/read/john/1' },
  secondary: { label: 'Take a quiz', href: '/quizzes' },
}
