const express = require("express");

const router = express.Router();

router.use("/auth", require("./auth.routes"));
router.use("/catalog", require("./catalog.routes"));

module.exports = router;