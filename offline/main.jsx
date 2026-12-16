import '../src/utils/polyfills';
import '../src/utils/katexGlobal';
import './offline.css';
import { createRoot } from 'react-dom/client';
import OfflineApp from './OfflineApp';

createRoot(document.getElementById('root')).render(<OfflineApp />);
