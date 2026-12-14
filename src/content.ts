import site from './site.json'
import promiseData from './promises.json'
import videoData from './promise-videos.json'

/*
  Every word on the site lives here: the brand, the navigation, the verse of
  the day, reading starters, the quiz bank, the hymn library, the children's
  stories and the devotions. Pages only handle layout and interaction.

  Scripture quotations are from the King James Version (public domain).
  Hymn texts are public domain; authors and dates are noted on each page.
*/

export const brand = {
  name: site.name,
  tagline: 'Prayers, songs and Scripture',
  domain: new URL(import.meta.env?.VITE_SITE_URL || site.origin).host,
  publisher: site.name,
  youtube: site.youtube,
  readerName: site.readerName,
  blurb: 'A quiet place to read Scripture, learn the old songs, test what you know and share the stories with the children in your life.',
  description:
    'Read Christian prayers, explore the KJV Bible, enjoy Malayalam devotional songs and play Bible quizzes. Free, with no login required.',
}

export const nav = [
  { label: 'Prayers', href: '/prayers' },
  { label: 'Songs', href: '/songs' },
  { label: 'Read', href: '/read' },
  { label: 'Quizzes', href: '/quizzes' },
  { label: 'Kids', href: '/kids' },
]

/** The study menu in the top bar and the last links in the mobile sheet. */
export const studyNav = [
  { label: 'Books of the Bible', href: '/books', blurb: 'A guide to all 66 books' },
  { label: 'Bible dictionary', href: '/dictionary', blurb: '3,961 entries, A to Z' },
  { label: 'Bible map', href: '/map', blurb: '1,099 places on one map' },
  { label: 'Reading plans', href: '/plans', blurb: 'Eight plans, with progress on this device' },
  { label: 'Devotions', href: '/devotions', blurb: 'Scripture, reflection, prayer and practice' },
  { label: 'Bible studies', href: '/studies', blurb: 'Longer studies on the people and themes of Scripture' },
  { label: 'Bible questions answered', href: '/answers', blurb: 'Short answers with the verses behind them' },
  { label: 'Family activities', href: '/activities', blurb: 'Free activities to read and print' },
  { label: 'About the channel', href: '/about', blurb: 'Our channel, Bible Reader and free resources' },
]

export const footer = {
  blurb:
    'Christian prayers, song lyrics and Bible resources for everyday faith. Read and explore freely without an account.',
  columns: [
    {
      title: 'Songs & lyrics',
      links: [
        { label: 'Christian songs by language', href: '/songs' },
        { label: 'Malayalam Christian songs', href: '/songs/malayalam' },
        { label: 'English Christian songs', href: '/songs/english' },
        { label: 'Hindi Christian songs', href: '/songs/hindi' },
        { label: 'Channel recordings', href: '/songs/channel' },
      ],
    },
    {
      title: 'Read the Bible',
      links: [
        { label: 'The whole Bible', href: '/bible' },
        { label: 'Books of the Bible', href: '/books' },
        { label: 'Bible dictionary', href: '/dictionary' },
        { label: 'Bible map', href: '/map' },
        { label: 'Where to start', href: '/bible#start-here' },
      ],
    },
    {
      title: 'Grow in Scripture',
      links: [
        { label: 'Bible verses by topic', href: '/topics' },
        { label: 'Reading plans', href: '/plans' },
        { label: 'Devotions', href: '/devotions' },
        { label: 'Bible studies', href: '/studies' },
        { label: 'Bible questions answered', href: '/answers' },
        { label: 'Quizzes', href: '/quizzes' },
      ],
    },
    {
      title: 'Prayer & family',
      links: [
        { label: 'Kids’ Bible stories', href: '/kids' },
        { label: 'Prayers', href: '/prayers' },
        { label: 'Family activities', href: '/activities' },
        { label: 'About Prayers With Promises', href: '/about' },
      ],
    },
  ],
  newsletter: {
    title: 'Your next quiet moment',
    body: 'Explore a prayer, continue your reading, or save something for later. Everything is open without an account.',
  },
  legal: 'Scripture: King James Version. Hymn sources are noted on each page. Original prayers and reflections: Prayers With Promises.',
}

export const images = {
  hero: '/images/hero.webp',
  kids: '/images/kids.webp',
}

/* ------------------------------------------------------------------ */
/* Short readings                                                      */
/* ------------------------------------------------------------------ */

export type Passage = { text: string; ref: string; href: string }

export const verseOfDay: Passage[] = [
  {
    text: 'Thy word is a lamp unto my feet, and a light unto my path.',
    ref: 'Psalm 119:105',
    href: '/bible/psalms/119',
  },
  {
    text: 'The LORD is my shepherd; I shall not want.',
    ref: 'Psalm 23:1',
    href: '/bible/psalms/23',
  },
  {
    text: 'Be still, and know that I am God.',
    ref: 'Psalm 46:10',
    href: '/bible/psalms/46',
  },
  {
    text: 'They that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.',
    ref: 'Isaiah 40:31',
    href: '/bible/isaiah/40',
  },
  {
    text: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.',
    ref: 'Matthew 11:28',
    href: '/bible/matthew/11',
  },
  {
    text: 'And we know that all things work together for good to them that love God.',
    ref: 'Romans 8:28',
    href: '/bible/romans/8',
  },
  {
    text: 'For God so loved the world, that he gave his only begotten Son.',
    ref: 'John 3:16',
    href: '/bible/john/3',
  },
  {
    text: 'The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy.',
    ref: 'Zephaniah 3:17',
    href: '/bible/zephaniah/3',
  },
  {
    text: 'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?',
    ref: 'Micah 6:8',
    href: '/bible/micah/6',
  },
  {
    text: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning.',
    ref: 'Lamentations 3:22–23',
    href: '/bible/lamentations/3',
  },
  {
    text: 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you.',
    ref: 'John 14:27',
    href: '/bible/john/14',
  },
  {
    text: 'I will praise thee; for I am fearfully and wonderfully made.',
    ref: 'Psalm 139:14',
    href: '/bible/psalms/139',
  },
]

/** A stable "verse of the day" — same verse for everyone, all day. */
export function todayVerse(date = new Date()): Passage {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86_400_000)
  return verseOfDay[day % verseOfDay.length]
}

/* ------------------------------------------------------------------ */
/* Promise for today                                                   */
/* ------------------------------------------------------------------ */

export type DailyPromise = {
  /** The need the promise speaks to, e.g. "When you are afraid". */
  theme: string
  /** The King James Version words, quoted exactly. */
  text: string
  ref: string
  href: string
  /** One short original prayer. */
  prayer: string
  /* Where the quotation comes from, used by the build and content check. */
  book: string
  chapter: number
  from: number
  to?: number
}

/* 365 promises, one for each day. Generated by `npm run build:promises` from
   the owner's themes and the local King James Version; never edit this file. */
export const promises: DailyPromise[] = promiseData

/** "Friday 12 December" — in UTC, so the built page and the browser agree. */
export function dateLabel(date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(date)
}

/** A stable "promise of the day" — the same promise for everyone, all day. */
export function todayPromise(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86_400_000)
  const index = (day - 1) % promises.length
  return { promise: promises[index], index, total: promises.length, date: dateLabel(date) }
}

export type PromiseVideo = { id: string; title: string; date: string; isToday: boolean }

/** Short prayer films, keyed by their publish date (UTC). */
const promiseVideos: Record<string, { id: string; title: string }> = videoData

/**
  The short prayer for a date. Before a new film is published, the most recent
  one stays here, so the section always has a video and picks up each new film
  on its own date. Update src/promise-videos.json when a film goes public.
*/
export function promiseVideo(date = new Date()): PromiseVideo | null {
  const today = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())).toISOString().slice(0, 10)
  const dates = Object.keys(promiseVideos).sort()
  const day = promiseVideos[today] ? today : dates.filter((d) => d < today).pop()
  if (!day) return null
  return { ...promiseVideos[day], date: day, isToday: day === today }
}

export const startHere = [
  {
    title: 'The Gospel of John',
    href: '/bible/john/1',
    book: 'John',
    chapters: 21,
    blurb: 'The best place to meet Jesus. Begin with the Word made flesh and read one chapter a day.',
    minutes: 8,
  },
  {
    title: 'Psalm 23',
    href: '/bible/psalms/23',
    book: 'Psalms',
    chapters: 150,
    blurb: 'Six verses, a whole lifetime of comfort. The shepherd psalm, read slowly.',
    minutes: 2,
  },
  {
    title: 'Genesis 1',
    href: '/bible/genesis/1',
    book: 'Genesis',
    chapters: 50,
    blurb: 'Where everything begins: light, sky, sea, and a world called good.',
    minutes: 5,
  },
  {
    title: 'Romans 8',
    href: '/bible/romans/8',
    book: 'Romans',
    chapters: 16,
    blurb: 'No condemnation, adoption, hope, and nothing that can separate us from love.',
    minutes: 7,
  },
] as const

