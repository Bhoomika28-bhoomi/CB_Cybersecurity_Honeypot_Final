import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const makeId = () => crypto.randomBytes(5).toString('hex');
const money = (n: number) => Math.round(n * 100) / 100;

interface SeedProfile {
  customerId: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  address: string;
  accountType: 'Savings Account' | 'Current Account' | 'Salary Account';
  ifsc: string;
  branch: string;
  status: 'active' | 'inactive' | 'suspended';
  openingBalance: number;
  createdMonthsAgo: number;
  lastLoginDaysAgo: number | null;
  lastLoginIp: string | null;
  txCount: number;
}

const PROFILES: SeedProfile[] = [
  { customerId: 'CIT100001', name: 'Aarav Deshmukh', email: 'aarav.deshmukh@citris-demo.in', phone: '9000010001', dob: '1994-03-14', address: '14 MG Road, Gubbi, Tumakuru 572216', accountType: 'Salary Account', ifsc: 'CITR0000001', branch: 'Citris Main Branch', status: 'active', openingBalance: 65000, createdMonthsAgo: 5, lastLoginDaysAgo: 1, lastLoginIp: '10.24.12.14', txCount: 8 },
  { customerId: 'CIT100002', name: 'Ananya Kulkarni', email: 'ananya.kulkarni@citris-demo.in', phone: '9000010002', dob: '1997-07-22', address: '22 Vidyanagar 2nd Cross, Tumakuru 572103', accountType: 'Savings Account', ifsc: 'CITR0000001', branch: 'Citris Main Branch', status: 'active', openingBalance: 48000, createdMonthsAgo: 5, lastLoginDaysAgo: 2, lastLoginIp: '10.24.12.19', txCount: 7 },
  { customerId: 'CIT100003', name: 'Rohan Hegde', email: 'rohan.hegde@citris-demo.in', phone: '9000010003', dob: '1991-11-08', address: '108 Indiranagar 100ft Rd, Bengaluru 560038', accountType: 'Current Account', ifsc: 'CITR0000002', branch: 'Citris Bengaluru Branch', status: 'active', openingBalance: 145000, createdMonthsAgo: 4, lastLoginDaysAgo: 0, lastLoginIp: '10.24.15.41', txCount: 9 },
  { customerId: 'CIT100004', name: 'Meera Nair', email: 'meera.nair@citris-demo.in', phone: '9000010004', dob: '1995-01-19', address: '45 Jayanagar 4th Block, Bengaluru 560011', accountType: 'Salary Account', ifsc: 'CITR0000002', branch: 'Citris Bengaluru Branch', status: 'active', openingBalance: 82000, createdMonthsAgo: 4, lastLoginDaysAgo: 3, lastLoginIp: '10.24.18.22', txCount: 8 },
  { customerId: 'CIT100005', name: 'Karthik Gowda', email: 'karthik.gowda@citris-demo.in', phone: '9000010005', dob: '1989-09-30', address: '71 Gokulam 3rd Stage, Mysuru 570002', accountType: 'Savings Account', ifsc: 'CITR0000003', branch: 'Citris Mysuru Branch', status: 'active', openingBalance: 54000, createdMonthsAgo: 4, lastLoginDaysAgo: 5, lastLoginIp: '10.24.21.11', txCount: 6 },
  { customerId: 'CIT100006', name: 'Sneha Joshi', email: 'sneha.joshi@citris-demo.in', phone: '9000010006', dob: '1998-04-12', address: '19 Ashok Nagar, Hubballi 580032', accountType: 'Savings Account', ifsc: 'CITR0000001', branch: 'Citris Main Branch', status: 'active', openingBalance: 38000, createdMonthsAgo: 3, lastLoginDaysAgo: 1, lastLoginIp: '10.24.12.37', txCount: 7 },
  { customerId: 'CIT100007', name: 'Vikramaditya Rao', email: 'vikram.rao@citris-demo.in', phone: '9000010007', dob: '1986-12-03', address: '302 Koramangala 6th Block, Bengaluru 560095', accountType: 'Current Account', ifsc: 'CITR0000002', branch: 'Citris Bengaluru Branch', status: 'active', openingBalance: 185000, createdMonthsAgo: 3, lastLoginDaysAgo: 2, lastLoginIp: '10.24.15.88', txCount: 10 },
  { customerId: 'CIT100008', name: 'Priya Shetty', email: 'priya.shetty@citris-demo.in', phone: '9000010008', dob: '1996-08-27', address: '55 Bejai Church Road, Mangaluru 575004', accountType: 'Salary Account', ifsc: 'CITR0000004', branch: 'Citris Coastal Branch', status: 'active', openingBalance: 74000, createdMonthsAgo: 3, lastLoginDaysAgo: 4, lastLoginIp: '10.24.30.15', txCount: 7 },
  { customerId: 'CIT100009', name: 'Siddharth Menon', email: 'siddharth.menon@citris-demo.in', phone: '9000010009', dob: '1992-06-15', address: '11 Malleshwaram 8th Cross, Bengaluru 560003', accountType: 'Savings Account', ifsc: 'CITR0000002', branch: 'Citris Bengaluru Branch', status: 'active', openingBalance: 61000, createdMonthsAgo: 2, lastLoginDaysAgo: 1, lastLoginIp: '10.24.16.44', txCount: 6 },
  { customerId: 'CIT100010', name: 'Kavya Bhat', email: 'kavya.bhat@citris-demo.in', phone: '9000010010', dob: '1999-02-09', address: '8 Car Street, Udupi 576101', accountType: 'Savings Account', ifsc: 'CITR0000004', branch: 'Citris Coastal Branch', status: 'inactive', openingBalance: 32000, createdMonthsAgo: 2, lastLoginDaysAgo: 25, lastLoginIp: '10.24.30.67', txCount: 5 },
  { customerId: 'CIT100011', name: 'Arjun Patil', email: 'arjun.patil@citris-demo.in', phone: '9000010011', dob: '1990-10-18', address: '64 Tilakwadi 1st Gate, Belagavi 590006', accountType: 'Salary Account', ifsc: 'CITR0000001', branch: 'Citris Main Branch', status: 'active', openingBalance: 91000, createdMonthsAgo: 2, lastLoginDaysAgo: 3, lastLoginIp: '10.24.14.90', txCount: 8 },
  { customerId: 'CIT100012', name: 'Divya Subramanian', email: 'divya.subramanian@citris-demo.in', phone: '9000010012', dob: '1993-05-24', address: '29 HSR Layout Sector 2, Bengaluru 560102', accountType: 'Savings Account', ifsc: 'CITR0000002', branch: 'Citris Bengaluru Branch', status: 'active', openingBalance: 67500, createdMonthsAgo: 2, lastLoginDaysAgo: 0, lastLoginIp: '10.24.15.102', txCount: 8 },
  { customerId: 'CIT100013', name: 'Nikhil Kamath', email: 'nikhil.kamath@citris-demo.in', phone: '9000010013', dob: '1988-01-11', address: '92 Kuvempunagar, Mysuru 570023', accountType: 'Current Account', ifsc: 'CITR0000003', branch: 'Citris Mysuru Branch', status: 'suspended', openingBalance: 112000, createdMonthsAgo: 1, lastLoginDaysAgo: 18, lastLoginIp: '10.24.21.99', txCount: 6 },
  { customerId: 'CIT100014', name: 'Pooja Murthy', email: 'pooja.murthy@citris-demo.in', phone: '9000010014', dob: '1996-11-05', address: '17 BH Road, Gubbi, Tumakuru 572216', accountType: 'Savings Account', ifsc: 'CITR0000001', branch: 'Citris Main Branch', status: 'active', openingBalance: 44000, createdMonthsAgo: 1, lastLoginDaysAgo: 1, lastLoginIp: '10.24.12.53', txCount: 7 },
  { customerId: 'CIT100015', name: 'Aditya Iyer', email: 'aditya.iyer@citris-demo.in', phone: '9000010015', dob: '1992-07-07', address: '410 Whitefield Main Rd, Bengaluru 560066', accountType: 'Salary Account', ifsc: 'CITR0000002', branch: 'Citris Bengaluru Branch', status: 'active', openingBalance: 98000, createdMonthsAgo: 1, lastLoginDaysAgo: 2, lastLoginIp: '10.24.19.31', txCount: 9 },
  { customerId: 'CIT100016', name: 'Shreya Pai', email: 'shreya.pai@citris-demo.in', phone: '9000010016', dob: '2000-03-29', address: '33 Kadri Hills, Mangaluru 575002', accountType: 'Savings Account', ifsc: 'CITR0000004', branch: 'Citris Coastal Branch', status: 'active', openingBalance: 36000, createdMonthsAgo: 1, lastLoginDaysAgo: 6, lastLoginIp: '10.24.30.81', txCount: 6 },
  { customerId: 'CIT100017', name: 'Varun Acharya', email: 'varun.acharya@citris-demo.in', phone: '9000010017', dob: '1995-09-16', address: '52 Vinoba Nagar, Shivamogga 577204', accountType: 'Savings Account', ifsc: 'CITR0000001', branch: 'Citris Main Branch', status: 'inactive', openingBalance: 29500, createdMonthsAgo: 0, lastLoginDaysAgo: 31, lastLoginIp: '10.24.14.12', txCount: 5 },
  { customerId: 'CIT100018', name: 'Nandini Rao', email: 'nandini.rao@citris-demo.in', phone: '9000010018', dob: '1991-04-21', address: '83 Saraswathipuram, Mysuru 570009', accountType: 'Salary Account', ifsc: 'CITR0000003', branch: 'Citris Mysuru Branch', status: 'active', openingBalance: 76000, createdMonthsAgo: 0, lastLoginDaysAgo: 1, lastLoginIp: '10.24.21.45', txCount: 8 },
  { customerId: 'CIT100019', name: 'Rahul Kini', email: 'rahul.kini@citris-demo.in', phone: '9000010019', dob: '1987-08-14', address: '205 PJ Extension, Davanagere 577002', accountType: 'Current Account', ifsc: 'CITR0000001', branch: 'Citris Main Branch', status: 'suspended', openingBalance: 130000, createdMonthsAgo: 0, lastLoginDaysAgo: 14, lastLoginIp: '10.24.13.77', txCount: 6 },
  { customerId: 'CIT100020', name: 'Deepika Verma', email: 'deepika.verma@citris-demo.in', phone: '9000010020', dob: '1997-12-10', address: '49 Sadashivanagar, Bengaluru 560080', accountType: 'Savings Account', ifsc: 'CITR0000002', branch: 'Citris Bengaluru Branch', status: 'active', openingBalance: 58000, createdMonthsAgo: 0, lastLoginDaysAgo: 0, lastLoginIp: '10.24.16.19', txCount: 7 },
];

