
const Project = require("../models/projectModel");
const Employee = require("../models/employeeModel");

const populateProject = (query) =>
    query
        .populate("assignedEmployees", "name email role")
        .populate("createdBy", "name email");


// Create a new project
const createProject = async (req, res, next) => {
    try {
        const { name, description = "", dueDate } = req.body;

        if (!name?.trim() || !dueDate) {
            return res.status(400).json({
                success: false,
                message: "Project name and due date are required"
            });
        }

        const parsed = new Date(dueDate);

        if (Number.isNaN(parsed.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid due date"
            });
        }

        if (parsed < new Date(new Date().setHours(0, 0, 0, 0))) {
            return res.status(400).json({
                success: false,
                message: "Due date cannot be in the past"
            });
        }

        const project = await Project.create({
            name: name.trim(),
            description,
            dueDate: parsed,
            assignedEmployees: [],
            createdBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Project created successfully",
            project: await populateProject(
                Project.findById(project._id)
            )
        });

    } catch (error) {
        next(error);
    }
};


// Get all projects according to user permissions
const getAllProjects = async (req, res, next) => {
    try {
        const isAdmin = req.user.role === "admin";

        // Admins can see all projects.
        // Normal users can see only projects they created.
        const filter = isAdmin
            ? {}
            : { createdBy: req.user._id };

        const projects = await populateProject(
            Project.find(filter)
        ).sort({ createdAt: -1 });

        return res.json({
            success: true,
            count: projects.length,
            projects
        });

    } catch (error) {
        next(error);
    }
};


// Update project
const updateProject = async (req, res, next) => {
    try {
        const { name, description, dueDate } = req.body;

        const project = await Project.findByIdAndUpdate(
            req.params.id,
            { name, description, dueDate },
            { new: true, runValidators: true }
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        return res.json({
            success: true,
            message: "Project updated successfully",
            project: await populateProject(
                Project.findById(project._id)
            )
        });

    } catch (error) {
        next(error);
    }
};


// Delete project
const deleteProject = async (req, res, next) => {
    try {
        const project = await Project.findByIdAndDelete(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        const Task = require("../models/taskModel");

        await Task.updateMany(
            { project: project._id },
            { $set: { project: null } }
        );

        return res.json({
            success: true,
            message: "Project deleted; linked tasks now have no project"
        });

    } catch (error) {
        next(error);
    }
};


// Assign employee to project
const assignProjectEmployee = async (req, res, next) => {
    try {
        const { employeeId } = req.body;

        const [project, employee] = await Promise.all([
            Project.findById(req.params.id),
            Employee.findById(employeeId)
        ]);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        if (!project.assignedEmployees.some(
            id => id.equals(employee._id)
        )) {
            project.assignedEmployees.push(employee._id);
        }

        await project.save();

        return res.json({
            success: true,
            message: "Employee assigned to project",
            project: await populateProject(
                Project.findById(project._id)
            )
        });

    } catch (error) {
        next(error);
    }
};


// Remove employee from project
const removeProjectEmployee = async (req, res, next) => {
    try {
        const project = await Project.findByIdAndUpdate(
            req.params.id,
            {
                $pull: {
                    assignedEmployees: req.params.employeeId
                }
            },
            { new: true }
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        return res.json({
            success: true,
            project: await populateProject(
                Project.findById(project._id)
            )
        });

    } catch (error) {
        next(error);
    }
};


module.exports = {
    createProject,
    getAllProjects,
    updateProject,
    deleteProject,
    assignProjectEmployee,
    removeProjectEmployee
};
