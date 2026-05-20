import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { ChatPage } from './pages/ChatPage';

function LoadingScreen() {
  return (
    <div className="h-screen flex items-center justify-center bg-discord-darkest">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 bg-discord-accent rounded-2xl flex items-center justify-center text-3xl font-bold text-white animate-pulse">
          N
        </div>
        <p className="text-discord-lighter">Cargando Nexus Chat...</p>
      </div>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage />} />
      <Route path="/" element={user ? <ChatPage /> : <Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
