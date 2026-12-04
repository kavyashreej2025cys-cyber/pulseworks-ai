const express = require("express");
const router = express.Router();
const upload = require("../middleware/uploadMiddleware");
const { createNewTask, assignEmployeesToTask, getTasks, updateTaskStatus, updateTask, deleteTask, removeEmployeeFromTask } = require("../controllers/taskController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect, adminOnly);
router.post("/", upload.array("attachments", 5), createNewTask);
router.get("/", getTasks);
router.patch("/:id/assign", assignEmployeesToTask);
router.delete("/:id/assign/:employeeId", removeEmployeeFromTask);
router.patch("/:id/status", updateTaskStatus);
router.route("/:id").put(updateTask).delete(deleteTask);

module.exports = router;
