const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        message: "FinOpsX Backend is running successfully!"
    });
});

app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            status: "OK",
            database: "MySQL Connected",
            message: "FinOpsX API is working"
        });
    } catch (error) {
        console.error("Database error:", error);

        res.status(500).json({
            status: "ERROR",
            database: "MySQL Connection Failed",
            message: error.message
        });
    }
});

app.get("/api/cases", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM cases ORDER BY id ASC"
        );

        res.json(rows);
    } catch (error) {
        console.error("Error fetching cases:", error);

        res.status(500).json({
            error: "Failed to fetch cases",
            details: error.message
        });
    }
});

app.get("/api/cases/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM cases WHERE id = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                error: "Case not found"
            });
        }

        res.json(rows[0]);
    } catch (error) {
        console.error("Error fetching case:", error);

        res.status(500).json({
            error: "Failed to fetch case",
            details: error.message
        });
    }
});

app.post("/api/cases", async (req, res) => {
    try {
        const {
            customer_name,
            issue,
            amount,
            risk,
            status
        } = req.body;

        if (
            !customer_name ||
            !issue ||
            amount === undefined ||
            !risk ||
            !status
        ) {
            return res.status(400).json({
                error: "All fields are required"
            });
        }

        const [latest] = await db.query(
            "SELECT case_number FROM cases ORDER BY id DESC LIMIT 1"
        );

        let nextNumber = 1001;

        if (latest.length > 0 && latest[0].case_number) {
            const lastNumber = parseInt(
                latest[0].case_number.replace("#", ""),
                10
            );

            if (!isNaN(lastNumber)) {
                nextNumber = lastNumber + 1;
            }
        }

        const caseNumber = `#${nextNumber}`;

        const [result] = await db.query(
            `INSERT INTO cases
            (case_number, customer_name, issue, amount, risk, status)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                caseNumber,
                customer_name,
                issue,
                amount,
                risk,
                status
            ]
        );

        res.status(201).json({
            message: "Case created successfully",
            id: result.insertId,
            case_number: caseNumber,
            customer_name,
            issue,
            amount,
            risk,
            status
        });
    } catch (error) {
        console.error("Error creating case:", error);

        res.status(500).json({
            error: "Failed to create case",
            details: error.message
        });
    }
});

app.get("/api/audit-logs", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM audit_logs ORDER BY id DESC"
        );

        res.json(rows);
    } catch (error) {
        console.error("Error fetching audit logs:", error);

        res.status(500).json({
            error: "Failed to fetch audit logs",
            details: error.message
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(
        `FinOpsX Backend running on http://localhost:${PORT}`
    );
});