export const readingTips = [
  'Read a paragraph twice: once for the words, once for the sense.',
  'Keep a notebook. Write one line you want to carry into the day.',
  'Read the Psalms out loud. They were sung before they were printed.',
  'When a passage is difficult, read the verses around it before reaching for a commentary.',
]

/* ------------------------------------------------------------------ */
/* Quizzes                                                             */
/* ------------------------------------------------------------------ */

export type Tone = 'sage' | 'gold' | 'rose' | 'sky' | 'plum'

export type QuizCategory = 'Old Testament' | 'New Testament' | 'People' | 'Wisdom' | 'Kids' | 'Hymns'

export type Question = {
  q: string
  options: string[]
  answer: number
  ref: string
  note?: string
}

export type Quiz = {
  slug: string
  title: string
  blurb: string
  category: QuizCategory
  level: 'Easy' | 'Medium' | 'Hard'
  minutes: number
  tone: Tone
  questions: Question[]
}

export const quizCategories: QuizCategory[] = ['Old Testament', 'New Testament', 'People', 'Wisdom', 'Kids', 'Hymns']

export const quizzes: Quiz[] = [
  {
    slug: 'the-life-of-jesus',
    title: 'The life of Jesus',
    blurb: 'Bethlehem to the empty tomb: the story the Gospels tell, in eight questions.',
    category: 'New Testament',
    level: 'Easy',
    minutes: 4,
    tone: 'sage',
    questions: [
      { q: 'In which town was Jesus born?', options: ['Bethlehem', 'Nazareth', 'Jerusalem', 'Capernaum'], answer: 0, ref: 'Luke 2:4–7', note: 'Joseph and Mary travelled to Bethlehem for the census, and there she brought forth her firstborn son.' },
      { q: 'Who baptised Jesus in the river Jordan?', options: ['Peter', 'John the Baptist', 'Andrew', 'Zechariah'], answer: 1, ref: 'Matthew 3:13–17', note: 'John at first refused, saying he had need to be baptised of Jesus. Jesus answered, “Suffer it to be so now.”' },
      { q: 'How many disciples did Jesus choose to be with him?', options: ['Seven', 'Ten', 'Twelve', 'Seventy'], answer: 2, ref: 'Luke 6:13', note: 'He also sent out seventy others, but the twelve are the ones he named apostles and kept close.' },
      { q: 'What was Jesus’ first recorded miracle?', options: ['Healing a leper', 'Turning water into wine', 'Walking on water', 'Feeding five thousand'], answer: 1, ref: 'John 2:1–11', note: 'At the wedding in Cana, six stone waterpots became wine, and his disciples believed on him.' },
      { q: 'Which disciple walked on the water toward Jesus?', options: ['John', 'Thomas', 'Peter', 'James'], answer: 2, ref: 'Matthew 14:29', note: 'Peter walked — and began to sink when he saw the wind — and Jesus caught him.' },
      { q: 'Whom did Jesus raise after four days in the tomb?', options: ['Jairus’ daughter', 'Lazarus', 'the widow’s son', 'Tabitha'], answer: 1, ref: 'John 11:39–44', note: 'Martha warned that he had been dead four days. Jesus cried with a loud voice, “Lazarus, come forth.”' },
      { q: 'What are the two greatest commandments?', options: ['Love God; love your neighbour', 'Fast and pray', 'Honour your parents', 'Keep the Sabbath'], answer: 0, ref: 'Matthew 22:37–39', note: 'On these two hang all the law and the prophets.' },
      { q: 'On which day did Jesus rise from the dead?', options: ['The next morning', 'The second day', 'The third day', 'The seventh day'], answer: 2, ref: 'Luke 24:7', note: 'The first day of the week, while it was yet dark, the women found the stone rolled away.' },
    ],
  },
  {
    slug: 'genesis-in-the-beginning',
    title: 'Genesis: in the beginning',
    blurb: 'Creation, the garden, the flood and a family learning to trust a promise.',
    category: 'Old Testament',
    level: 'Easy',
    minutes: 4,
    tone: 'gold',
    questions: [
      { q: 'What did God create on the first day?', options: ['Light', 'The sea', 'Birds', 'Man'], answer: 0, ref: 'Genesis 1:3', note: '“And God said, Let there be light: and there was light.”' },
      { q: 'What was the garden called where Adam and Eve lived?', options: ['Gethsemane', 'Eden', 'Shiloh', 'Sinai'], answer: 1, ref: 'Genesis 2:8' },
      { q: 'Who was told to build the ark?', options: ['Methuselah', 'Abraham', 'Noah', 'Enoch'], answer: 2, ref: 'Genesis 6:13–14' },
      { q: 'What sign did God set in the cloud after the flood?', options: ['A star', 'A rainbow', 'A pillar of fire', 'A dove'], answer: 1, ref: 'Genesis 9:13', note: 'A bow in the cloud, a token of the covenant between God and every living creature.' },
      { q: 'What did God ask Abraham to leave?', options: ['His family and country', 'His flocks', 'His name', 'His tent'], answer: 0, ref: 'Genesis 12:1', note: '“Get thee out of thy country… unto a land that I will shew thee.”' },
      { q: 'Whose coat of many colours is famous?', options: ['Isaac’s', 'Jacob’s', 'Joseph’s', 'Judah’s'], answer: 2, ref: 'Genesis 37:3' },
      { q: 'What did Joseph’s brothers do to him?', options: ['Made him king', 'Sold him into slavery', 'Sent him home', 'Gave him a field'], answer: 1, ref: 'Genesis 37:28', note: 'Years later Joseph said, “Ye thought evil against me; but God meant it unto good.” (50:20)' },
      { q: 'What did God do on the seventh day?', options: ['He rested', 'He made the stars', 'He made man', 'He planted the garden'], answer: 0, ref: 'Genesis 2:2' },
    ],
  },
  {
    slug: 'exodus-and-the-wilderness',
    title: 'Exodus and the wilderness',
    blurb: 'A burning bush, ten plagues, a parted sea and forty years of manna.',
    category: 'Old Testament',
    level: 'Medium',
    minutes: 5,
    tone: 'rose',
    questions: [
      { q: 'Who found Moses in the basket among the reeds?', options: ['Pharaoh’s daughter', 'Miriam', 'Jochebed', 'Zipporah'], answer: 0, ref: 'Exodus 2:5' },
      { q: 'From what did God speak to Moses in the wilderness?', options: ['A whirlwind', 'A burning bush', 'A pillar of cloud', 'A rock'], answer: 1, ref: 'Exodus 3:2', note: 'The bush burned with fire, and was not consumed.' },
      { q: 'How many plagues struck Egypt?', options: ['Seven', 'Ten', 'Twelve', 'Forty'], answer: 1, ref: 'Exodus 7–12' },
      { q: 'Which sea parted for the children of Israel?', options: ['The Dead Sea', 'The Sea of Galilee', 'The Red Sea', 'The Mediterranean'], answer: 2, ref: 'Exodus 14:21' },
      { q: 'What food appeared on the ground each morning?', options: ['Manna', 'Barley loaves', 'Figs', 'Quail only'], answer: 0, ref: 'Exodus 16:15', note: 'Israel asked, “What is it?” — manna means exactly that. Quail came in the evening.' },
      { q: 'Where did Moses receive the Ten Commandments?', options: ['Mount Carmel', 'Mount Sinai', 'Mount Zion', 'Mount Nebo'], answer: 1, ref: 'Exodus 19:20' },
      { q: 'What did Israel make while Moses was on the mountain?', options: ['A golden calf', 'A bronze serpent', 'An ark', 'A temple'], answer: 0, ref: 'Exodus 32:4' },
      { q: 'How long did Israel wander in the wilderness?', options: ['Seven years', 'Twenty years', 'Forty years', 'Seventy years'], answer: 2, ref: 'Numbers 14:33' },
    ],
  },
  {
    slug: 'kings-and-prophets',
    title: 'Kings and prophets',
    blurb: 'Samuel, David, Solomon, Elijah, Daniel and the voices that would not be quiet.',
    category: 'Old Testament',
    level: 'Medium',
    minutes: 5,
    tone: 'plum',
    questions: [
      { q: 'Who anointed David to be king?', options: ['Nathan', 'Samuel', 'Eli', 'Saul'], answer: 1, ref: '1 Samuel 16:13' },
      { q: 'What did David take into battle against Goliath?', options: ['A sword and shield', 'A sling and a stone', 'A spear', 'A chariot'], answer: 1, ref: '1 Samuel 17:49' },
      { q: 'Which king asked God for wisdom?', options: ['David', 'Hezekiah', 'Solomon', 'Josiah'], answer: 2, ref: '1 Kings 3:9' },
      { q: 'Which prophet was fed by ravens at the brook Cherith?', options: ['Elisha', 'Elijah', 'Isaiah', 'Amos'], answer: 1, ref: '1 Kings 17:4–6' },
      { q: 'Which prophet was thrown into a den of lions?', options: ['Daniel', 'Jeremiah', 'Ezekiel', 'Habakkuk'], answer: 0, ref: 'Daniel 6:16' },
      { q: 'Who was swallowed by a great fish?', options: ['Jonah', 'Job', 'Hosea', 'Joel'], answer: 0, ref: 'Jonah 1:17' },
      { q: 'Which prophet saw a valley of dry bones come alive?', options: ['Isaiah', 'Ezekiel', 'Zechariah', 'Malachi'], answer: 1, ref: 'Ezekiel 37:1–14' },
      { q: 'Who led Israel after Moses died?', options: ['Caleb', 'Aaron', 'Joshua', 'Eleazar'], answer: 2, ref: 'Joshua 1:1–2' },
    ],
  },
  {
    slug: 'women-of-the-bible',
    title: 'Women of the Bible',
    blurb: 'Ruth, Esther, Hannah, Mary and the others whose courage carried the story.',
    category: 'People',
    level: 'Medium',
    minutes: 5,
    tone: 'rose',
    questions: [
      { q: 'Who said, “Whither thou goest, I will go”?', options: ['Naomi', 'Ruth', 'Orpah', 'Esther'], answer: 1, ref: 'Ruth 1:16' },
      { q: 'Who was the mother of Isaac?', options: ['Sarah', 'Hagar', 'Rebekah', 'Leah'], answer: 0, ref: 'Genesis 21:2', note: 'She laughed at the promise — and named her son Isaac, “he laughs.”' },
      { q: 'Who hid the Israelite spies in Jericho?', options: ['Deborah', 'Rahab', 'Jael', 'Abigail'], answer: 1, ref: 'Joshua 2:4' },
      { q: 'Which prophet judged Israel alongside Barak?', options: ['Deborah', 'Huldah', 'Miriam', 'Anna'], answer: 0, ref: 'Judges 4:8–9' },
      { q: 'Who anointed Jesus’ feet with costly ointment at Bethany?', options: ['Martha', 'Mary of Bethany', 'Mary Magdalene', 'Salome'], answer: 1, ref: 'John 12:3' },
      { q: 'Who was the first to see the risen Jesus?', options: ['Peter', 'John', 'Mary Magdalene', 'Thomas'], answer: 2, ref: 'John 20:14–16' },
      { q: 'Which queen risked her life to plead for her people?', options: ['Esther', 'Bathsheba', 'Jezebel', 'Vashti'], answer: 0, ref: 'Esther 4:16', note: '“If I perish, I perish.”' },
      { q: 'Who was the mother of Samuel?', options: ['Hannah', 'Peninnah', 'Abigail', 'Michal'], answer: 0, ref: '1 Samuel 1:20' },
    ],
  },
  {
    slug: 'psalms-and-proverbs',
    title: 'Psalms and Proverbs',
    blurb: 'The lines you already half know, from the Bible’s songbook and its book of sense.',
    category: 'Wisdom',
    level: 'Medium',
    minutes: 4,
    tone: 'sage',
    questions: [
      { q: 'Which psalm begins, “The LORD is my shepherd”?', options: ['Psalm 1', 'Psalm 23', 'Psalm 91', 'Psalm 100'], answer: 1, ref: 'Psalm 23:1' },
      { q: '“Thy word is a lamp unto my feet” comes from which psalm?', options: ['Psalm 19', 'Psalm 46', 'Psalm 119', 'Psalm 139'], answer: 2, ref: 'Psalm 119:105' },
      { q: 'Which psalm says, “Be still, and know that I am God”?', options: ['Psalm 46', 'Psalm 51', 'Psalm 90', 'Psalm 121'], answer: 0, ref: 'Psalm 46:10' },
      { q: 'Who is traditionally credited with most of the psalms?', options: ['Solomon', 'David', 'Asaph', 'Moses'], answer: 1, ref: '2 Samuel 23:1' },
      { q: '“A soft answer turneth away wrath” is from which book?', options: ['Ecclesiastes', 'Job', 'Proverbs', 'Isaiah'], answer: 2, ref: 'Proverbs 15:1' },
      { q: '“Trust in the LORD with all thine heart” is followed by which line?', options: ['And lean not unto thine own understanding', 'And he shall direct thy paths', 'Fear not, little flock', 'Wait on the Lord'], answer: 0, ref: 'Proverbs 3:5', note: 'The next line is “In all thy ways acknowledge him, and he shall direct thy paths.”' },
      { q: 'According to Proverbs, “the fear of the LORD is the beginning of…”', options: ['Wisdom', 'Wealth', 'Long life', 'Peace'], answer: 0, ref: 'Proverbs 9:10' },
      { q: '“A merry heart doeth good like a medicine” is from Proverbs.', options: ['True', 'False'], answer: 0, ref: 'Proverbs 17:22' },
    ],
  },
  {
    slug: 'the-early-church',
    title: 'The early church',
    blurb: 'Pentecost, persecution, a blinding light on the Damascus road and the gospel going west.',
    category: 'New Testament',
    level: 'Medium',
    minutes: 5,
    tone: 'sky',
    questions: [
      { q: 'On what day did the Holy Spirit fill the disciples in Jerusalem?', options: ['Passover', 'Pentecost', 'Tabernacles', 'The Sabbath'], answer: 1, ref: 'Acts 2:1–4' },
      { q: 'Who preached the sermon that followed?', options: ['Peter', 'John', 'James', 'Stephen'], answer: 0, ref: 'Acts 2:14' },
      { q: 'Who was the first Christian martyr?', options: ['Stephen', 'James', 'Philip', 'Barnabas'], answer: 0, ref: 'Acts 7:59–60' },
      { q: 'Who was struck blind on the road to Damascus?', options: ['Ananias', 'Saul', 'Silas', 'Lydia'], answer: 1, ref: 'Acts 9:3–9' },
      { q: 'What did Peter see in his vision at Joppa?', options: ['A ladder to heaven', 'A sheet of unclean animals', 'A rushing wind', 'A burning coal'], answer: 1, ref: 'Acts 10:11–12' },
      { q: 'Who travelled with Paul on his first missionary journey?', options: ['Barnabas', 'Silas', 'Timothy', 'Luke'], answer: 0, ref: 'Acts 13:2' },
      { q: 'Where were the disciples first called Christians?', options: ['Jerusalem', 'Antioch', 'Corinth', 'Rome'], answer: 1, ref: 'Acts 11:26' },
      { q: 'What opened the prison at Philippi for Paul and Silas?', options: ['An angel', 'An earthquake', 'A bribe', 'A storm'], answer: 1, ref: 'Acts 16:26' },
    ],
  },
  {
    slug: 'noah-and-the-ark',
    title: 'Noah and the ark',
    blurb: 'A big boat, a lot of animals and a promise written in the sky. Made for young readers.',
    category: 'Kids',
    level: 'Easy',
    minutes: 3,
    tone: 'sky',
    questions: [
      { q: 'What did God tell Noah to build?', options: ['A big boat', 'A tall tower', 'A stone house', 'A bridge'], answer: 0, ref: 'Genesis 6:14' },
      { q: 'How many of each kind of animal went into the ark?', options: ['One', 'Two', 'Ten', 'Seven'], answer: 1, ref: 'Genesis 7:9', note: 'Two of each kind came to Noah, male and female. Clean animals came in sevens.' },
      { q: 'How many days and nights did it rain?', options: ['Seven', 'Twelve', 'Forty', 'One hundred'], answer: 2, ref: 'Genesis 7:12' },
      { q: 'Which bird came back with an olive leaf?', options: ['A raven', 'A dove', 'An eagle', 'A sparrow'], answer: 1, ref: 'Genesis 8:11' },
      { q: 'What did God put in the sky as a promise?', options: ['A rainbow', 'A cloud', 'A star', 'The sun'], answer: 0, ref: 'Genesis 9:13' },
      { q: 'Who shut the door of the ark?', options: ['Noah', 'His sons', 'God', 'The angels'], answer: 2, ref: 'Genesis 7:16' },
    ],
  },
  {
    slug: 'bible-animals',
    title: 'Bible animals',
    blurb: 'Donkeys that talk, ravens that deliver and a fish with a very unusual job.',
    category: 'Kids',
    level: 'Easy',
    minutes: 3,
    tone: 'gold',
    questions: [
      { q: 'Which animal spoke to Balaam on the road?', options: ['A donkey', 'A camel', 'A sheep', 'A lion'], answer: 0, ref: 'Numbers 22:28' },
      { q: 'What happened to Jonah after he ran away?', options: ['A great fish swallowed him', 'He was lost at sea', 'He flew home', 'He hid in a cave'], answer: 0, ref: 'Jonah 1:17' },
      { q: 'Which birds brought Elijah bread and meat?', options: ['Doves', 'Ravens', 'Eagles', 'Sparrows'], answer: 1, ref: '1 Kings 17:6' },
      { q: 'Which animal did Jesus ride into Jerusalem?', options: ['A horse', 'A camel', 'A donkey', 'An ox'], answer: 2, ref: 'Matthew 21:7' },
      { q: 'What did the shepherd leave the ninety-nine sheep to find?', options: ['One lost sheep', 'A wolf', 'Water', 'His staff'], answer: 0, ref: 'Luke 15:4' },
      { q: 'What did the father kill to celebrate his son’s return?', options: ['A fatted calf', 'A lamb', 'A goat', 'Two doves'], answer: 0, ref: 'Luke 15:23' },
    ],
  },
  {
    slug: 'hymns-and-their-stories',
    title: 'Hymns and their stories',
    blurb: 'Who wrote “Amazing Grace”? Where was “Silent Night” first sung? Test the songbook.',
    category: 'Hymns',
    level: 'Medium',
    minutes: 4,
    tone: 'plum',
    questions: [
      { q: 'Who wrote the words of “Amazing Grace”?', options: ['John Newton', 'Isaac Watts', 'Charles Wesley', 'Fanny Crosby'], answer: 0, ref: 'John Newton, 1779', note: 'A former slave-ship captain, Newton wrote it for his New Year’s Day sermon in Olney.' },
      { q: '“It is well with my soul” was written by which grieving father?', options: ['Horatio Spafford', 'Philip Bliss', 'Ira Sankey', 'William Cowper'], answer: 0, ref: 'Horatio Spafford, 1873' },
      { q: 'Which hymn begins, “Holy, holy, holy! Lord God Almighty”?', options: ['Holy, Holy, Holy', 'Immortal, Invisible', 'Praise, My Soul', 'All Creatures'], answer: 0, ref: 'Reginald Heber, 1826' },
      { q: 'Who wrote “Come, thou Fount of every blessing”?', options: ['Robert Robinson', 'John Wesley', 'Edward Mote', 'Joseph Scriven'], answer: 0, ref: 'Robert Robinson, 1758' },
      { q: '“Be Thou my Vision” is an ancient hymn from which country?', options: ['Ireland', 'England', 'Scotland', 'Wales'], answer: 0, ref: 'Ireland, translated 1912', note: 'Its Irish text is attributed to the sixth century; Mary Byrne translated it and Eleanor Hull versified it.' },
      { q: 'Who wrote “Great is thy faithfulness”?', options: ['Thomas Chisholm', 'Fanny Crosby', 'Horatius Bonar', 'William Bradbury'], answer: 0, ref: 'Thomas Chisholm, 1923', note: 'Chisholm wrote it in Vineland, New Jersey, drawing on Lamentations 3:23.' },
      { q: 'In which country was “Silent Night” first sung?', options: ['Austria', 'Germany', 'Switzerland', 'Italy'], answer: 0, ref: 'Oberndorf, Austria, 1818' },
      { q: 'Who wrote the words of “Joy to the World”?', options: ['Isaac Watts', 'George Handel', 'Lowell Mason', 'Charles Wesley'], answer: 0, ref: 'Isaac Watts, 1719' },
    ],
  },
]

