import { pool } from '../db';
import { sendDeadlineReminders } from './reminders';
console.log(`${await sendDeadlineReminders()} rappel(s) envoyé(s).`);
await pool.end();
