import 'dotenv/config';
import bcrypt from 'bcryptjs';
import readline from 'readline';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const ask = (rl, question) =>
  new Promise((resolve) => rl.question(question, (answer) => resolve(answer.trim())));

const run = async () => {
  try {
    await connectDB();

    let name = process.env.ADMIN_NAME;
    let email = process.env.ADMIN_EMAIL;
    let password = process.env.ADMIN_PASSWORD;

    if (!email || !password || !name) {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      if (!name) name = await ask(rl, 'Admin Full Name: ');
      if (!email) email = await ask(rl, 'Admin Email: ');
      if (!password) password = await ask(rl, 'Admin Password (min 8 chars, upper+lower+number): ');
      rl.close();
    }

    if (!name || !email || !password || password.length < 8) {
      console.error('Error: Valid name, email, and password (min 8 chars) are required.');
      process.exit(1);
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      console.log(`Admin user with email ${email} already exists.`);
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const admin = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'admin',
      isActive: true
    });

    console.log(`Admin account created successfully for ${admin.email} (${admin._id})`);
    process.exit(0);
  } catch (err) {
    console.error('Failed to create admin account:', err.message);
    process.exit(1);
  }
};

run();