function buildTransactions(index: number, count: number, createdAt: Date) {
  const templates = [
    { desc: 'Monthly Salary Credit - TechCorp India', category: 'Salary Credit', type: 'credit', base: 42000 },
    { desc: 'UPI Payment - Metro Fresh Mart', category: 'UPI', type: 'debit', base: 1450 },
    { desc: 'ATM Cash Withdrawal - Citris ATM #14', category: 'ATM Withdrawal', type: 'debit', base: 5000 },
    { desc: 'Online Shopping - Flipkart Retail', category: 'Online Shopping', type: 'debit', base: 3290 },
    { desc: 'NEFT Bank Transfer - Family Support', category: 'Transfer', type: 'debit', base: 8500 },
    { desc: 'BESCOM Electricity Bill Payment', category: 'Utilities', type: 'debit', base: 1840 },
    { desc: 'Cash Counter Deposit - Main Branch', category: 'Deposit', type: 'credit', base: 12000 },
    { desc: 'Branch Cash Withdrawal', category: 'Withdrawal', type: 'debit', base: 4000 },
    { desc: 'UPI Payment - Café & Dining', category: 'UPI', type: 'debit', base: 780 },
    { desc: 'Online Shopping - Amazon Pay India', category: 'Online Shopping', type: 'debit', base: 2499 },
  ];

  const now = Date.now();
  const minTime = createdAt.getTime();
  const span = Math.max(now - minTime, 7 * 86400_000);
  const txs: any[] = [];

  for (let i = 0; i < count; i++) {
    const tpl = templates[(index + i) % templates.length];
    const variance = ((index * 137 + i * 293) % 900) + 100;
    const amount = money(tpl.base + (tpl.type === 'credit' ? variance * 5 : variance));
    const offset = Math.round(((i + 1) / (count + 1)) * span);
    const dt = new Date(Math.min(now - 3600_000, minTime + offset));
    txs.push({
      id: makeId(),
      date: dt.toISOString(),
      desc: tpl.desc,
      category: tpl.category,
      type: tpl.type,
      amount,
      ref: 'CB' + (100000 + index * 100 + i) + makeId().slice(0, 4).toUpperCase(),
    });
  }

  txs.sort((a, b) => b.date.localeCompare(a.date));
  return txs;
}

