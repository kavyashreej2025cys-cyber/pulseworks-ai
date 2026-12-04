
const Task = require("../models/taskModel");
const Employee = require("../models/employeeModel");
const Project = require("../models/projectModel");
const cloudinary = require("../config/cloudinary");

// Upload a file to Cloudinary
const uploadToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "pulseworks/tasks",
                resource_type: "auto",
                use_filename: true,
                unique_filename: true
            },
            (error, result) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            }
        );

        stream.end(file.buffer);
    });
};


// Create a task
const createNewTask = async (req, res) => {
    const uploadedFiles = [];

    try {
        const {
            title,
            description,
            priority,
            status,
            dueDate,
            project
        } = req.body;

        if (!title || !dueDate) {
            return res.status(400).json({
                success: false,
                message: "Task title and due date are required"
            });
        }

        const parsedDueDate = new Date(dueDate);

        if (Number.isNaN(parsedDueDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid due date"
            });
        }

        if (parsedDueDate < new Date(new Date().setHours(0, 0, 0, 0))) {
            return res.status(400).json({
                success: false,
                message: "Due date cannot be in the past"
            });
        }

        if (
            priority &&
            !["Low", "Medium", "High"].includes(priority)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid task priority"
            });
        }

        if (
            status &&
            !["Pending", "In Progress", "Completed"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status"
            });
        }

        // Project is optional
        if (project && project !== "No project") {
            const existingProject = await Project.findById(project);

            if (!existingProject) {
                return res.status(404).json({
                    success: false,
                    message: "Project not found"
                });
            }
        }

        // Upload attachments, if provided
        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const result = await uploadToCloudinary(file);

                uploadedFiles.push({
                    originalName: file.originalname,
                    url: result.secure_url,
                    publicId: result.public_id,
                    resourceType: result.resource_type,
                    format: result.format,
                    size: result.bytes
                });
            }
        }

        const task = await Task.create({
            title,
            description,
            priority: priority || "Medium",
            status: status || "Pending",
            dueDate: parsedDueDate,
            project:
                project && project !== "No project"
                    ? project
                    : null,
            assignedEmployees: [],
            createdBy: req.user._id,
            attachments: uploadedFiles
        });

        const populatedTask = await Task.findById(task._id)
            .populate("project", "name dueDate")
            .populate("assignedEmployees", "name email role")
            .populate("createdBy", "name email");

        return res.status(201).json({
            success: true,
            message: "Task created successfully",
            task: populatedTask
        });

    } catch (error) {
        // Clean up uploaded files if task creation fails
        for (const file of uploadedFiles) {
            try {
                await cloudinary.uploader.destroy(file.publicId, {
                    resource_type: file.resourceType || "image"
                });
            } catch (cleanupError) {
                console.error(
                    "Cloudinary cleanup failed:",
                    cleanupError.message
                );
            }
        }

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to create task"
        });
    }
};


// Assign multiple employees to an existing task
const assignEmployeesToTask = async (req, res) => {
    try {
        const { employeeIds } = req.body;

        if (!Array.isArray(employeeIds) || employeeIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one employee ID"
            });
        }

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        // Remove duplicate IDs
        const uniqueIds = [...new Set(employeeIds)];

        if (!uniqueIds.every(id =>
            typeof id === "string" &&
            /^[0-9a-fA-F]{24}$/.test(id)
        )) {
            return res.status(400).json({
                success: false,
                message: "One or more employee IDs are invalid"
            });
        }

        const employees = await Employee.find({
            _id: { $in: uniqueIds }
        });

        if (employees.length !== uniqueIds.length) {
            return res.status(404).json({
                success: false,
                message: "One or more employees were not found"
            });
        }

        // Add selected employees without duplicating existing assignments
        const existingIds = task.assignedEmployees.map(
            id => id.toString()
        );

        const newIds = uniqueIds.filter(
            id => !existingIds.includes(id)
        );

        task.assignedEmployees.push(...newIds);

        await task.save();

        const updatedTask = await Task.findById(task._id)
            .populate("assignedEmployees", "name email role")
            .populate("project", "name dueDate")
            .populate("createdBy", "name email");

        return res.status(200).json({
            success: true,
            message: "Employees assigned successfully",
            task: updatedTask
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to assign employees"
        });
    }
};


// Get tasks according to user permissions
const getTasks = async (req, res) => {
    try {
        const isAdmin = req.user.role === "admin";

        let filter = {};

        if (!isAdmin) {
            const employee = await Employee.findOne({
                email: req.user.email
            }).select("_id");

            filter = {
                $or: [
                    { createdBy: req.user._id },
                    ...(employee
                        ? [{ assignedEmployees: employee._id }]
                        : [])
                ]
            };
        }

        const tasks = await Task.find(filter)
            .populate("assignedEmployees", "name email role")
            .populate("project", "name dueDate")
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: tasks.length,
            tasks
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve tasks"
        });
    }
};


// Update task status
const updateTaskStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "In Progress",
            "Completed"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status"
            });
        }

        const task = await Task.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        )
            .populate("assignedEmployees", "name email role")
            .populate("project", "name dueDate");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Task status updated successfully",
            task
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to update task status"
        });
    }
};


// Update task details
const updateTask = async (req, res) => {
    try {
        const {
            title,
            description,
            priority,
            status,
            dueDate,
            project
        } = req.body;

        if (project && !(await Project.findById(project))) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        const task = await Task.findByIdAndUpdate(
            req.params.id,
            {
                title,
                description,
                priority,
                status,
                dueDate,
                project: project || null
            },
            { new: true, runValidators: true }
        )
            .populate("assignedEmployees", "name email role")
            .populate("project", "name dueDate")
            .populate("createdBy", "name email");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        return res.json({
            success: true,
            message: "Task updated successfully",
            task
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to update task"
        });
    }
};


// Delete task and its Cloudinary attachments
const deleteTask = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        for (const file of task.attachments || []) {
            try {
                await cloudinary.uploader.destroy(file.publicId, {
                    resource_type: file.resourceType || "image"
                });
            } catch (error) {
                console.error(
                    "Cloudinary file deletion failed:",
                    error.message
                );
            }
        }

        await task.deleteOne();

        return res.json({
            success: true,
            message: "Task deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to delete task"
        });
    }
};


// Remove one employee assignment
const removeEmployeeFromTask = async (req, res) => {
    try {
        const task = await Task.findByIdAndUpdate(
            req.params.id,
            {
                $pull: {
                    assignedEmployees: req.params.employeeId
                }
            },
            { new: true }
        )
            .populate("assignedEmployees", "name email role")
            .populate("project", "name dueDate");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        return res.json({
            success: true,
            task
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createNewTask,
    assignEmployeesToTask,
    getTasks,
    updateTaskStatus,
    updateTask,
    deleteTask,
    removeEmployeeFromTask
};
