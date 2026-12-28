import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

document.title = 'SP-ExecQ | ระบบจองคิวผู้บริหาร อุทยานวิทยาศาสตร์ ม.อ.'
const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
if (icon) icon.href = '/sp-icon.svg'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
