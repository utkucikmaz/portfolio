import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/brygada-1918/wght.css'
import '@fontsource-variable/brygada-1918/wght-italic.css'
import './volute.css'
import Volute from './Volute'
import { firstLanguage, loadWords } from './language'

const root = document.getElementById('volute')
if (!root) throw new Error('The page has no place for Volute')

const lang = firstLanguage()
void loadWords(lang).then((words) => {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Volute firstLang={lang} firstWords={words} />
    </React.StrictMode>
  )
})
