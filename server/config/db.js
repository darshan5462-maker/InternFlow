import dns from 'node:dns';
import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the configured MONGO_URI.
 */
export const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  // Some Windows ISP/local DNS resolvers reject SRV queries (querySrv ECONNREFUSED);
  // use public DNS resolvers for mongodb+srv:// URIs if needed.
  if (uri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri);
  return conn;
};
