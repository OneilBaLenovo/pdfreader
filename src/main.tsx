import { createRoot } from 'react-dom/client'
import '@/lib/polyfills';
import App from '@/App'
import '@fontsource-variable/vazirmatn';
import '@/index.css'

createRoot(document.getElementById("root")!).render(<App />);
