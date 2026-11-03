
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { IS_STAGING } from './app'

// Ensure the document has light mode class only
document.documentElement.classList.remove('dark');
document.documentElement.classList.add('light');

// Staging gets a maroon theme (index.css) so it is easy to tell apart from live
if (IS_STAGING) document.documentElement.classList.add('staging');

createRoot(document.getElementById("root")!).render(<App />);
