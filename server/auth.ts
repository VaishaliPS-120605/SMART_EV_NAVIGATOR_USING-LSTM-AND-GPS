import * as bcrypt from "bcrypt";
// @ts-ignore: jsonwebtoken has a default export runtime shape with esModuleInterop
import jsonwebtoken from "jsonwebtoken";
import { Router } from "express";
import type { Request, Response } from "express";
import { Collection } from "mongodb";
import { getMongoClient } from "./db-client.js";

const router = Router();

let usersCollection: Collection | null = null;
const JWT_SECRET = process.env.JWT_SECRET ?? "";
const jwt = (jsonwebtoken as any)?.default ?? jsonwebtoken;

if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET in environment variables");
}

export async function initializeAuthDatabase(): Promise<void> {
  const client = getMongoClient();
  if (!client) {
    throw new Error("MongoDB client is not initialized");
  }

  const db = client.db("ev_charging");
  usersCollection = db.collection("users");
  await usersCollection.createIndex({ email: 1 }, { unique: true });
  console.log("[Auth] MongoDB collections initialized");
}

router.post("/register", async (req: Request, res: Response) => {
  if (!usersCollection) {
    return res.status(500).json({ message: "Auth database is not initialized" });
  }

  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email, and password are required." });
  }

  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters long." });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      createdAt: new Date(),
    };

    const insertResult = await usersCollection.insertOne(newUser);

    const user = {
      id: insertResult.insertedId.toString(),
      name: newUser.name,
      email: newUser.email,
    };

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.status(201).json({ token, user });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A user with that email already exists." });
    }
    console.error("Register error:", error);
    return res.status(500).json({ message: "Failed to register user." });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  if (!usersCollection) {
    return res.status(500).json({ message: "Auth database is not initialized" });
  }

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const user = await usersCollection.findOne({ email: normalizedEmail });

    if (!user || !user.password) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const isCorrectPassword = await bcrypt.compare(password, user.password);
    if (!isCorrectPassword) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const payload = {
      userId: user._id.toString(),
      email: user.email,
    };

    const token = jwt.sign(payload, JWT_SECRET, {
      expiresIn: "7d",
    });

    const responseUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    };

    return res.status(200).json({ token, user: responseUser });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Failed to log in." });
  }
});

export default router;
