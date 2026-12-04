const express = require("express");
const router = express.Router();
const { addEmployee, getAllEmployees, updateEmployee, deleteEmployee } = require("../controllers/employeeController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect, adminOnly);
router.route("/").post(addEmployee).get(getAllEmployees);
router.route("/:id").put(updateEmployee).delete(deleteEmployee);

module.exports = router;