export function quizBySlug(slug: string) {
  return quizzes.find((q) => q.slug === slug)
}

/* ------------------------------------------------------------------ */
/* Hymns                                                               */
/* ------------------------------------------------------------------ */

export type Song = {
  slug: string
  title: string
  author: string
  year: string
  scripture: { ref: string; href: string }
  themes: string[]
  story: string
  verses: string[]
  refrain?: string
}

export const songThemes = ['Grace', 'Worship', 'Comfort', 'Christmas', 'Devotion'] as const

export const songs: Song[] = [
  {
    slug: 'amazing-grace',
    title: 'Amazing Grace',
    author: 'John Newton',
    year: '1779',
    scripture: { ref: 'Ephesians 2:8', href: '/bible/ephesians/2' },
    themes: ['Grace', 'Comfort'],
    story:
      'John Newton spent his twenties at sea, in the slave trade and in his own words “a servant of slaves.” In a violent storm off Ireland he cried out to God, and everything began to change. He was ordained in 1764 and wrote this hymn for his congregation at Olney. It is the plainest description of grace ever put to music: a wretch, found.',
    verses: [
      `Amazing grace! how sweet the sound,
that saved a wretch like me!
I once was lost, but now am found,
was blind, but now I see.`,
      `’Twas grace that taught my heart to fear,
and grace my fears relieved;
how precious did that grace appear
the hour I first believed!`,
      `Through many dangers, toils and snares
I have already come;
’tis grace hath brought me safe thus far,
and grace will lead me home.`,
      `The Lord has promised good to me,
his word my hope secures;
he will my shield and portion be
as long as life endures.`,
      `Yea, when this flesh and heart shall fail,
and mortal life shall cease,
I shall possess within the veil
a life of joy and peace.`,
      `When we’ve been there ten thousand years,
bright shining as the sun,
we’ve no less days to sing God’s praise
than when we’d first begun.`,
    ],
  },
  {
    slug: 'holy-holy-holy',
    title: 'Holy, Holy, Holy',
    author: 'Reginald Heber',
    year: '1826',
    scripture: { ref: 'Isaiah 6:3', href: '/bible/isaiah/6' },
    themes: ['Worship'],
    story:
      'Reginald Heber was a country vicar and later a missionary bishop in India, where he died at forty-three. This hymn takes its refrain straight from the seraphim in Isaiah’s vision and from the song of the four living creatures in Revelation 4. It is the hymn of the Trinity, sung on Trinity Sunday in churches around the world.',
    verses: [
      `Holy, holy, holy! Lord God Almighty!
Early in the morning our song shall rise to thee;
holy, holy, holy! merciful and mighty!
God in three Persons, blessèd Trinity!`,
      `Holy, holy, holy! all the saints adore thee,
casting down their golden crowns around the glassy sea;
cherubim and seraphim falling down before thee,
which wert, and art, and evermore shalt be.`,
      `Holy, holy, holy! though the darkness hide thee,
though the eye of sinful man thy glory may not see,
only thou art holy; there is none beside thee,
perfect in power, in love, and purity.`,
      `Holy, holy, holy! Lord God Almighty!
all thy works shall praise thy name, in earth, and sky, and sea;
holy, holy, holy! merciful and mighty!
God in three Persons, blessèd Trinity!`,
    ],
  },
  {
    slug: 'it-is-well',
    title: 'It Is Well with My Soul',
    author: 'Horatio G. Spafford',
    year: '1873',
    scripture: { ref: 'Psalm 46:1–3', href: '/bible/psalms/46' },
    themes: ['Comfort', 'Grace'],
    story:
      'Horatio Spafford was a Chicago lawyer who lost most of his fortune in the great fire of 1871, and then lost his four daughters when the ship carrying them to Europe sank. Sailing past the place where they drowned, he wrote the first verse on a scrap of paper. Philip Bliss later set it to music. The hymn does not explain grief away; it sets grief beside a deeper certainty.',
    refrain: `It is well with my soul,
it is well, it is well with my soul.`,
    verses: [
      `When peace like a river attendeth my way,
when sorrows like sea billows roll;
whatever my lot, thou hast taught me to say,
it is well, it is well with my soul.`,
      `Though Satan should buffet, though trials should come,
let this blest assurance control,
that Christ hath regarded my helpless estate,
and hath shed his own blood for my soul.`,
      `My sin — oh, the bliss of this glorious thought! —
my sin, not in part but the whole,
is nailed to the cross, and I bear it no more;
praise the Lord, praise the Lord, O my soul!`,
      `And, Lord, haste the day when the faith shall be sight,
the clouds be rolled back as a scroll,
the trump shall resound, and the Lord shall descend;
even so, it is well with my soul.`,
    ],
  },
  {
    slug: 'come-thou-fount',
    title: 'Come, Thou Fount of Every Blessing',
    author: 'Robert Robinson',
    year: '1758',
    scripture: { ref: 'Psalm 42:1', href: '/bible/psalms/42' },
    themes: ['Grace', 'Devotion'],
    story:
      'Robert Robinson was a wild young man in London when a fortune-teller told him he would live to see many sorrows. He went to hear George Whitefield preach, chiefly to mock, and left converted. He wrote this hymn at twenty-two. The line about an “Ebenezer” — a stone of help — comes from 1 Samuel 7, where Samuel raises a memorial after God delivers Israel.',
    verses: [
      `Come, thou Fount of every blessing,
tune my heart to sing thy grace;
streams of mercy, never ceasing,
call for songs of loudest praise.
Teach me some melodious sonnet,
sung by flaming tongues above;
praise the mount! I’m fixed upon it,
mount of thy redeeming love.`,
      `Here I raise mine Ebenezer;
hither by thy help I’m come;
and I hope, by thy good pleasure,
safely to arrive at home.
Jesus sought me when a stranger,
wandering from the fold of God;
he, to rescue me from danger,
interposed his precious blood.`,
      `O to grace how great a debtor
daily I’m constrained to be!
Let thy goodness, like a fetter,
bind my wandering heart to thee.
Prone to wander, Lord, I feel it,
prone to leave the God I love;
here’s my heart, O take and seal it,
seal it for thy courts above.`,
    ],
  },
  {
    slug: 'be-thou-my-vision',
    title: 'Be Thou My Vision',
    author: 'Irish, trans. Mary Byrne & Eleanor Hull',
    year: '1912',
    scripture: { ref: 'Psalm 27:1', href: '/bible/psalms/27' },
    themes: ['Devotion', 'Worship'],
    story:
      'The oldest layers of this hymn are Irish and possibly sixth-century, attributed to Saint Dallán Forgaill. Mary Byrne, a scholar of Old Irish, translated the text in 1905; Eleanor Hull put it into verse in 1912. The old monks sang it as a prayer for the one thing that orders all other things.',
    verses: [
      `Be thou my Vision, O Lord of my heart;
naught be all else to me, save that thou art;
thou my best thought by day or by night,
waking or sleeping, thy presence my light.`,
      `Be thou my Wisdom, and thou my true Word;
I ever with thee and thou with me, Lord;
thou my great Father, I thy true son;
thou in me dwelling, and I with thee one.`,
      `Be thou my battle shield, sword for the fight;
be thou my dignity, thou my delight;
thou my soul’s shelter, thou my high tower:
raise thou me heavenward, O Power of my power.`,
      `Riches I heed not, nor man’s empty praise;
thou mine inheritance, now and always;
thou and thou only, first in my heart,
high King of heaven, my treasure thou art.`,
      `High King of heaven, my victory won,
may I reach heaven’s joys, O bright heaven’s Sun!
Heart of my own heart, whatever befall,
still be my Vision, O Ruler of all.`,
    ],
  },
  {
    slug: 'great-is-thy-faithfulness',
    title: 'Great Is Thy Faithfulness',
    author: 'Thomas O. Chisholm',
    year: '1923',
    scripture: { ref: 'Lamentations 3:22–23', href: '/bible/lamentations/3' },
    themes: ['Grace', 'Comfort'],
    story:
      'Thomas Chisholm wrote the words in 1923 in Vineland, New Jersey, and sent them to his friend William Runyan, who composed the tune. Chisholm said the hymn came out of “the book of Lamentations and a lifetime of ordinary mercies.” It became famous through the Moody Bible Institute radio broadcasts.',
    refrain: `Great is thy faithfulness! Great is thy faithfulness!
Morning by morning new mercies I see;
all I have needed thy hand hath provided —
great is thy faithfulness, Lord, unto me!`,
    verses: [
      `Great is thy faithfulness, O God my Father,
there is no shadow of turning with thee;
thou changest not, thy compassions, they fail not;
as thou hast been thou forever wilt be.`,
      `Summer and winter and springtime and harvest,
sun, moon and stars in their courses above
join with all nature in manifold witness
to thy great faithfulness, mercy and love.`,
      `Pardon for sin and a peace that endureth,
thine own dear presence to cheer and to guide;
strength for today and bright hope for tomorrow,
blessings all mine, with ten thousand beside!`,
    ],
  },
  {
    slug: 'blessed-assurance',
    title: 'Blessed Assurance',
    author: 'Fanny Crosby',
    year: '1873',
    scripture: { ref: 'Hebrews 10:22', href: '/bible/hebrews/10' },
    themes: ['Grace', 'Worship'],
    story:
      'Fanny Crosby lost her sight in infancy and wrote more than eight thousand hymns. She was visiting her friend Phoebe Knapp when Knapp played a tune and asked, “What does this say to you?” Crosby answered at once, “Blessed assurance, Jesus is mine.” The whole hymn was finished that afternoon.',
    refrain: `This is my story, this is my song,
praising my Saviour all the day long;
this is my story, this is my song,
praising my Saviour all the day long.`,
    verses: [
      `Blessèd assurance, Jesus is mine!
O what a foretaste of glory divine!
Heir of salvation, purchase of God,
born of his Spirit, washed in his blood.`,
      `Perfect submission, perfect delight,
visions of rapture now burst on my sight;
angels descending bring from above
echoes of mercy, whispers of love.`,
      `Perfect submission, all is at rest,
I in my Saviour am happy and blest;
watching and waiting, looking above,
filled with his goodness, lost in his love.`,
    ],
  },
  {
    slug: 'what-a-friend',
    title: 'What a Friend We Have in Jesus',
    author: 'Joseph M. Scriven',
    year: '1855',
    scripture: { ref: '1 Peter 5:7', href: '/bible/1-peter/5' },
    themes: ['Comfort', 'Devotion'],
    story:
      'Joseph Scriven was born in Ireland and emigrated to Canada after his fiancée drowned the night before their wedding. He spent his life doing small kindnesses for neighbours, and wrote this poem to comfort his mother in Ireland. He never intended it for publication; a neighbour found it and sent it to a magazine.',
    verses: [
      `What a friend we have in Jesus,
all our sins and griefs to bear!
What a privilege to carry
everything to God in prayer!
O what peace we often forfeit,
O what needless pain we bear,
all because we do not carry
everything to God in prayer!`,
      `Have we trials and temptations?
Is there trouble anywhere?
We should never be discouraged;
take it to the Lord in prayer.
Can we find a friend so faithful
who will all our sorrows share?
Jesus knows our every weakness;
take it to the Lord in prayer.`,
      `Are we weak and heavy laden,
cumbered with a load of care?
Precious Saviour, still our refuge —
take it to the Lord in prayer.
Do thy friends despise, forsake thee?
Take it to the Lord in prayer;
in his arms he’ll take and shield thee,
thou wilt find a solace there.`,
    ],
  },
  {
    slug: 'rock-of-ages',
    title: 'Rock of Ages',
    author: 'Augustus Toplady',
    year: '1763',
    scripture: { ref: 'Exodus 33:22', href: '/bible/exodus/33' },
    themes: ['Grace', 'Comfort'],
    story:
      'Augustus Toplady was caught in a storm in the Mendip Hills and sheltered in a cleft of a limestone gorge. The image behind the hymn is Moses hidden in the rock while God’s glory passes by. Toplady was a sharp-tongued controversialist; this hymn is the opposite — a man with empty hands.',
    verses: [
      `Rock of Ages, cleft for me,
let me hide myself in thee;
let the water and the blood,
from thy wounded side which flowed,
be of sin the double cure;
save from wrath and make me pure.`,
      `Not the labours of my hands
can fulfil thy law’s demands;
could my zeal no respite know,
could my tears for ever flow,
all for sin could not atone;
thou must save, and thou alone.`,
      `Nothing in my hand I bring,
simply to thy cross I cling;
naked, come to thee for dress,
helpless, look to thee for grace;
foul, I to the fountain fly;
wash me, Saviour, or I die.`,
      `While I draw this fleeting breath,
when mine eyes shall close in death,
when I soar to worlds unknown,
see thee on thy judgement throne,
Rock of Ages, cleft for me,
let me hide myself in thee.`,
    ],
  },
  {
    slug: 'silent-night',
    title: 'Silent Night',
    author: 'Joseph Mohr & Franz Gruber',
    year: '1818',
    scripture: { ref: 'Luke 2:8–14', href: '/bible/luke/2' },
    themes: ['Christmas', 'Worship'],
    story:
      'On Christmas Eve 1818 in Oberndorf, Austria, the church organ was broken. The young priest Joseph Mohr took an old poem to the schoolmaster Franz Gruber, who wrote a tune for two voices and guitar. It was sung that night at midnight mass and then forgotten for years, until organ builders carried it across Europe.',
    verses: [
      `Silent night, holy night,
all is calm, all is bright
round yon virgin mother and child.
Holy infant so tender and mild,
sleep in heavenly peace,
sleep in heavenly peace.`,
      `Silent night, holy night,
shepherds quake at the sight;
glories stream from heaven afar,
heavenly hosts sing alleluia:
Christ, the Saviour, is born!
Christ, the Saviour, is born!`,
      `Silent night, holy night,
Son of God, love’s pure light
radiant beams from thy holy face
with the dawn of redeeming grace,
Jesus, Lord, at thy birth,
Jesus, Lord, at thy birth.`,
    ],
  },
  {
    slug: 'joy-to-the-world',
    title: 'Joy to the World',
    author: 'Isaac Watts',
    year: '1719',
    scripture: { ref: 'Psalm 98', href: '/bible/psalms/98' },
    themes: ['Christmas', 'Worship'],
    story:
      'Isaac Watts did not write this as a Christmas carol. He was paraphrasing Psalm 98, about the Lord coming to judge the earth. It was set to a tune derived from Handel’s Messiah a century later, which is why it sounds like a flourish of trumpets. The joy in it is not sentiment; it is the joy of a world put right.',
    verses: [
      `Joy to the world! the Lord is come;
let earth receive her King;
let every heart prepare him room,
and heaven and nature sing,
and heaven and nature sing,
and heaven, and heaven and nature sing.`,
      `Joy to the earth! the Saviour reigns;
let men their songs employ;
while fields and floods, rocks, hills and plains
repeat the sounding joy,
repeat the sounding joy,
repeat, repeat the sounding joy.`,
      `No more let sins and sorrows grow,
nor thorns infest the ground;
he comes to make his blessings flow
far as the curse is found,
far as the curse is found,
far as, far as the curse is found.`,
      `He rules the world with truth and grace,
and makes the nations prove
the glories of his righteousness,
and wonders of his love,
and wonders of his love,
and wonders, wonders of his love.`,
    ],
  },
]

