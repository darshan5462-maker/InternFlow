import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import {
  closeExpiredInternships,
  syncExpiredOffers
} from './services/internshipLifecycleService.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    await Promise.all([closeExpiredInternships(), syncExpiredOffers()]);

    // Periodically close expired internship opportunities & expire lapsed offers every 15 minutes
    const lifecycleInterval = setInterval(() => {
      closeExpiredInternships().catch((err) =>
        console.error('Auto-close internships error:', err.message)
      );
      syncExpiredOffers().catch((err) =>
        console.error('Sync expired offers error:', err.message)
      );
    }, 15 * 60 * 1000);
    lifecycleInterval.unref();

    app.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
