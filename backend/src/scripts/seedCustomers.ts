import '../config';
import { addLog, backupDatabase, data, init, save } from '../database/db';
import { seedSyntheticCustomers } from '../database/seed';

init();
const backup = backupDatabase('manual-seed');
const added = seedSyntheticCustomers(data());
data().meta.seededSynthetic = true;
if (added > 0) {
  addLog({ id: 'system', name: 'System', role: 'system' }, 'database.seed', '', `Seeded ${added} synthetic demonstration customers via CLI`);
}
save();
console.log(`Seed complete: added ${added} new synthetic customer(s).${backup ? ` Backup saved at ${backup}` : ''}`);
