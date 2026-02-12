import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Home from './pages/Home';
import ViewContent from './pages/ViewContent';
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#3f2a33',
              color: '#fff',
              borderRadius: '12px',
              border: '2px solid #f4ccd9',
            },
            success: {
              iconTheme: {
                primary: '#ff7d9a',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/view/:id" element={<ViewContent />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
