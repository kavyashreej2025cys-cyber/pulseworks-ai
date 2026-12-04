
const express = require("express");
const router = express.Router();

const upload = require("../middleware/uploadMiddleware");

const {
    createNewTask,
    assignEmployeesToTask,
    getTasks,
    updateTaskStatus,
    updateTask,
    deleteTask,
    removeEmployeeFromTask
} = require("../controllers/taskController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// All routes require login
router.use(protect);

// Normal users and admins can view their permitted tasks
router.get("/", getTasks);

// Only admins can manage tasks
router.post("/", adminOnly, upload.array("attachments", 5), createNewTask);

router.patch("/:id/assign", adminOnly, assignEmployeesToTask);
router.delete("/:id/assign/:employeeId", adminOnly, removeEmployeeFromTask);
router.patch("/:id/status", adminOnly, updateTaskStatus);

router.route("/:id")
    .put(adminOnly, updateTask)
    .delete(adminOnly, deleteTask);

module.exports = router;
