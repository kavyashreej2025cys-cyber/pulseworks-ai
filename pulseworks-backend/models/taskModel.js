
const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema({
    originalName: {
        type: String,
        required: true
    },
    url: {
        type: String,
        required: true
    },
    publicId: {
        type: String,
        required: true
    },
    resourceType: String,
    format: String,
    size: Number
});

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },

        status: {
            type: String,
            enum: ["Pending", "In Progress", "Completed"],
            default: "Pending"
        },

        dueDate: {
            type: Date,
            required: true
        },

        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null
        },

        // Multiple employees can be assigned after task creation
        assignedEmployees: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Employee"
            }
        ],

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        attachments: [attachmentSchema]
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Task", taskSchema);
