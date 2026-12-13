import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app";
import { User } from "../src/app/modules/user/user.model";
import { createToken } from "../src/app/modules/Auth/auth.utils";

let mongo: MongoMemoryServer | undefined;

const tokenFor = (userId: string, role: string) =>
  createToken({ userId, role }, process.env.JWT_ACCESS_SECRET as string, "1h");

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  await User.create({
    id: "S-0001",
    email: "student@example.com",
    password: "student-pass",
    needsPasswordChange: false,
    role: "student",
  });
  await User.create({
    id: "SA-0001",
    email: "superadmin@example.com",
    password: "super-pass",
    needsPasswordChange: false,
    role: "superAdmin",
  });
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongo?.stop();
});

describe("root route", () => {
  it("GET / responds with a health message", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("unknown routes return 404", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
  });
});

describe("auth: login", () => {
  it("rejects a wrong password", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ id: "S-0001", password: "wrong-password" });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("rejects an unknown user", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ id: "nobody", password: "whatever" });
    expect(res.status).toBe(404);
  });

  it("returns an access token for valid credentials", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ id: "S-0001", password: "student-pass" });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });
});

describe("authorization", () => {
  it("returns 401 for a protected route without a token", async () => {
    const res = await request(app).get("/api/v1/students");
    expect(res.status).toBe(401);
  });

  it("does not let a student access an admin-only route", async () => {
    const res = await request(app)
      .get("/api/v1/admins")
      .set("Authorization", tokenFor("S-0001", "student"));
    expect(res.status).toBe(401);
  });

  it("lets a superAdmin access the admin route", async () => {
    const res = await request(app)
      .get("/api/v1/admins")
      .set("Authorization", tokenFor("SA-0001", "superAdmin"));
    expect(res.status).toBe(200);
  });
});
