import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './context/Auth'
import './styles/globals.css'
import './shared/files/fileDrop.css'
import { installFileDrop } from './shared/files/fileDrop'
import { installLimiteArchivos } from './shared/files/limiteArchivos'
import { AvisoArchivoGrande } from './shared/files/AvisoArchivoGrande'

// Los documentos también se pueden cargar arrastrándolos desde el explorador de archivos.
installFileDrop()
// Límite de tamaño para todo lo que se carga.
installLimiteArchivos()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
      <AvisoArchivoGrande />
    </AuthProvider>
  </StrictMode>,
)
