import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/global.css';
import './styles/components.css';
import './styles/dashboard.css';

createRoot(document.getElementById('root')).render(<App />);
