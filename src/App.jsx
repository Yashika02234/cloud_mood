import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './components/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import { lazy, Suspense } from 'react';
import { Loader2 } from 'lucide-react';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AddEntry = lazy(() => import('./pages/AddEntry'));
const History = lazy(() => import('./pages/History'));
const Insights = lazy(() => import('./pages/Insights'));
const Reflection = lazy(() => import('./pages/Reflection'));

function PageLoader() {
  return (
    <div className="flex-1 flex justify-center items-center h-[50vh]">
      <Loader2 className="w-10 h-10 animate-spin text-primary opacity-50" />
    </div>
  );
}

function AppContent() {
  return (
    <>
      <Navbar />
      <main className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 relative z-10">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/add" element={<ProtectedRoute><AddEntry /></ProtectedRoute>} />
            <Route path="/edit/:id" element={<ProtectedRoute><AddEntry /></ProtectedRoute>} />
            <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
            <Route path="/insights" element={<ProtectedRoute><Insights /></ProtectedRoute>} />
            <Route path="/reflection" element={<ProtectedRoute><Reflection /></ProtectedRoute>} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster 
          position="top-center" 
          toastOptions={{
            duration: 3000,
            style: {
              borderRadius: '16px',
              background: '#fff',
              color: '#333',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            },
            success: {
              iconTheme: { primary: '#CDB4DB', secondary: '#fff' }
            }
          }}
        />
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
