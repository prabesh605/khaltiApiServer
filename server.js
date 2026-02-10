require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const HEADERS = {
  Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
  "Content-Type": "application/json",
};

// 👉 Initiate payment
app.post("/pay", async (req, res) => {
  try {
    const payload = {
      return_url: "http://localhost:3000/callback",
      website_url: "http://localhost:3000",
      amount: 1000, // Rs 10 test
      purchase_order_id: `order_${Date.now()}`,
      purchase_order_name: "Test Product",
      customer_info: {
        name: "Test User",
        email: "test@example.com",
        phone: "9800000001",
      },
    };

    const response = await axios.post(
      `${process.env.BASE_URL}/epayment/initiate/`,
      payload,
      { headers: HEADERS }
    );

    // Send payment URL to frontend
    res.json(response.data);
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Payment initiation failed" });
  }
});

// 👉 Callback after payment
app.get("/callback", async (req, res) => {
  const { pidx, status } = req.query;

  try {
    // Verify using lookup API
    const lookup = await axios.post(
      `${process.env.BASE_URL}/epayment/lookup/`,
      { pidx },
      { headers: HEADERS }
    );

    const data = lookup.data;

    if (data.status === "Completed") {
      res.send(`
        <h2>✅ Payment Successful</h2>
        <p>Transaction ID: ${data.transaction_id}</p>
        <a href="/">Go Home</a>
      `);
    } else {
      res.send(`
        <h2>❌ Payment Failed or Pending</h2>
        <p>Status: ${data.status}</p>
        <a href="/">Go Home</a>
      `);
    }
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.send("<h2>Error verifying payment</h2>");
  }
});

app.listen(process.env.PORT, () => {
  console.log(`🚀 Server running on http://localhost:${process.env.PORT}`);
});
