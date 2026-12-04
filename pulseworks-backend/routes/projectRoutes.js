const express = require("express");
const router = express.Router();
const { createProject, getAllProjects, updateProject, deleteProject, assignProjectEmployee, removeProjectEmployee } = require("../controllers/projectController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect, adminOnly);
router.route("/").post(createProject).get(getAllProjects);
router.patch("/:id/assign", assignProjectEmployee);
router.delete("/:id/assign/:employeeId", removeProjectEmployee);
router.route("/:id").put(updateProject).delete(deleteProject);

module.exports = router;
