import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { POSProvider } from './lib/pos-context.tsx'
import { Toaster } from './components/ui/toaster'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <POSProvider>
      <App />
      <Toaster />
    </POSProvider>
  </React.StrictMode>,
)
