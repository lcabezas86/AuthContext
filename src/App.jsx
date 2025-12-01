import { useState, useEffect, createContext, useContext } from 'react';

// ========== CONTEXT ==========
const AuthContext = createContext();

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
};

function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    const usuarioGuardado = localStorage.getItem('usuario');
    if (usuarioGuardado) {
      setUsuario(JSON.parse(usuarioGuardado));
    }
  }, []);

  const login = (email, password, usuarios) => {
    const usuarioEncontrado = usuarios.find(
      u => u.email === email && u.password === password
    );

    if (usuarioEncontrado) {
      const { password, ...usuarioSinPassword } = usuarioEncontrado;
      setUsuario(usuarioSinPassword);
      localStorage.setItem('usuario', JSON.stringify(usuarioSinPassword));
      return { success: true };
    }
    return { success: false, message: 'Credenciales incorrectas' };
  };

  const logout = () => {
    setUsuario(null);
    localStorage.removeItem('usuario');
  };

  return (
    <AuthContext.Provider value={{ usuario, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ========== CUSTOM HOOK ==========
function useUsers() {
  const [usuarios, setUsuarios] = useState(() => {
    const saved = localStorage.getItem('usuarios');
    return saved ? JSON.parse(saved) : [
      { id: 1, nombre: 'Admin', email: 'admin@test.com', password: 'admin123', rol: 'admin' },
      { id: 2, nombre: 'Usuario Test', email: 'user@test.com', password: 'user123', rol: 'usuario' }
    ];
  });

  useEffect(() => {
    localStorage.setItem('usuarios', JSON.stringify(usuarios));
  }, [usuarios]);

  const agregarUsuario = (usuario) => {
    const nuevoUsuario = { ...usuario, id: Date.now() };
    setUsuarios([...usuarios, nuevoUsuario]);
  };

  const editarUsuario = (id, usuarioActualizado) => {
    setUsuarios(usuarios.map(u => {
      if (u.id === id) {
        return { ...u, ...usuarioActualizado };
      }
      return u;
    }));
  };

  const eliminarUsuario = (id) => {
    setUsuarios(usuarios.filter(u => u.id !== id));
  };

  return { usuarios, agregarUsuario, editarUsuario, eliminarUsuario };
}

// ========== COMPONENTES ==========
function Navbar({ currentView, onNavigate }) {
  const { usuario, logout } = useAuth();

  return (
    <nav className="bg-blue-600 text-white p-4 shadow-lg">
      <div className="container mx-auto flex justify-between items-center">
        <h1 className="text-2xl font-bold">CRUD Auth App</h1>
        
        <div className="flex gap-4 items-center">
          <button
            onClick={() => onNavigate('home')}
            className={`px-4 py-2 rounded ${currentView === 'home' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
          >
            Inicio
          </button>
          
          {!usuario ? (
            <button
              onClick={() => onNavigate('login')}
              className={`px-4 py-2 rounded ${currentView === 'login' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Login
            </button>
          ) : (
            <>
              {usuario.rol === 'admin' && (
                <button
                  onClick={() => onNavigate('usuarios')}
                  className={`px-4 py-2 rounded ${currentView === 'usuarios' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
                >
                  Usuarios
                </button>
              )}
              
              <button
                onClick={() => onNavigate('perfil')}
                className={`px-4 py-2 rounded ${currentView === 'perfil' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
              >
                Mi Perfil
              </button>
              
              <span className="text-sm">👤 {usuario.nombre}</span>
              
              <button
                onClick={() => {
                  logout();
                  onNavigate('home');
                }}
                className="px-4 py-2 rounded bg-red-600 hover:bg-red-700"
              >
                Cerrar Sesión
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function LoginForm({ usuarios, onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleSubmit = () => {
    setError('');
    if (!email || !password) {
      setError('Completa todos los campos');
      return;
    }
    const result = login(email, password, usuarios);
    if (result.success) {
      onLoginSuccess();
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-center">Iniciar Sesión</h2>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 p-4 rounded mb-4 text-sm">
        <p className="font-semibold mb-2">Usuarios de prueba:</p>
        <p>👑 Admin: admin@test.com / admin123</p>
        <p>👤 Usuario: user@test.com / user123</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-gray-700 font-medium mb-2">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <label className="block text-gray-700 font-medium mb-2">Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            placeholder="••••••••"
          />
        </div>

        <button
          onClick={handleSubmit}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700"
        >
          Iniciar Sesión
        </button>
      </div>
    </div>
  );
}

function UserForm({ onSubmit, usuarioEditar, onCancelar }) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('usuario');

  useEffect(() => {
    if (usuarioEditar) {
      setNombre(usuarioEditar.nombre);
      setEmail(usuarioEditar.email);
      setRol(usuarioEditar.rol || 'usuario');
    } else {
      setNombre(''); setEmail(''); setPassword(''); setRol('usuario');
    }
  }, [usuarioEditar]);

  const handleSubmit = () => {
    if (!nombre || !email) {
      alert('Completa nombre y email');
      return;
    }
    const usuarioData = { nombre, email, rol };
    if (password || !usuarioEditar) {
      if (!password && !usuarioEditar) {
        alert('Contraseña requerida');
        return;
      }
      usuarioData.password = password;
    }
    onSubmit(usuarioData);
    setNombre(''); setEmail(''); setPassword(''); setRol('usuario');
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-6">
      <h2 className="text-2xl font-bold mb-4">
        {usuarioEditar ? 'Editar Usuario' : 'Crear Usuario'}
      </h2>
      
      <div className="space-y-4">
        <input
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg"
          placeholder="Nombre"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg"
          placeholder="Email"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg"
          placeholder={usuarioEditar ? "Nueva contraseña (opcional)" : "Contraseña"}
        />
        <select
          value={rol}
          onChange={(e) => setRol(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg"
        >
          <option value="usuario">Usuario</option>
          <option value="admin">Administrador</option>
        </select>
        
        <div className="flex gap-2">
          <button onClick={handleSubmit} className="flex-1 bg-blue-600 text-white py-2 rounded-lg">
            {usuarioEditar ? 'Actualizar' : 'Crear'}
          </button>
          {usuarioEditar && (
            <button onClick={onCancelar} className="flex-1 bg-gray-500 text-white py-2 rounded-lg">
              Cancelar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function UserList({ usuarios, onEditar, onEliminar }) {
  return (
    <div className="space-y-3">
      {usuarios.map(usuario => (
        <div key={usuario.id} className="bg-white p-4 rounded-lg shadow flex justify-between items-center">
          <div>
            <h3 className="font-bold">{usuario.nombre}</h3>
            <p className="text-gray-600 text-sm">{usuario.email}</p>
            <span className={`text-xs px-2 py-1 rounded ${
              usuario.rol === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'
            }`}>
              {usuario.rol}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => onEditar(usuario)}
              className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
            >
              Editar
            </button>
            <button
              onClick={() => onEliminar(usuario.id)}
              className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Eliminar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProtectedRoute({ usuario, requiredRole, children, onUnauthorized }) {
  if (!usuario) {
    return (
      <div className="max-w-2xl mx-auto mt-10 p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h2 className="text-xl font-bold text-yellow-800 mb-2">Acceso Denegado</h2>
        <p className="text-yellow-700 mb-4">Debes iniciar sesión.</p>
        <button onClick={onUnauthorized} className="bg-yellow-600 text-white px-4 py-2 rounded">
          Ir a Login
        </button>
      </div>
    );
  }

  if (requiredRole && usuario.rol !== requiredRole) {
    return (
      <div className="max-w-2xl mx-auto mt-10 p-6 bg-red-50 border border-red-200 rounded-lg">
        <h2 className="text-xl font-bold text-red-800 mb-2">Acceso Restringido</h2>
        <p className="text-red-700">No tienes permisos suficientes.</p>
      </div>
    );
  }

  return <>{children}</>;
}

function Profile({ usuario }) {
  return (
    <div className="max-w-2xl mx-auto mt-10">
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-6 text-white">
          <h1 className="text-3xl font-bold">Mi Perfil</h1>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <span className="text-gray-600 font-medium">Nombre:</span>
            <span className="ml-2 text-gray-800 text-lg">{usuario.nombre}</span>
          </div>
          <div>
            <span className="text-gray-600 font-medium">Email:</span>
            <span className="ml-2 text-gray-800">{usuario.email}</span>
          </div>
          <div>
            <span className="text-gray-600 font-medium">Rol:</span>
            <span className={`ml-2 px-3 py-1 rounded-full ${
              usuario.rol === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'
            }`}>
              {usuario.rol === 'admin' ? '👑 Administrador' : '👤 Usuario'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ========== APP PRINCIPAL ==========
function App() {
  const [currentView, setCurrentView] = useState('home');
  const [usuarioEditar, setUsuarioEditar] = useState(null);
  const { usuarios, agregarUsuario, editarUsuario, eliminarUsuario } = useUsers();
  const { usuario } = useAuth();

  const handleSubmitUsuario = (usuarioData) => {
    if (usuarioEditar) {
      editarUsuario(usuarioEditar.id, usuarioData);
      setUsuarioEditar(null);
    } else {
      agregarUsuario(usuarioData);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar currentView={currentView} onNavigate={setCurrentView} />
      
      <div className="container mx-auto p-6">
        {currentView === 'home' && (
          <div className="text-center mt-20">
            <h1 className="text-4xl font-bold mb-4">Bienvenido al Sistema CRUD</h1>
            <p className="text-gray-600 mb-8">
              {usuario ? `Hola, ${usuario.nombre}!` : 'Por favor inicia sesión'}
            </p>
          </div>
        )}

        {currentView === 'login' && (
          <LoginForm usuarios={usuarios} onLoginSuccess={() => setCurrentView('home')} />
        )}

        {currentView === 'usuarios' && (
          <ProtectedRoute
            usuario={usuario}
            requiredRole="admin"
            onUnauthorized={() => setCurrentView('login')}
          >
            <div className="max-w-4xl mx-auto">
              <h1 className="text-3xl font-bold mb-6">Gestión de Usuarios</h1>
              <UserForm
                onSubmit={handleSubmitUsuario}
                usuarioEditar={usuarioEditar}
                onCancelar={() => setUsuarioEditar(null)}
              />
              <UserList
                usuarios={usuarios}
                onEditar={setUsuarioEditar}
                onEliminar={eliminarUsuario}
              />
            </div>
          </ProtectedRoute>
        )}

        {currentView === 'perfil' && (
          <ProtectedRoute usuario={usuario} onUnauthorized={() => setCurrentView('login')}>
            <Profile usuario={usuario} />
          </ProtectedRoute>
        )}
      </div>
    </div>
  );
}

export default function AppWithAuth() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}