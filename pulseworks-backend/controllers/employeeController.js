const Employee = require("../models/employeeModel");

const addEmployee = async (req, res, next) => {
  try {
    const { name, email, role } = req.body;
    if (!name?.trim() || !email?.trim() || !role?.trim()) {
      return res.status(400).json({ success: false, message: "Name, email and role are required" });
    }
    const employee = await Employee.create({ name: name.trim(), email: email.trim().toLowerCase(), role: role.trim() });
    return res.status(201).json({ success: true, message: "Employee added successfully", employee });
  } catch (error) { next(error); }
};

const getAllEmployees = async (req, res, next) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: employees.length, employees });
  } catch (error) { next(error); }
};

const updateEmployee = async (req, res, next) => {
  try {
    const { name, email, role } = req.body;
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { name, email: email?.toLowerCase(), role },
      { new: true, runValidators: true }
    );
    if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });
    return res.json({ success: true, employee });
  } catch (error) { next(error); }
};

const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });
    const Task = require("../models/taskModel");
    const Project = require("../models/projectModel");
    await Task.updateMany({}, { $pull: { assignedEmployees: employee._id } });
    await Project.updateMany({}, { $pull: { assignedEmployees: employee._id } });
    return res.json({ success: true, message: "Employee deleted successfully" });
  } catch (error) { next(error); }
};

module.exports = { addEmployee, getAllEmployees, updateEmployee, deleteEmployee };