export function seedSyntheticCustomers(db: any): number {
  db.users ||= [];
  db.meta ||= { counter: 0, schema: 3 };

  const existingEmails = new Set(db.users.map((u: any) => String(u.email || '').toLowerCase()));
  const existingCustomerIds = new Set(db.users.map((u: any) => u.customerId).filter(Boolean));

  // Pre-compute one bcrypt hash for synthetic demo accounts (never stored in plaintext)
  const demoPassHash = bcrypt.hashSync('DemoUser@2026', 10);
  let added = 0;

  PROFILES.forEach((p, idx) => {
    if (existingEmails.has(p.email.toLowerCase()) || existingCustomerIds.has(p.customerId)) {
      return;
    }

    const createdAt = new Date();
    createdAt.setMonth(createdAt.getMonth() - p.createdMonthsAgo);
    createdAt.setDate(Math.max(1, (idx % 24) + 1));

    const transactions = buildTransactions(idx + 1, p.txCount, createdAt);
    const credits = transactions.filter(t => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
    const debits = transactions.filter(t => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const currentBalance = money(p.openingBalance + credits - debits);

    const lastLogin =
      p.lastLoginDaysAgo === null
        ? null
        : new Date(Date.now() - p.lastLoginDaysAgo * 86400_000 - (idx + 1) * 1800_000).toISOString();

    db.users.push({
      id: makeId(),
      role: 'customer',
      customerId: p.customerId,
      name: p.name,
      email: p.email.toLowerCase(),
      phone: p.phone,
      dob: p.dob,
      address: p.address,
      status: p.status,
      passHash: demoPassHash,
      invite: null,
      tokenVersion: 0,
      language: 'en',
      createdAt: createdAt.toISOString(),
      lastLogin,
      lastLoginIp: p.lastLoginIp,
      account: {
        number: '1100' + String(100000001 + idx),
        ifsc: p.ifsc,
        branch: p.branch,
        type: p.accountType,
        openingBalance: p.openingBalance,
        balance: currentBalance,
      },
      transactions,
      beneficiaries: [
        {
          id: makeId(),
          name: PROFILES[(idx + 1) % PROFILES.length].name,
          account: '1100' + String(100000001 + ((idx + 1) % PROFILES.length)),
          ifsc: PROFILES[(idx + 1) % PROFILES.length].ifsc,
          nickname: PROFILES[(idx + 1) % PROFILES.length].name.split(' ')[0],
        },
      ],
      card: {
        last4: String(4100 + idx),
        expiry: '08/30',
        blocked: p.status === 'suspended',
        limit: 50000,
        online: p.status === 'active',
      },
      complaints: [],
      chat: [],
      notifications: [
        {
          id: makeId(),
          date: createdAt.toISOString(),
          title: 'Welcome to Citris Banking',
          body: 'Your demonstration account is active and ready.',
          read: true,
        },
      ],
    });
    added++;
  });

  db.meta.counter = Math.max(Number(db.meta.counter || 0), PROFILES.length);
  return added;
}
