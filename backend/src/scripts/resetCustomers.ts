import '../config';
import { addLog, data, init, save } from '../database/db';

if (!process.argv.includes('--confirm')) { console.error('This permanently deletes ALL customers, their transactions and tickets (admins and settings are kept).\nRe-run with: npm run reset-customers -- --confirm'); process.exit(1); }
init(); const n = data().users.filter(u => u.role === 'customer').length;
data().users = data().users.filter(u => u.role !== 'customer'); data().tickets = [];
addLog({ id: 'system', name: 'System', role: 'system' }, 'customers.reset', '', `${n} customers removed via CLI`); save(); console.log(`Removed ${n} customers. Admin accounts kept.`);
