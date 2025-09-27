import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/login/Login';
import Register from './pages/register/Register';
import Home from './pages/home/Home';
import EmbedForm from './components/EmbedForm';
import Demo from './pages/demo/Demo';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-grow container mx-auto p-4">
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/home" element={<Home />} />
              <Route path="/embed" element={<EmbedForm />} />
              <Route path="/demo" element={<Demo />} />
              <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes>
          </main>
          <footer className="bg-gray-100 p-4 text-center">
            Medical Steganography System © {new Date().getFullYear()}
          </footer>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;