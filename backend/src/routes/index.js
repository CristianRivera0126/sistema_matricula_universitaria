const express = require("express");

const router = express.Router();

router.use("/auth", require("./auth.routes"));
router.use("/catalog", require("./catalog.routes"));
router.use("/enrollments", require("./enrollments.routes"));
router.use("/admin", require("./admin.routes"));

module.exports = router;