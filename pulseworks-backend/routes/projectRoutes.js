
const express = require("express");
const router = express.Router();

const {
    createProject,
    getAllProjects,
    updateProject,
    deleteProject,
    assignProjectEmployee,
    removeProjectEmployee
} = require("../controllers/projectController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// All routes require login
router.use(protect);

// Normal users and admins can view permitted projects
router.get("/", getAllProjects);

// Only admins can manage projects
router.post("/", adminOnly, createProject);

router.patch("/:id/assign", adminOnly, assignProjectEmployee);
router.delete("/:id/assign/:employeeId", adminOnly, removeProjectEmployee);

router.route("/:id")
    .put(adminOnly, updateProject)
    .delete(adminOnly, deleteProject);

module.exports = router;
