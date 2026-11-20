import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './context/Auth'
import './styles/globals.css'
import './shared/files/fileDrop.css'
import { installFileDrop } from './shared/files/fileDrop'

// Los documentos también se pueden cargar arrastrándolos desde el explorador de archivos.
installFileDrop()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
