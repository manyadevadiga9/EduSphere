const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        const cloudDemo =
            process.env.CLOUD_DEMO === "true" ||
            process.env.RENDER === "true";

        const options = cloudDemo
            ? { dbName: "edusphere_demo" }
            : {};

        await mongoose.connect(
            process.env.MONGO_URI,
            options
        );

        if (
            cloudDemo &&
            mongoose.connection.name !== "edusphere_demo"
        ) {
            await mongoose.disconnect();
            throw new Error("Invalid cloud database");
        }

        console.log("MongoDB Connected Successfully");
        console.log("Database: " + mongoose.connection.name);

    } catch (error) {
        console.error("Database Connection Failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
