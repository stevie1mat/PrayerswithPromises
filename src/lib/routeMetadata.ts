import mainPages from '../main-page-seo.json'
import { searchImprovement } from './searchPerformance'
import { brand, quizzes, songs, stories, devotions } from '../content'
import { importedQuizMeta } from '../imported/quiz-meta'
import { importedStudyMeta } from '../imported/studies-meta'
import { importedAnswers } from '../imported/answers'
import type { PageMeta } from './meta'

export function routeMetadata(path: string, fallback: string): PageMeta {
  const improvement = searchImprovement(path)
  if (improvement) return { title: improvement.title, description: improvement.description, path }
  const mainPage = mainPages.find(page => page.path === path)
  if (mainPage) return { title: mainPage.title, description: mainPage.description, path }
  const listings: Record<string, [string,string]> = {
    '/': ['Prayers With Promises — Prayers, Songs & Bible',brand.description],
    '/bible':['Read the complete King James Bible','Read all 66 books of the KJV Bible free, with chapter links, reading starters and study tools from Prayers With Promises.'],
    '/read':['Bible Reader','Read the KJV Bible with private notes, bookmarks, highlights and study tools. Progress stays on this device without an account.'],
    '/songs':['Christian songs by language','Choose Malayalam, English or Hindi Christian songs. Browse by title or first line and read song lyrics, verses and choruses freely without login.'],
    '/quizzes':['Bible quizzes with answers and Scripture references','Play free Bible quizzes about Jesus, Genesis, Bible people, Psalms and hymns. Each answer includes a Scripture reference. No signup required.'],
    '/kids':['Bible stories and memory verses for children','Read eight Bible stories, practise memory verses and play children’s Bible quizzes. Free family activities without login.'],
    '/devotions':['Short Christian devotions with Scripture and prayer','Explore seven Christian devotions with a KJV passage, original reflection, a prayer and a practical step for the day.'],
    '/prayers':['Christian prayers for everyday life','Complete morning, evening, peace, hope, family and gratitude prayers with Scripture and reflection from Prayers With Promises.'],
    '/plans':['Free Bible reading plans','Follow eight Bible reading plans, from a week of hope to the Bible in a year. Save your progress on this device without a login.'],
    '/about':['About Prayers With Promises','Meet the Prayers With Promises channel and its free Bible reading room. Learn about our prayers, songs, sources and account-free tools.'],
    '/activities':['Free family Bible activities and printables','Print a gratitude activity, read Bible stories, practise memory verses and play family quizzes. No email or login required.'],
    '/studies':['Bible studies and character guides','Longer Bible studies on David, Moses, Esther, Ruth, Joseph and Abraham, plus studies on grace, prayer, hope and study methods. Complete text, free and open without login.'],
    '/answers':['Bible questions answered','Direct answers to common Bible questions: who wrote the Bible, why Jesus spoke in parables, whether Jesus had brothers and sisters, and more. Read the answer with its Scripture references.'],
  }
  const study = importedStudyMeta.find((x) => '/studies/' + x.slug === path)
  const answer = importedAnswers.find((x) => '/answers/' + x.slug === path)
  const importedQuiz = importedQuizMeta.find((x) => '/quizzes/' + x.slug === path)
  if (study) return { title: study.title, description: study.excerpt, path, type: 'article' }
  if (answer) return { title: answer.question, description: answer.excerpt, path, type: 'article' }
  if (importedQuiz) return { title: importedQuiz.title, description: importedQuiz.blurb, path, type: 'article' }
  const [section,slug]=path.split('/').filter(Boolean)
  const item = section==='quizzes'?quizzes.find(x=>x.slug===slug):section==='songs'?songs.find(x=>x.slug===slug):section==='kids'?stories.find(x=>x.slug===slug):section==='devotions'?devotions.find(x=>x.slug===slug):undefined
  let title=listings[path]?.[0] ?? item?.title ?? fallback
  let description=listings[path]?.[1] ?? brand.description
  if(item){
    if('blurb' in item) description=item.blurb
    else if('body' in item) description=`${item.title}: ${item.body[0].slice(0,120)} Read the passage, reflection and prayer.`
    else if('author' in item) description=`Read the complete words of ${item.title} by ${item.author}, with hymn history and a related Bible passage. Free, without login.`
    else description=`Read ${item.title}, a Bible story with a memory verse, Bible verses and a short quiz. Free, without login.`
  }
  if(path==='/') title='Prayers With Promises — Prayers, Songs & Bible'
  return {title,description,path,type:item?'article':'website'}
}
