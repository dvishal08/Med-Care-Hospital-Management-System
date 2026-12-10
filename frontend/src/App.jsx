import { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import AppRouter from './routes/AppRouter';
import ChatWidget from './components/ChatWidget';
import MedcareLoadingPage from './components/ui/MedcareLoadingPage';

function App() {
  const [loading, setLoading] = useState(() => {
    // Only show intro splash once per browser session
    return !sessionStorage.getItem('medcare_intro_shown');
  });

  const handleFinishLoading = () => {
    sessionStorage.setItem('medcare_intro_shown', 'true');
    setLoading(false);
  };

  return (
    <>
      {loading && <MedcareLoadingPage onFinish={handleFinishLoading} />}
      <AppRouter />
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#334155',
            color: '#fff',
          },
          success: {
            style: {
              background: '#10b981',
            },
          },
          error: {
            style: {
              background: '#ef4444',
            },
          },
        }}
      />
      <ChatWidget />
    </>
  );
}

export default App;
