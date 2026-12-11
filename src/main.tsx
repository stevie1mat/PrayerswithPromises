import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './App'
import { AccountProvider } from './lib/account'
import './styles.css'

// reducedMotion="user": with prefers-reduced-motion, motion skips transform
// and layout animations (opacity fades remain), matching the CSS rule.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <AccountProvider>
        <App />
      </AccountProvider>
    </MotionConfig>
  </StrictMode>,
)
