import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import './styles/layout.css'
import { AuthProvider } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import AppRoutes from './app/AppRoutes.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import { BrowserRouter as Router } from 'react-router-dom'

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
);