export function songBySlug(slug: string) {
  return songs.find((s) => s.slug === slug)
}

/* ------------------------------------------------------------------ */
/* Children's corner                                                   */
/* ------------------------------------------------------------------ */

/** A question in the short quiz that can close a children's story. */
export type StoryQuizQuestion = { q: string; options: string[]; answer: number }

export type Story = {
  slug: string
  title: string
  subtitle: string
  scripture: string
  tone: Tone
  minutes: number
  memoryVerse?: Passage
  /** Numbered scenes, used by the stories written for this site. */
  scenes?: { title: string; text: string }[]
  /** Plain paragraphs, used by imported stories that have no scene headings. */
  paragraphs?: string[]
  /** Further verses printed with the story. */
  verses?: Passage[]
  moral?: string
  takeaways?: string[]
  quiz?: StoryQuizQuestion[]
  wonder?: string
  prayer?: string
  /** First published date, when the source records one. */
  published?: string | null
}

export const stories: Story[] = [
  {
    slug: 'the-world-god-made',
    title: 'The world God made',
    subtitle: 'In the beginning, God made everything — and called it good.',
    scripture: 'Genesis 1–2',
    tone: 'sage',
    minutes: 3,
    memoryVerse: { text: 'In the beginning God created the heaven and the earth.', ref: 'Genesis 1:1', href: '/bible/genesis/1' },
    scenes: [
      { title: 'Dark and quiet', text: 'Before there was anything, it was dark and quiet and empty. Then God spoke. “Let there be light!” And there was light — bright, warm, wonderful light.' },
      { title: 'Sky and sea', text: 'God made the wide blue sky and gathered the water into seas. He made dry land and filled it with green plants, tall trees and tiny flowers.' },
      { title: 'Sun and moon', text: 'God hung the sun in the day and the moon and stars in the night. He made fish to swim and birds to fly, and every creature in between.' },
      { title: 'A person to love', text: 'Last of all, God made people — a man and a woman — and gave them a beautiful garden to care for. He made them to know him and to walk with him.' },
      { title: 'Very good', text: 'God looked at everything he had made, and it was very good. Then he rested, because the work was finished and the world was full of life.' },
    ],
    wonder: 'Look outside today. What is one thing God made that makes you smile?',
    prayer: 'Thank you, God, for making the world and for making me. Help me to take care of it. Amen.',
  },
  {
    slug: 'noah-and-the-great-boat',
    title: 'Noah and the great boat',
    subtitle: 'One family, a lot of animals and a promise in the sky.',
    scripture: 'Genesis 6–9',
    tone: 'sky',
    minutes: 4,
    memoryVerse: { text: 'The LORD is my shepherd; I shall not want.', ref: 'Psalm 23:1', href: '/bible/psalms/23' },
    scenes: [
      { title: 'A very sad world', text: 'People had forgotten God and were hurting each other. But Noah loved God and tried to do what was right. God told Noah he was going to start again.' },
      { title: 'Build a boat', text: 'God said, “Build a big boat, Noah. Make rooms in it and put a door in the side.” Noah’s neighbours probably laughed. Noah kept building.' },
      { title: 'Two by two', text: 'The animals came — big ones and small ones, slow ones and quick ones — two of every kind. Noah led them into the boat, and God shut the door.' },
      { title: 'Rain for forty days', text: 'For forty days and forty nights the rain fell. The boat floated on the water while Noah’s family fed the animals and waited.' },
      { title: 'The olive leaf', text: 'Noah sent out a dove. It came back with a fresh olive leaf in its beak — the water was going down! Soon there was dry land and a garden again.' },
      { title: 'A rainbow promise', text: 'God set a rainbow in the sky and said, “This is a sign of my promise: I will never flood the whole earth again.” Every rainbow is a reminder.' },
    ],
    wonder: 'What do you think it sounded like inside the boat? What would you have asked Noah?',
    prayer: 'God, thank you for keeping your promises. Help me to trust you even when I cannot see what comes next. Amen.',
  },
  {
    slug: 'david-and-the-giant',
    title: 'David and the giant',
    subtitle: 'A sling, a stone and a boy who knew who God is.',
    scripture: '1 Samuel 17',
    tone: 'gold',
    minutes: 4,
    memoryVerse: { text: 'The LORD is my light and my salvation; whom shall I fear?', ref: 'Psalm 27:1', href: '/bible/psalms/27' },
    scenes: [
      { title: 'The giant shouts', text: 'The Israelite army shivered in their tents. Every morning a giant named Goliath shouted across the valley. He was huge, and he was cruel, and nobody wanted to fight him.' },
      { title: 'A boy with a job', text: 'David was a shepherd, visiting his brothers with bread and cheese. He heard the giant and was amazed that no one trusted God enough to answer.' },
      { title: 'Too much armour', text: 'King Saul gave David a helmet and armour. David could hardly walk. “I cannot use these,” he said. He took them off and picked up his shepherd’s sling.' },
      { title: 'Five smooth stones', text: 'David took five smooth stones from the stream and ran toward the giant. Goliath laughed at him. David said, “The battle is the Lord’s.”' },
      { title: 'One stone', text: 'The stone flew and struck the giant. It was over in a moment. The whole army saw that a boy and a sling, with God, were enough.' },
      { title: 'Brave and humble', text: 'David did not become a giant himself. He became a good king, a shepherd of his people, and wrote many of the psalms we still sing.' },
    ],
    wonder: 'What is something big that scares you? Who could you talk to about it?',
    prayer: 'Lord, you are bigger than the things that scare me. Give me courage to do the next right thing. Amen.',
  },
  {
    slug: 'daniel-in-the-lions-den',
    title: 'Daniel and the lions',
    subtitle: 'A man who kept praying, and a God who kept the door shut.',
    scripture: 'Daniel 6',
    tone: 'plum',
    minutes: 4,
    memoryVerse: { text: 'Be strong and of a good courage; be not afraid.', ref: 'Joshua 1:9', href: '/bible/joshua/1' },
    scenes: [
      { title: 'A faithful man', text: 'Daniel served the king well and kept the king’s business honest. The other leaders grew jealous. They looked for something to blame him for and found nothing.' },
      { title: 'A trap', text: 'They tricked the king into signing a law: for thirty days, no one may pray to anyone but the king. The punishment was the lions’ den. The king signed before he understood.' },
      { title: 'The window open', text: 'Daniel went home, opened his window toward Jerusalem, and prayed — not once, not secretly, but three times a day, just as he always had. He would not pretend.' },
      { title: 'Into the den', text: 'The leaders reported him. The king was sorry, but the law stood. Daniel was lowered into the den and a stone sealed the door.' },
      { title: 'A long night', text: 'The king could not sleep. At dawn he called out, “Daniel, did your God save you?” And Daniel answered: “O king, live for ever. My God sent his angel and shut the lions’ mouths.”' },
      { title: 'The next morning', text: 'Daniel came out without a mark on him. The king learned that there is a God whose laws do not change, and Daniel kept praying, and kept being faithful.' },
    ],
    wonder: 'Daniel kept praying even when it was dangerous. What is something small you could do every day to be close to God?',
    prayer: 'God, make me faithful and unafraid, like Daniel. Shut the mouths of the things that would hurt us. Amen.',
  },
  {
    slug: 'jonah-and-the-big-fish',
    title: 'Jonah and the big fish',
    subtitle: 'Running the wrong way, and learning that God’s mercy is bigger than ours.',
    scripture: 'Jonah 1–4',
    tone: 'rose',
    minutes: 4,
    memoryVerse: { text: 'It is of the LORD’s mercies that we are not consumed.', ref: 'Lamentations 3:22', href: '/bible/lamentations/3' },
    scenes: [
      { title: 'A voice and a flight', text: 'God said to Jonah, “Go to Nineveh and tell them to change their ways.” Jonah did not want to. He found a ship going the opposite direction and bought a ticket.' },
      { title: 'A storm at sea', text: 'The sea grew wild. The sailors prayed to their gods and threw the cargo overboard. Jonah told them, “It is my fault. Throw me in.” They did, and the sea went quiet.' },
      { title: 'A fish, and a prayer', text: 'A great fish swallowed Jonah. For three days he sat in the dark and prayed, and remembered that salvation belongs to the Lord. The fish let him go on dry land.' },
      { title: 'The second chance', text: 'God said again, go to Nineveh. This time Jonah went. The whole city listened, and turned around, and God did not destroy it.' },
      { title: 'Jonah sulks', text: 'Jonah was angry that God was kind to people he had not yet forgiven. He sat outside the city waiting for it to be wrong. God grew a plant to shade him, then let it wither, and asked: “Should not I spare Nineveh, this great city?”' },
    ],
    wonder: 'Is there someone you find hard to forgive? What would it look like to ask God to help you?',
    prayer: 'God, you are merciful even when I am stubborn. Teach me to want good for people who are hard to love. Amen.',
  },
  {
    slug: 'the-good-samaritan',
    title: 'The good neighbour',
    subtitle: 'Jesus’ story about a man in a ditch and an unlikely hero.',
    scripture: 'Luke 10:25–37',
    tone: 'sage',
    minutes: 3,
    memoryVerse: { text: 'We love him, because he first loved us.', ref: '1 John 4:19', href: '/bible/1-john/4' },
    scenes: [
      { title: 'A question', text: 'A lawyer stood up to test Jesus. “Who is my neighbour?” he asked. Jesus answered with a story.' },
      { title: 'Robbed on the road', text: 'A man walked the road from Jerusalem to Jericho and was robbed and left half dead. He lay there and could not help himself.' },
      { title: 'Two who passed by', text: 'A priest came down the road, saw him, and crossed to the other side. A Levite came too, saw him, and did the same. Both had somewhere to be.' },
      { title: 'One who stopped', text: 'A Samaritan — a man whose people and the injured man’s people did not get along — saw him and had compassion. He bandaged the wounds, poured on oil and wine, and put him on his own donkey.' },
      { title: 'More than enough', text: 'He brought him to an inn, cared for him all night, and paid for more than the stay would cost. “Go, and do thou likewise,” Jesus said. Mercy is the measure of a neighbour.' },
    ],
    wonder: 'Who in your street or school might need a kind act this week?',
    prayer: 'Jesus, help me to notice people and to stop. Make me a good neighbour. Amen.',
  },
  {
    slug: 'the-first-easter',
    title: 'The first Easter',
    subtitle: 'The stone rolled away, the garden, and a name spoken in the dark.',
    scripture: 'Matthew 27–28; John 20',
    tone: 'gold',
    minutes: 4,
    memoryVerse: { text: 'I am the light of the world: he that followeth me shall not walk in darkness.', ref: 'John 8:12', href: '/bible/john/8' },
    scenes: [
      { title: 'The sad Friday', text: 'Jesus died on a cross outside the city. His friends laid him in a borrowed tomb, and a great stone was rolled across the entrance. It was the saddest day they had known.' },
      { title: 'Saturday waiting', text: 'The disciples hid behind locked doors. They had hoped he would be the one to save Israel. Now they did not know what to hope for.' },
      { title: 'Sunday morning', text: 'Very early, while it was still dark, Mary Magdalene came to the garden. The stone was rolled away. She ran to tell Peter and John, and they ran too.' },
      { title: 'A voice in the garden', text: 'Peter and John saw the linen cloths lying there and went home confused. Mary stayed, weeping. Jesus asked, “Woman, why weepest thou?” Then he said, “Mary.” She knew his voice.' },
      { title: 'Peace be with you', text: 'That evening Jesus came and stood among the disciples behind locked doors. He showed them his hands and his side, and said, “Peace be with you.” Death had not won.' },
    ],
    wonder: 'What do you think it felt like to hear Jesus say your name in the garden?',
    prayer: 'Jesus, you are risen. Thank you for making a way through death and opening a door that stays open. Amen.',
  },
  {
    slug: 'the-boy-with-the-loaves',
    title: 'The boy with the loaves',
    subtitle: 'Five small bread rolls, two fish and a hungry crowd.',
    scripture: 'John 6:1–14',
    tone: 'sky',
    minutes: 3,
    memoryVerse: { text: 'Be still, and know that I am God.', ref: 'Psalm 46:10', href: '/bible/psalms/46' },
    scenes: [
      { title: 'A great crowd', text: 'So many people came to hear Jesus that they forgot about lunch. Five thousand men, and women and children too, were standing on a hillside, hungry and far from home.' },
      { title: 'Where would we buy?', text: 'Jesus asked Philip, “Where can we buy bread for all these?” Philip did the sums. “Even two hundred pennyworth would not be enough for a little for everyone.”' },
      { title: 'A boy steps up', text: 'Andrew found a boy with a small lunch: five barley loaves and two fish. “But what are they among so many?” the disciples asked. Jesus said, “Make the people sit down.”' },
      { title: 'He blessed and broke', text: 'Jesus took the loaves, gave thanks, and gave them out as much as the people wanted. Then he did the same with the fish.' },
      { title: 'More than enough', text: 'Everyone ate and was filled. The disciples picked up twelve baskets of leftovers. Small things in Jesus’ hands become more than enough.' },
    ],
    wonder: 'What is one small thing you have — time, a snack, a skill — that you could share?',
    prayer: 'Jesus, thank you for providing. Take what I have and use it for others. Amen.',
  },
]

