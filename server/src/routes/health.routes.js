import express from "express";
import mongoose from "mongoose";

const router = express.Router();

router.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        data: {
            status: "ok",
            database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
            timestamp: new Date().toISOString(),
        },
    });
});

export default router;
