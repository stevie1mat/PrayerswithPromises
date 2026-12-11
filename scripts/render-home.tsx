import { renderToString } from 'react-dom/server'
import { AccountProvider } from '../src/lib/account'
import { Home } from '../src/pages/Home'
import { Nav } from '../src/sections/Nav'
import { Footer } from '../src/sections/Footer'

// Build-time render only: no account requests or browser-saved data are read.
export function renderHome() {
  return renderToString(<AccountProvider><Nav /><main id="main"><Home /></main><Footer /></AccountProvider>)
}