export function storyBySlug(slug: string) {
  return stories.find((s) => s.slug === slug)
}

export const memoryVerses: Passage[] = [
  { text: 'In the beginning God created the heaven and the earth.', ref: 'Genesis 1:1', href: '/bible/genesis/1' },
  { text: 'The LORD is my shepherd; I shall not want.', ref: 'Psalm 23:1', href: '/bible/psalms/23' },
  { text: 'Be still, and know that I am God.', ref: 'Psalm 46:10', href: '/bible/psalms/46' },
  { text: 'Thy word is a lamp unto my feet, and a light unto my path.', ref: 'Psalm 119:105', href: '/bible/psalms/119' },
  { text: 'Trust in the LORD with all thine heart.', ref: 'Proverbs 3:5', href: '/bible/proverbs/3' },
  { text: 'I can do all things through Christ which strengtheneth me.', ref: 'Philippians 4:13', href: '/bible/philippians/4' },
  { text: 'Be strong and of a good courage; be not afraid.', ref: 'Joshua 1:9', href: '/bible/joshua/1' },
  { text: 'We love him, because he first loved us.', ref: '1 John 4:19', href: '/bible/1-john/4' },
]

/* ------------------------------------------------------------------ */
/* Devotions                                                           */
/* ------------------------------------------------------------------ */

