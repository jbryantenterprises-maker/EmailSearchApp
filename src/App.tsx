import { useEffect } from 'react';
import { MainLayout } from './components/layout/MainLayout';

function App() {
  // Force dark mode
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MainLayout />
    </div>
  );
}

export default App;
