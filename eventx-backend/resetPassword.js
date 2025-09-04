const bcrypt = require("bcryptjs");
const { MongoClient, ObjectId } = require("mongodb");

// Change these values if needed
const uri = "mongodb://127.0.0.1:27017"; // local MongoDB connection
const dbName = "eventx"; // your database name
const userId = "68acc8458b10c51d74cbb96c"; // user _id from Compass
const newPassword = "123456"; // new password

async function resetPassword() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const users = db.collection("users");

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await users.updateOne(
      { _id: new ObjectId(userId) },
      { $set: { password: hashedPassword } }
    );

    console.log("✅ Password reset successfully!");
  } catch (err) {
    console.error("❌ Error:", err);
  } finally {
    await client.close();
  }
}

resetPassword();