export type Devotion = {
  slug: string
  title: string
  day: string
  tone: Tone
  scripture: Passage
  body: string[]
  prayer: string
  practise: string
}

export const devotions: Devotion[] = [
  {
    slug: 'a-lamp-for-the-path',
    title: 'A lamp for the path',
    day: 'Day 1 · Direction',
    tone: 'gold',
    scripture: { text: 'Thy word is a lamp unto my feet, and a light unto my path.', ref: 'Psalm 119:105', href: '/bible/psalms/119' },
    body: [
      'A lamp in the psalmist’s world was not a floodlight. It was a small clay bowl with a floating wick — enough light for the next step, and not much more. That is the promise attached to Scripture, and it is worth noticing how modest it is. God does not usually hand us the whole map. He gives us light for the ground in front of us.',
      'There is a particular anxiety that comes from wanting the whole road at once: the career, the diagnosis, the answer to a decision that is years away. The psalm does not scold that anxiety; it simply offers something different. Take the next step. Read the next verse. Do the next faithful thing in front of you.',
      'If you have been waiting for clarity before you move, try this: read a short passage slowly, then ask one question — not “what is my whole life?” but “what is the next step?” A lamp is enough for walking.',
    ],
    prayer: 'Lord, thank you for the light you give. Where I am straining to see the whole road, teach me to walk in the light of the next step. Amen.',
    practise: 'Read Psalm 119:105 twice today: once at the start of the day, once before bed.',
  },
  {
    slug: 'be-still',
    title: 'Stillness before the noise',
    day: 'Day 2 · Presence',
    tone: 'sage',
    scripture: { text: 'Be still, and know that I am God.', ref: 'Psalm 46:10', href: '/bible/psalms/46' },
    body: [
      'Psalm 46 is a war psalm. The earth gives way, the waters roar, nations rage. And in the middle of all of it comes the command: be still. Not because the trouble is not real, but because there is a presence in the city that the trouble cannot move.',
      'Stillness is not the same as having no problems. It is a deliberate turning of attention. It is the moment you stop rehearsing the argument, stop refreshing the news, stop trying to solve the thing for the fiftieth time, and remember who is God and who is not.',
      'Try two minutes today. Put the phone in another room. Sit in a chair. Say the verse slowly, four or five times, and then just be quiet. You are not being graded on the silence. You are simply making room.',
    ],
    prayer: 'God, you are God and I am not. Quiet the noise inside me, and let me know your presence here. Amen.',
    practise: 'Set a two-minute timer. Sit still, breathe slowly, and repeat Psalm 46:10.',
  },
  {
    slug: 'grace-that-finds-us',
    title: 'Grace that finds us',
    day: 'Day 3 · Grace',
    tone: 'rose',
    scripture: { text: 'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God: not of works, lest any man should boast.', ref: 'Ephesians 2:8–9', href: '/bible/ephesians/2' },
    body: [
      'There is a deep instinct in us to make ourselves acceptable. We will try to be good enough, useful enough, consistent enough, and then quietly keep score. Grace interrupts the scorekeeping. Paul says it plainly: the gift is a gift, and that is exactly why no one can boast about receiving it.',
      'This does not make goodness unimportant. The next verses in Ephesians say we are created for good works, prepared for us to walk in. But the order matters. We do not work in order to be loved; we work because we are loved.',
      'Where are you still trying to earn something that has already been given? Bring that place into the light of this verse. You do not have to pretend it is fixed. You only have to stop paying for a gift.',
    ],
    prayer: 'Father, thank you for a salvation I could never earn. Help me to rest in your grace and to live from it rather than for it. Amen.',
    practise: 'Write down one thing you have been trying to earn from God. Underneath it, write “gift.”',
  },
  {
    slug: 'strength-for-the-waiting',
    title: 'Strength for the waiting',
    day: 'Day 4 · Endurance',
    tone: 'plum',
    scripture: { text: 'They that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.', ref: 'Isaiah 40:31', href: '/bible/isaiah/40' },
    body: [
      'Isaiah is writing to exiles. They are tired in a way that sleep does not fix, and they have begun to believe that God has forgotten them. His answer is not a shortcut. It is an invitation to wait — which in Hebrew carries the sense of hoping, expecting, being wound around something stronger than yourself.',
      'The promise moves in a surprising order: mount up, run, walk. Most of life is the walking. It is not spectacular. It is showing up again, keeping the appointment, saying the prayer you are tired of saying. Isaiah says that even this walking will not end in collapse.',
      'Waiting is not passivity. It is a way of holding your life open toward God while the answer is still out of sight. If you are in the middle of a long wait, this verse is for the middle, not just the end.',
    ],
    prayer: 'Lord, renew my strength while I wait. Help me to keep walking, and to hope while I do it. Amen.',
    practise: 'Send a message to someone who is waiting for something hard. Tell them you are praying for them.',
  },
  {
    slug: 'the-shepherd-knows-your-name',
    title: 'The shepherd knows your name',
    day: 'Day 5 · Belonging',
    tone: 'sage',
    scripture: { text: 'The sheep hear his voice: and he calleth his own sheep by name, and leadeth them out. And when he putteth forth his own sheep, he goeth before them, and the sheep follow him: for they know his voice.', ref: 'John 10:3–4', href: '/bible/john/10' },
    body: [
      'A shepherd with a flock of a hundred sheep should not be able to tell them apart. But in Jesus’ world the shepherd named them, called them, and they came to a particular voice. The picture is not of a distant God managing a crowd. It is of one who knows you by name and goes ahead of you into the day.',
      'Jesus says the sheep follow because they know his voice. That is a strange kind of knowing — not information about a person, but familiarity earned over time. You learn a voice by listening to it often.',
      'There is a verse in this chapter that should be read slowly: “I am the good shepherd: the good shepherd giveth his life for the sheep.” The one who calls your name is the one who has already decided what he is willing to pay for you.',
    ],
    prayer: 'Jesus, thank you that you know my name and go before me. Tune my ear to your voice today. Amen.',
    practise: 'Read Psalm 23 out loud before you sleep. Listen for one word that stays with you.',
  },
  {
    slug: 'the-peace-he-gives',
    title: 'A peace the world cannot give',
    day: 'Day 6 · Peace',
    tone: 'sky',
    scripture: { text: 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.', ref: 'John 14:27', href: '/bible/john/14' },
    body: [
      'Jesus says this on the night he will be arrested. He is not promising that everything will be calm. He is promising a peace that can coexist with a very bad night. The world’s peace depends on circumstances going well; his peace does not.',
      'It is worth being honest about how much of our peace is borrowed from the news, the bank balance, or someone else’s good mood. Those things are gifts, but they are not foundations. When they move, we find out what we have been standing on.',
      'Take the promise personally today: “my peace I give unto you.” It is given, not sold, and it is left to you the way someone leaves a light on in a house. You do not have to manufacture it. You have to receive it, and then keep the door open.',
    ],
    prayer: 'Jesus, I receive your peace. Where my heart is troubled or afraid, speak the way you spoke to the disciples that night. Amen.',
    practise: 'Before checking your phone today, say the words of John 14:27 slowly. Then begin.',
  },
  {
    slug: 'begin-again',
    title: 'Begin again',
    day: 'Day 7 · Mercy',
    tone: 'gold',
    scripture: { text: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.', ref: 'Lamentations 3:22–23', href: '/bible/lamentations/3' },
    body: [
      'These words sit in the middle of a book of grief. Jerusalem has fallen; the poet is watching the city he loves from the inside of a ruin. And right there, without pretending the ruin is not real, he says: his mercies are new every morning.',
      'New every morning is not a slogan for people whose lives are going well. It is a rope thrown to people who need a morning. It means that yesterday’s failure does not get the final word, and neither does last year’s.',
      'You do not have to wait for a new year to begin again. You can do it this morning — with a short prayer, a chapter of Scripture, a phone call you have been avoiding. Mercy has already been delivered. It is waiting to be opened.',
    ],
    prayer: 'Great is your faithfulness, Lord. Thank you that your mercy is new again today. Help me to begin again with you. Amen.',
    practise: 'Think of one thing you gave up on this week. Take one small step toward it today.',
  },
]

export function devotionBySlug(slug: string) {
  return devotions.find((d) => d.slug === slug)
}

/* ------------------------------------------------------------------ */
/* Small shared helpers                                                */
/* ------------------------------------------------------------------ */

/** Deterministic "featured" pick so the home page is not a lottery. */
export function pick<T>(list: readonly T[], seed: number): T {
  return list[((seed % list.length) + list.length) % list.length]
}

export const toneClasses: Record<Tone, { panel: string; ink: string; chip: string; soft: string; ring: string }> = {
  sage: { panel: 'bg-[#e8efe7]', ink: 'text-[#1f4d3a]', chip: 'bg-[#1f4d3a] text-[#f6f2e8]', soft: 'bg-[#eef4ed]', ring: 'ring-[#c9dccb]' },
  gold: { panel: 'bg-[#f6ecd6]', ink: 'text-[#7a5216]', chip: 'bg-[#8a5d18] text-[#fbf8f1]', soft: 'bg-[#fbf3e2]', ring: 'ring-[#e7d4ac]' },
  rose: { panel: 'bg-[#f5e4e0]', ink: 'text-[#8a3b33]', chip: 'bg-[#8a3b33] text-[#fbf8f1]', soft: 'bg-[#fbeeea]', ring: 'ring-[#e7c8c2]' },
  sky: { panel: 'bg-[#e3ecf0]', ink: 'text-[#255264]', chip: 'bg-[#255264] text-[#f6f2e8]', soft: 'bg-[#edf3f5]', ring: 'ring-[#c5d9e0]' },
  plum: { panel: 'bg-[#ece4ee]', ink: 'text-[#5b3766]', chip: 'bg-[#5b3766] text-[#f6f2e8]', soft: 'bg-[#f3eef4]', ring: 'ring-[#d8c9dd]' },
}
