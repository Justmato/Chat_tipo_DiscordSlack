import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await register(username, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-discord-darkest relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-discord-accent/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md p-8"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="w-20 h-20 mx-auto mb-4 bg-discord-accent rounded-2xl flex items-center justify-center text-4xl font-bold text-white shadow-lg shadow-discord-accent/30"
          >
            N
          </motion.div>
          <h1 className="text-3xl font-bold text-white mb-2">Nexus Chat</h1>
          <p className="text-discord-lighter">
            {isRegister ? 'Crea tu cuenta' : 'Bienvenido de vuelta'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <input
              type="text"
              placeholder="Nombre de usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 bg-discord-darker rounded-lg text-white placeholder-discord-lighter focus:outline-none focus:ring-2 focus:ring-discord-accent transition-all"
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-discord-darker rounded-lg text-white placeholder-discord-lighter focus:outline-none focus:ring-2 focus:ring-discord-accent transition-all"
            required
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-discord-darker rounded-lg text-white placeholder-discord-lighter focus:outline-none focus:ring-2 focus:ring-discord-accent transition-all"
            required
            minLength={6}
          />

          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-discord-red text-sm text-center"
            >
              {error}
            </motion.p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-discord-accent hover:bg-discord-accent-hover text-white font-semibold rounded-lg transition-all disabled:opacity-50"
          >
            {loading ? 'Cargando...' : isRegister ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="text-center mt-6 text-discord-lighter text-sm">
          {isRegister ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'}{' '}
          <button
            onClick={() => { setIsRegister(!isRegister); setError(''); }}
            className="text-discord-accent hover:underline"
          >
            {isRegister ? 'Inicia sesión' : 'Regístrate'}
          </button>
        </p>

        {!isRegister && (
          <div className="mt-6 p-4 bg-discord-darker/50 rounded-lg border border-discord-medium">
            <p className="text-xs text-discord-lighter text-center mb-2">Cuentas de demostración</p>
            <div className="space-y-1 text-xs text-center text-discord-text">
              <p>admin@nexus.chat / admin123</p>
              <p>alice@nexus.chat / demo123</p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
