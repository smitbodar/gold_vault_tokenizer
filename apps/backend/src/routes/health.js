const express = require("express");
const config = require("../config");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: config.appName,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;

