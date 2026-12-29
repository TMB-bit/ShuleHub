import { MongoClient } from "npm:mongodb@6.12.0";

Deno.serve(async (req: Request) => {
  if (req.method !== "GET" && req.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const uri = Deno.env.get("MONGODB_URI");
  if (!uri) {
    return Response.json(
      { ok: false, error: "MONGODB_URI secret is missing in this function runtime." },
      { status: 500 },
    );
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });

  try {
    await client.connect();
    await client.db("shule_hub").command({ ping: 1 });
    return Response.json({
      ok: true,
      message: "MongoDB Atlas connection successful.",
      database: "shule_hub",
    });
  } catch (error) {
    console.error("MongoDB connection test failed:", error);
    return Response.json(
      {
        ok: false,
        error: "MongoDB connection failed. Check the Atlas database user, password, Network Access IP access list, and connection URI.",
      },
      { status: 502 },
    );
  } finally {
    await client.close().catch((error) => {
      console.error("MongoDB client close failed:", error);
    });
  }
});