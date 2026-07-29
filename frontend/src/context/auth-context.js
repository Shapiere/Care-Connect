import { createContext } from 'react';

/**
 * Objek context dipisah dari provider-nya.
 *
 * Dengan begini file provider hanya mengekspor komponen, sehingga Fast Refresh
 * bisa memperbarui provider tanpa kehilangan state (aturan
 * react-refresh/only-export-components).
 */
export const AuthContext = createContext(null);
