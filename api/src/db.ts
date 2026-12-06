import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let server: MongoMemoryServer | null = null;

/**
 * An in-memory MongoDB, started with the process. No connection string to
 * provision and nothing left behind: a reader can run this demo with one
 * command, which is the difference between an article they trust and one
 * they skim. Set MONGODB_URI to point at a real server instead.
 */
export const connect = async () => {
  const existing = process.env.MONGODB_URI;
  if (existing) {
    await mongoose.connect(existing);
    return existing;
  }

  server = await MongoMemoryServer.create();
  const uri = server.getUri();
  await mongoose.connect(uri);
  return uri;
};

export const disconnect = async () => {
  await mongoose.disconnect();
  await server?.stop();
};
