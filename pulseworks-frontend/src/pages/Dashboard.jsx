import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  FolderKanban,
  Users,
  LogOut,
  Bell,
  Menu,
  X,
  Search,
  Trash2,
  Pencil,
  CheckCircle,
  Clock,
  Circle,
  UserPlus,
  BriefcaseBusiness,
} from "lucide-react";

/* -------------------- DATE VALIDATION -------------------- */

const getTodayDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const isValidCalendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

/* -------------------- ZOD SCHEMAS -------------------- */

const dueDateSchema = z
  .string()
  .min(1, "Due date is required")
  .refine(isValidCalendarDate, "Please enter a valid date")
  .refine(
    (date) => date >= getTodayDate(),
    "Past dates are not allowed"
  );

const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Task title must contain at least 3 characters")
    .max(80, "Task title cannot exceed 80 characters"),

  description: z
    .string()
    .max(300, "Description cannot exceed 300 characters"),

  priority: z.enum(["Low", "Medium", "High"]),
  status: z.enum(["Pending", "In Progress", "Completed"]),
  dueDate: dueDateSchema,
  projectId: z.string(),
});

const employeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Name must contain at least 3 characters")
    .max(60, "Name cannot exceed 60 characters"),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address"),

  role: z.string().min(1, "Please select an employee role"),
});

const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Project name must contain at least 3 characters")
    .max(80, "Project name cannot exceed 80 characters"),

  description: z
    .string()
    .max(300, "Description cannot exceed 300 characters"),

  dueDate: dueDateSchema,
});

const API_BASE = "http://localhost:5000/api";

const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("token");
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && options.body) {
    headers["Content-Type"] = "application/json";
  }
  const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
};

const dateOnly = (value) => value ? new Date(value).toISOString().slice(0, 10) : "";

const normalizeTask = (task) => ({
  ...task,
  dueDate: dateOnly(task.dueDate),
  projectId: task.project?._id || "",
  assignedEmployees: task.assignedEmployees || [],
});

const normalizeProject = (project) => ({
  ...project,
  dueDate: dateOnly(project.dueDate),
  assignedEmployees: project.assignedEmployees || [],
});

/* -------------------- SMALL REUSABLE COMPONENTS -------------------- */

function ErrorMessage({ children }) {
  if (!children) return null;

  return (
    <p className="mt-1 text-sm text-red-500" role="alert">
      {children}
    </p>
  );
}

function Dashboard() {
  const navigate = useNavigate();

  /* -------------------- MAIN STATE -------------------- */

  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [fileError, setFileError] = useState("");
  const [loading, setLoading] = useState(true);

  const [taskFilter, setTaskFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingProjectId, setEditingProjectId] = useState(null);

  const [message, setMessage] = useState("");

  /* -------------------- LOAD DATA FROM MONGODB -------------------- */

  const loadWorkspaceData = async () => {
    try {
      setLoading(true);
      const [employeeData, projectData, taskData] = await Promise.all([
        apiRequest("/employees"),
        apiRequest("/projects"),
        apiRequest("/tasks"),
      ]);
      setEmployees(employeeData.employees || []);
      setProjects((projectData.projects || []).map(normalizeProject));
      setTasks((taskData.tasks || []).map(normalizeTask));
    } catch (error) {
      showMessage(error.message);
      if (error.message.toLowerCase().includes("token") || error.message.toLowerCase().includes("authentication")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }
    loadWorkspaceData();
  }, []);

  /* -------------------- REACT HOOK FORM: CREATE TASK -------------------- */

  const {
    register: registerTask,
    handleSubmit: handleTaskSubmit,
    reset: resetTask,
    formState: { errors: taskErrors },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "Medium",
      status: "Pending",
      dueDate: "",
      projectId: "",
    },
    mode: "onSubmit",
  });

  /* -------------------- REACT HOOK FORM: EDIT TASK -------------------- */

  const {
    register: registerEditTask,
    handleSubmit: handleEditTaskSubmit,
    reset: resetEditTask,
    formState: { errors: editTaskErrors },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "Medium",
      status: "Pending",
      dueDate: "",
      projectId: "",
    },
    mode: "onSubmit",
  });

  /* -------------------- REACT HOOK FORM: EMPLOYEE -------------------- */

  const {
    register: registerEmployee,
    handleSubmit: handleEmployeeSubmit,
    reset: resetEmployee,
    formState: { errors: employeeErrors },
  } = useForm({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "",
    },
    mode: "onSubmit",
  });

  /* -------------------- REACT HOOK FORM: CREATE PROJECT -------------------- */

  const {
    register: registerProject,
    handleSubmit: handleProjectSubmit,
    reset: resetProject,
    formState: { errors: projectErrors },
  } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      description: "",
      dueDate: "",
    },
    mode: "onSubmit",
  });

  /* -------------------- REACT HOOK FORM: EDIT PROJECT -------------------- */

  const {
    register: registerEditProject,
    handleSubmit: handleEditProjectSubmit,
    reset: resetEditProject,
    formState: { errors: editProjectErrors },
  } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      description: "",
      dueDate: "",
    },
    mode: "onSubmit",
  });

  /* -------------------- STYLES -------------------- */

  const inputStyle =
    "w-full rounded-lg border border-[#9BA685] bg-white px-3 py-2.5 text-sm text-[#455230] outline-none focus:border-[#637545] focus:ring-2 focus:ring-[#9BA685]/30";

  const labelStyle =
    "mb-1.5 block text-sm font-medium text-[#455230]";

  const primaryButton =
    "rounded-lg bg-[#637545] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#455230]";

  const secondaryButton =
    "rounded-lg border border-[#9BA685] px-4 py-2 text-sm font-medium text-[#455230] transition hover:bg-[#EBEBD8]";

  const cardStyle =
    "rounded-xl border border-[#9BA685]/50 bg-white p-5 shadow-sm";

  /* -------------------- COMMON FUNCTIONS -------------------- */

  const showMessage = (text) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3000);
  };

  const changePage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
    setSearchTerm("");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const getEmployeeName = (id) => {
    const employee = employees.find((item) => String(item._id) === String(id));
    return employee ? employee.name : "Unknown employee";
  };

  const getProjectName = (id) => {
    const project = projects.find(
      (item) => String(item._id) === String(id)
    );

    return project ? project.name : "No project";
  };

  const statusStyle = (status) => {
    if (status === "Completed") {
      return "bg-green-100 text-green-800";
    }

    if (status === "In Progress") {
      return "bg-yellow-100 text-yellow-800";
    }

    return "bg-gray-100 text-gray-700";
  };

  /* -------------------- TASK FUNCTIONS -------------------- */

  const createTask = async (data) => {
    try {
      const formData = new FormData();
      formData.append("title", data.title);
      formData.append("description", data.description || "");
      formData.append("priority", data.priority);
      formData.append("status", data.status);
      formData.append("dueDate", data.dueDate);
      formData.append("project", data.projectId || "");
      selectedFiles.forEach((file) => formData.append("attachments", file));

      const result = await apiRequest("/tasks", { method: "POST", body: formData });
      setTasks((previous) => [normalizeTask(result.task), ...previous]);
      resetTask();
      setSelectedFiles([]);
      setFileError("");
      showMessage("Task created successfully!");
      changePage("Tasks");
    } catch (error) { showMessage(error.message); }
  };

  const openEditTask = (task) => {
    setEditingTaskId(task._id);
    resetEditTask({
      title: task.title,
      description: task.description || "",
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate,
      projectId: task.project?._id || task.projectId || "",
    });
  };

  const saveTaskEdit = async (data) => {
    try {
      const result = await apiRequest(`/tasks/${editingTaskId}`, {
        method: "PUT",
        body: JSON.stringify({
          title: data.title,
          description: data.description,
          priority: data.priority,
          status: data.status,
          dueDate: data.dueDate,
          project: data.projectId || "",
        }),
      });
      setTasks((previous) => previous.map((task) =>
        task._id === editingTaskId ? normalizeTask(result.task) : task
      ));
      setEditingTaskId(null);
      showMessage("Task updated successfully!");
    } catch (error) { showMessage(error.message); }
  };

  const updateTaskStatus = async (id, status) => {
    try {
      const result = await apiRequest(`/tasks/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setTasks((previous) => previous.map((task) =>
        task._id === id ? normalizeTask(result.task) : task
      ));
      showMessage("Task status updated");
    } catch (error) { showMessage(error.message); }
  };

  const deleteTask = async (id) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await apiRequest(`/tasks/${id}`, { method: "DELETE" });
      setTasks((previous) => previous.filter((task) => task._id !== id));
      showMessage("Task deleted successfully!");
    } catch (error) { showMessage(error.message); }
  };

  const assignTaskMember = async (taskId, employeeId) => {
    if (!employeeId) return;
    try {
      const result = await apiRequest(`/tasks/${taskId}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ employeeIds: [employeeId] }),
      });
      setTasks((previous) => previous.map((task) =>
        task._id === taskId ? normalizeTask(result.task) : task
      ));
      showMessage("Member assigned to task!");
    } catch (error) { showMessage(error.message); }
  };

  const removeTaskMember = async (taskId, employeeId) => {
    try {
      const result = await apiRequest(`/tasks/${taskId}/assign/${employeeId}`, { method: "DELETE" });
      setTasks((previous) => previous.map((task) =>
        task._id === taskId ? normalizeTask(result.task) : task
      ));
      showMessage("Member removed from task");
    } catch (error) { showMessage(error.message); }
  };

  /* -------------------- EMPLOYEE FUNCTIONS -------------------- */

  const createEmployee = async (data) => {
    try {
      const result = await apiRequest("/employees", {
        method: "POST",
        body: JSON.stringify(data),
      });
      setEmployees((previous) => [result.employee, ...previous]);
      resetEmployee();
      showMessage("Employee added successfully!");
    } catch (error) { showMessage(error.message); }
  };

  const deleteEmployee = async (id) => {
    if (!window.confirm("Remove this employee?")) return;
    try {
      await apiRequest(`/employees/${id}`, { method: "DELETE" });
      setEmployees((previous) => previous.filter((employee) => employee._id !== id));
      await loadWorkspaceData();
      showMessage("Employee removed successfully!");
    } catch (error) { showMessage(error.message); }
  };

  /* -------------------- PROJECT FUNCTIONS -------------------- */

  const createProject = async (data) => {
    try {
      const result = await apiRequest("/projects", {
        method: "POST",
        body: JSON.stringify(data),
      });
      setProjects((previous) => [normalizeProject(result.project), ...previous]);
      resetProject();
      showMessage("Project created successfully!");
      changePage("Projects");
    } catch (error) { showMessage(error.message); }
  };

  const openEditProject = (project) => {
    setEditingProjectId(project._id);
    resetEditProject({
      name: project.name,
      description: project.description || "",
      dueDate: project.dueDate,
    });
  };

  const saveProjectEdit = async (data) => {
    try {
      const result = await apiRequest(`/projects/${editingProjectId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      setProjects((previous) => previous.map((project) =>
        project._id === editingProjectId ? normalizeProject(result.project) : project
      ));
      setEditingProjectId(null);
      showMessage("Project updated successfully!");
    } catch (error) { showMessage(error.message); }
  };

  const deleteProject = async (id) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    try {
      await apiRequest(`/projects/${id}`, { method: "DELETE" });
      setProjects((previous) => previous.filter((project) => project._id !== id));
      setTasks((previous) => previous.map((task) =>
        task.project?._id === id ? { ...task, project: null, projectId: "" } : task
      ));
      showMessage("Project deleted successfully!");
    } catch (error) { showMessage(error.message); }
  };

  const assignProjectMember = async (projectId, employeeId) => {
    if (!employeeId) return;
    try {
      const result = await apiRequest(`/projects/${projectId}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ employeeId }),
      });
      setProjects((previous) => previous.map((project) =>
        project._id === projectId ? normalizeProject(result.project) : project
      ));
      showMessage("Member added to project!");
    } catch (error) { showMessage(error.message); }
  };

  const removeProjectMember = async (projectId, employeeId) => {
    try {
      const result = await apiRequest(`/projects/${projectId}/assign/${employeeId}`, { method: "DELETE" });
      setProjects((previous) => previous.map((project) =>
        project._id === projectId ? normalizeProject(result.project) : project
      ));
      showMessage("Member removed from project");
    } catch (error) { showMessage(error.message); }
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    const combined = [...selectedFiles, ...files];
    if (combined.length > 5) {
      setFileError("You can upload a maximum of 5 files.");
      event.target.value = "";
      return;
    }
    const oversized = combined.find((file) => file.size > 10 * 1024 * 1024);
    if (oversized) {
      setFileError(`${oversized.name} exceeds the 10 MB limit.`);
      event.target.value = "";
      return;
    }
    setSelectedFiles(combined);
    setFileError("");
    event.target.value = "";
  };

  const removeSelectedFile = (index) => {
    setSelectedFiles((previous) => previous.filter((_, i) => i !== index));
    setFileError("");
  };

  /* -------------------- TASK FILTERING -------------------- */

  const filteredTasks = tasks.filter((task) => {
    const matchesFilter =
      taskFilter === "All" || task.status === taskFilter;

    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  /* -------------------- SIDEBAR MENU -------------------- */

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Tasks", icon: ClipboardList },
    { name: "Create Task", icon: PlusCircle },
    { name: "Projects", icon: FolderKanban },
    { name: "Create Project", icon: BriefcaseBusiness },
    { name: "Employees", icon: Users },
  ];

  /* -------------------- TASK CARD -------------------- */

  const TaskCard = ({ task }) => (
    <div className={cardStyle}>
      <div className="flex flex-col justify-between gap-3 sm:flex-row">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-[#455230]">
              {task.title}
            </h3>

            <span
              className={`rounded-full px-2.5 py-1 text-xs ${statusStyle(
                task.status
              )}`}
            >
              {task.status}
            </span>
          </div>

          <p className="mb-3 text-sm text-gray-600">
            {task.description || "No description provided."}
          </p>

          <div className="flex flex-wrap gap-3 text-xs text-gray-500">
            <span>Priority: {task.priority}</span>
            <span>Due: {task.dueDate}</span>
            {(task.project?._id || task.projectId) && (
              <span>Project: {task.project?.name || getProjectName(task.projectId)}</span>
            )}
          </div>

          {task.attachments?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {task.attachments.map((file) => (
                <a
                  key={file.publicId}
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-[#EBEBD8] px-3 py-1.5 text-xs font-medium text-[#455230] hover:underline"
                >
                  {file.originalName}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={() => openEditTask(task)}
            className="rounded-lg p-2 text-[#637545] hover:bg-[#EBEBD8]"
            title="Edit task"
          >
            <Pencil size={17} />
          </button>

          <button
            type="button"
            onClick={() => deleteTask(task._id)}
            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
            title="Delete task"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="mt-4 border-t border-[#EBEBD8] pt-3">
        <label className={labelStyle}>Update status</label>

        <select
          value={task.status}
          onChange={(e) =>
            updateTaskStatus(task._id, e.target.value)
          }
          className={`${inputStyle} max-w-xs`}
        >
          <option>Pending</option>
          <option>In Progress</option>
          <option>Completed</option>
        </select>

        <div className="mt-3">
          <p className="mb-2 text-sm font-medium text-[#455230]">
            Assigned members
          </p>

          <div className="mb-2 flex flex-wrap gap-2">
            {(task.assignedEmployees || []).map((employee) => (
              <span
                key={employee._id}
                className="flex items-center gap-1 rounded-full bg-[#EBEBD8] px-3 py-1 text-xs text-[#455230]"
              >
                {employee.name || getEmployeeName(employee._id)}

                <button
                  type="button"
                  onClick={() => removeTaskMember(task._id, employee._id)}
                  className="ml-1 text-red-500"
                  title="Remove member"
                >
                  <X size={13} />
                </button>
              </span>
            ))}

            {(!task.assignedEmployees || task.assignedEmployees.length === 0) && (
              <span className="text-xs text-gray-500">
                No members assigned yet.
              </span>
            )}
          </div>

          <select
            defaultValue=""
            onChange={(e) => {
              assignTaskMember(task._id, e.target.value);
              e.target.value = "";
            }}
            className={`${inputStyle} max-w-xs`}
          >
            <option value="">+ Assign a member</option>

            {employees
              .filter(
                (employee) =>
                  !(task.assignedEmployees || []).some((assigned) => String(assigned._id || assigned) === String(employee._id))
              )
              .map((employee) => (
                <option key={employee._id} value={employee._id}>
                  {employee.name}
                </option>
              ))}
          </select>
        </div>
      </div>
    </div>
  );

  /* -------------------- PAGE CONTENT -------------------- */

  const renderContent = () => {
    switch (activePage) {
      /* -------- DASHBOARD -------- */

      case "Dashboard":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-[#455230]">
                Dashboard Overview
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                Welcome back! Here's what's happening in your workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: "Total Tasks",
                  value: tasks.length,
                  icon: ClipboardList,
                },
                {
                  title: "Completed",
                  value: completedTasks,
                  icon: CheckCircle,
                },
                {
                  title: "In Progress",
                  value: inProgressTasks,
                  icon: Clock,
                },
                {
                  title: "Pending",
                  value: pendingTasks,
                  icon: Circle,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div key={item.title} className={cardStyle}>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-600">
                        {item.title}
                      </p>
                      <Icon className="text-[#637545]" size={21} />
                    </div>

                    <h2 className="mt-3 text-3xl font-bold text-[#455230]">
                      {item.value}
                    </h2>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className={cardStyle}>
                <h2 className="mb-4 font-semibold text-[#455230]">
                  Workspace Summary
                </h2>

                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">
                      Employees
                    </span>
                    <span className="font-semibold">
                      {employees.length}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">
                      Projects
                    </span>
                    <span className="font-semibold">
                      {projects.length}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">
                      Tasks
                    </span>
                    <span className="font-semibold">
                      {tasks.length}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => changePage("Create Task")}
                  className={`${primaryButton} mt-5 w-full`}
                >
                  + Create New Task
                </button>
              </div>

              <div className={cardStyle}>
                <h2 className="mb-4 font-semibold text-[#455230]">
                  Recent Tasks
                </h2>

                {tasks.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No tasks created yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[...tasks].slice(0, 4).map((task) => (
                      <div
                        key={task._id}
                        className="flex items-center justify-between gap-3 border-b border-[#EBEBD8] pb-3 last:border-0"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#455230]">
                            {task.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            Due: {task.dueDate}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-2 py-1 text-xs ${statusStyle(
                            task.status
                          )}`}
                        >
                          {task.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => changePage("Tasks")}
                  className="mt-3 text-sm font-medium text-[#637545] hover:underline"
                >
                  View all tasks →
                </button>
              </div>
            </div>
          </div>
        );

      /* -------- TASK LIST -------- */

      case "Tasks":
        return (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold text-[#455230]">
                  Tasks
                </h1>
                <p className="mt-1 text-sm text-gray-600">
                  Manage and track your team's tasks.
                </p>
              </div>

              <button
                onClick={() => changePage("Create Task")}
                className={primaryButton}
              >
                + Create Task
              </button>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-3 text-gray-400"
                />

                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search tasks..."
                  className={`${inputStyle} pl-10`}
                />
              </div>

              <select
                value={taskFilter}
                onChange={(e) => setTaskFilter(e.target.value)}
                className={`${inputStyle} sm:w-52`}
              >
                <option value="All">All Tasks</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <p className="text-sm text-gray-500">
              Showing {filteredTasks.length} task(s)
            </p>

            {filteredTasks.length === 0 ? (
              <div className={`${cardStyle} py-12 text-center`}>
                <ClipboardList
                  size={35}
                  className="mx-auto mb-3 text-[#9BA685]"
                />

                <h3 className="font-semibold text-[#455230]">
                  No tasks found
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Try changing the filter or create a new task.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTasks.map((task) => (
                  <TaskCard key={task._id} task={task} />
                ))}
              </div>
            )}
          </div>
        );

      /* -------- CREATE TASK -------- */

      case "Create Task":
        return (
          <div className="max-w-3xl space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-[#455230]">
                Create New Task
              </h1>

              <p className="mt-1 text-sm text-gray-600">
                Add a task to your workspace. You can assign members later.
              </p>
            </div>

            <form
              onSubmit={handleTaskSubmit(createTask)}
              noValidate
              className={`${cardStyle} space-y-4`}
            >
              <div>
                <label className={labelStyle}>Task Title *</label>

                <input
                  {...registerTask("title")}
                  placeholder="Enter task title"
                  className={inputStyle}
                />

                <ErrorMessage>{taskErrors.title?.message}</ErrorMessage>
              </div>

              <div>
                <label className={labelStyle}>Description</label>

                <textarea
                  {...registerTask("description")}
                  placeholder="Describe the task"
                  rows="3"
                  className={inputStyle}
                />

                <ErrorMessage>
                  {taskErrors.description?.message}
                </ErrorMessage>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelStyle}>Priority</label>

                  <select
                    {...registerTask("priority")}
                    className={inputStyle}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className={labelStyle}>Status</label>

                  <select
                    {...registerTask("status")}
                    className={inputStyle}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelStyle}>Due Date *</label>

                  <input
                    type="date"
                    min={getTodayDate()}
                    {...registerTask("dueDate")}
                    className={inputStyle}
                  />

                  <ErrorMessage>
                    {taskErrors.dueDate?.message}
                  </ErrorMessage>
                </div>

                <div>
                  <label className={labelStyle}>Project</label>

                  <select
                    {...registerTask("projectId")}
                    className={inputStyle}
                  >
                    <option value="">No project</option>

                    {projects.map((project) => (
                      <option key={project._id} value={String(project._id)}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelStyle}>Attachments (maximum 5 files, 10 MB each)</label>
                <input
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className={inputStyle}
                />
                {fileError && <p className="mt-1 text-sm text-red-500">{fileError}</p>}
                {selectedFiles.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {selectedFiles.map((file, index) => (
                      <li key={`${file.name}-${index}`} className="flex items-center justify-between rounded-lg bg-[#EBEBD8] px-3 py-2 text-sm">
                        <span className="truncate">{file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                        <button type="button" onClick={() => removeSelectedFile(index)} className="ml-3 text-red-500">Remove</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <p className="text-xs text-gray-500">
                You can assign employees to this task after creating it.
              </p>

              <button type="submit" className={primaryButton}>
                Create Task
              </button>
            </form>
          </div>
        );

      /* -------- PROJECTS -------- */

      case "Projects":
        return (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold text-[#455230]">
                  Projects
                </h1>

                <p className="mt-1 text-sm text-gray-600">
                  View projects and manage their team members.
                </p>
              </div>

              <button
                onClick={() => changePage("Create Project")}
                className={primaryButton}
              >
                + Create Project
              </button>
            </div>

            {projects.length === 0 ? (
              <div className={`${cardStyle} py-12 text-center`}>
                <FolderKanban
                  size={35}
                  className="mx-auto mb-3 text-[#9BA685]"
                />

                <h3 className="font-semibold text-[#455230]">
                  No projects yet
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Create your first project to get started.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {projects.map((project) => (
                  <div key={project._id} className={cardStyle}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-[#455230]">
                          {project.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-600">
                          {project.description || "No description provided."}
                        </p>
                      </div>

                      <div className="flex gap-1">
                        <button
                          onClick={() => openEditProject(project)}
                          className="rounded-lg p-2 text-[#637545] hover:bg-[#EBEBD8]"
                          title="Edit project"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => deleteProject(project._id)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          title="Delete project"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-gray-500">
                      Due date: {project.dueDate}
                    </p>

                    <div className="mt-4 border-t border-[#EBEBD8] pt-3">
                      <p className="mb-2 text-sm font-medium text-[#455230]">
                        Team members
                      </p>

                      <div className="mb-3 flex flex-wrap gap-2">
                        {(project.assignedEmployees || []).map((employee) => (
                          <span
                            key={employee._id}
                            className="flex items-center gap-1 rounded-full bg-[#EBEBD8] px-3 py-1 text-xs text-[#455230]"
                          >
                            {employee.name || getEmployeeName(employee._id)}

                            <button
                              type="button"
                              onClick={() =>
                                removeProjectMember(project._id, employee._id)
                              }
                              className="ml-1 text-red-500"
                              title="Remove member"
                            >
                              <X size={13} />
                            </button>
                          </span>
                        ))}

                        {(!project.assignedEmployees ||
                          project.assignedEmployees.length === 0) && (
                          <span className="text-xs text-gray-500">
                            No members assigned.
                          </span>
                        )}
                      </div>

                      <select
                        defaultValue=""
                        onChange={(e) => {
                          assignProjectMember(project._id, e.target.value);
                          e.target.value = "";
                        }}
                        className={inputStyle}
                      >
                        <option value="">+ Add project member</option>

                        {employees
                          .filter(
                            (employee) =>
                              !(project.assignedEmployees || []).some(
                                (assigned) => String(assigned._id || assigned) === String(employee._id)
                              )
                          )
                          .map((employee) => (
                            <option key={employee._id} value={employee._id}>
                              {employee.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      /* -------- CREATE PROJECT -------- */

      case "Create Project":
        return (
          <div className="max-w-3xl space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-[#455230]">
                Create New Project
              </h1>

              <p className="mt-1 text-sm text-gray-600">
                Add a project and manage its members afterwards.
              </p>
            </div>

            <form
              onSubmit={handleProjectSubmit(createProject)}
              noValidate
              className={`${cardStyle} space-y-4`}
            >
              <div>
                <label className={labelStyle}>Project Name *</label>

                <input
                  {...registerProject("name")}
                  placeholder="Enter project name"
                  className={inputStyle}
                />

                <ErrorMessage>
                  {projectErrors.name?.message}
                </ErrorMessage>
              </div>

              <div>
                <label className={labelStyle}>Description</label>

                <textarea
                  {...registerProject("description")}
                  placeholder="Describe your project"
                  rows="3"
                  className={inputStyle}
                />

                <ErrorMessage>
                  {projectErrors.description?.message}
                </ErrorMessage>
              </div>

              <div>
                <label className={labelStyle}>Due Date *</label>

                <input
                  type="date"
                  min={getTodayDate()}
                  {...registerProject("dueDate")}
                  className={inputStyle}
                />

                <ErrorMessage>
                  {projectErrors.dueDate?.message}
                </ErrorMessage>
              </div>

              <p className="text-xs text-gray-500">
                You can add employees to this project after creating it.
              </p>

              <button type="submit" className={primaryButton}>
                Create Project
              </button>
            </form>
          </div>
        );

      /* -------- EMPLOYEES -------- */

      case "Employees":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-[#455230]">
                Employees
              </h1>

              <p className="mt-1 text-sm text-gray-600">
                Add and manage your workspace members.
              </p>
            </div>

            <div className={cardStyle}>
              <h2 className="mb-4 font-semibold text-[#455230]">
                <span className="inline-flex items-center gap-2">
                  <UserPlus size={19} />
                  Add New Employee
                </span>
              </h2>

              <form
                onSubmit={handleEmployeeSubmit(createEmployee)}
                noValidate
                className="grid grid-cols-1 gap-4 md:grid-cols-2"
              >
                <div>
                  <label className={labelStyle}>Employee Name *</label>

                  <input
                    {...registerEmployee("name")}
                    placeholder="Enter employee name"
                    className={inputStyle}
                  />

                  <ErrorMessage>
                    {employeeErrors.name?.message}
                  </ErrorMessage>
                </div>

                <div>
                  <label className={labelStyle}>Email *</label>

                  <input
                    type="email"
                    {...registerEmployee("email")}
                    placeholder="employee@example.com"
                    className={inputStyle}
                  />

                  <ErrorMessage>
                    {employeeErrors.email?.message}
                  </ErrorMessage>
                </div>

                <div>
                  <label className={labelStyle}>Role *</label>

                  <select
                    {...registerEmployee("role")}
                    className={inputStyle}
                  >
                    <option value="">Select role</option>
                    <option value="Developer">Developer</option>
                    <option value="Designer">Designer</option>
                    <option value="Project Manager">Project Manager</option>
                    <option value="Tester">Tester</option>
                    <option value="Analyst">Analyst</option>
                    <option value="Other">Other</option>
                  </select>

                  <ErrorMessage>
                    {employeeErrors.role?.message}
                  </ErrorMessage>
                </div>

                <div className="flex items-end">
                  <button type="submit" className={primaryButton}>
                    + Add Employee
                  </button>
                </div>
              </form>
            </div>

            <div>
              <h2 className="mb-3 font-semibold text-[#455230]">
                Team Members ({employees.length})
              </h2>

              {employees.length === 0 ? (
                <div className={cardStyle}>
                  <p className="text-sm text-gray-500">
                    No employees added yet.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {employees.map((employee) => (
                    <div
                      key={employee._id}
                      className={`${cardStyle} flex items-center justify-between gap-3`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EBEBD8] font-semibold text-[#637545]">
                          {employee.name.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-[#455230]">
                            {employee.name}
                          </h3>

                          <p className="truncate text-xs text-gray-500">
                            {employee.email}
                          </p>

                          <p className="mt-1 text-xs text-[#637545]">
                            {employee.role}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => deleteEmployee(employee._id)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        title="Remove employee"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  /* -------------------- MAIN LAYOUT -------------------- */

  return (
    <div className="min-h-screen bg-[#EBEBD8] text-[#455230]">
      {/* MOBILE HEADER */}

      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#455230] px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={23} /> : <Menu size={23} />}
          </button>

          <span className="text-lg font-bold">PulseWorks AI</span>
        </div>

        <Bell size={20} />
      </header>

      <div className="flex min-h-screen">
        {/* SIDEBAR */}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#455230] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
            <div>
              <h1 className="text-xl font-bold">PulseWorks AI</h1>

              <p className="mt-1 text-xs text-[#C9D0BC]">
                Secure Enterprise Workspace
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-4 py-6">
            <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-[#B8C1A8]">
              Workspace
            </p>

            <nav className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.name;

                return (
                  <button
                    type="button"
                    key={item.name}
                    onClick={() => changePage(item.name)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition ${
                      active
                        ? "bg-[#EBEBD8] font-semibold text-[#455230]"
                        : "text-[#E5E9DC] hover:bg-white/10"
                    }`}
                  >
                    <Icon size={19} />
                    {item.name}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto border-t border-white/10 p-4">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#E5E9DC] hover:bg-white/10"
            >
              <LogOut size={19} />
              Logout
            </button>
          </div>
        </aside>

        {/* MOBILE SIDEBAR BACKDROP */}

        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          />
        )}

        {/* MAIN CONTENT */}

        <div className="min-w-0 flex-1">
          {/* DESKTOP HEADER */}

          <header className="hidden h-20 items-center justify-between border-b border-[#9BA685]/40 bg-white px-8 lg:flex">
            <div>
              <h2 className="text-lg font-semibold text-[#455230]">
                {activePage}
              </h2>

              <p className="text-xs text-gray-500">
                Manage your workspace easily
              </p>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                className="rounded-full p-2 text-[#637545] hover:bg-[#EBEBD8]"
                title="Notifications"
              >
                <Bell size={20} />
              </button>

              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EBEBD8] font-semibold text-[#455230]">
                  A
                </div>

                <span className="text-sm font-medium text-[#455230]">
                  Admin
                </span>
              </div>
            </div>
          </header>

          {/* PAGE CONTENT */}

          <main className="p-4 sm:p-6 lg:p-8">
            {message && (
              <div
                role="status"
                className="mb-5 rounded-lg border border-[#9BA685] bg-white px-4 py-3 text-sm text-[#455230] shadow-sm"
              >
                {message}
              </div>
            )}

            {loading ? <div className={cardStyle}>Loading workspace data...</div> : renderContent()}
          </main>
        </div>
      </div>

      {/* -------------------- EDIT TASK MODAL -------------------- */}

      {editingTaskId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={handleEditTaskSubmit(saveTaskEdit)}
            noValidate
            className="my-auto w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#455230]">
                Edit Task
              </h2>

              <button
                type="button"
                onClick={() => setEditingTaskId(null)}
                className="text-gray-500 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className={labelStyle}>Task Title *</label>

              <input
                {...registerEditTask("title")}
                className={inputStyle}
              />

              <ErrorMessage>
                {editTaskErrors.title?.message}
              </ErrorMessage>
            </div>

            <div>
              <label className={labelStyle}>Description</label>

              <textarea
                {...registerEditTask("description")}
                className={inputStyle}
                rows="3"
              />

              <ErrorMessage>
                {editTaskErrors.description?.message}
              </ErrorMessage>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelStyle}>Priority</label>

                <select
                  {...registerEditTask("priority")}
                  className={inputStyle}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div>
                <label className={labelStyle}>Status</label>

                <select
                  {...registerEditTask("status")}
                  className={inputStyle}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelStyle}>Due Date *</label>

              <input
                type="date"
                min={getTodayDate()}
                {...registerEditTask("dueDate")}
                className={inputStyle}
              />

              <ErrorMessage>
                {editTaskErrors.dueDate?.message}
              </ErrorMessage>
            </div>

            <div>
              <label className={labelStyle}>Project</label>

              <select
                {...registerEditTask("projectId")}
                className={inputStyle}
              >
                <option value="">No project</option>

                {projects.map((project) => (
                  <option key={project._id} value={String(project._id)}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTaskId(null)}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button type="submit" className={primaryButton}>
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* -------------------- EDIT PROJECT MODAL -------------------- */}

      {editingProjectId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={handleEditProjectSubmit(saveProjectEdit)}
            noValidate
            className="my-auto w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#455230]">
                Edit Project
              </h2>

              <button
                type="button"
                onClick={() => setEditingProjectId(null)}
                className="text-gray-500 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className={labelStyle}>Project Name *</label>

              <input
                {...registerEditProject("name")}
                className={inputStyle}
              />

              <ErrorMessage>
                {editProjectErrors.name?.message}
              </ErrorMessage>
            </div>

            <div>
              <label className={labelStyle}>Description</label>

              <textarea
                {...registerEditProject("description")}
                className={inputStyle}
                rows="3"
              />

              <ErrorMessage>
                {editProjectErrors.description?.message}
              </ErrorMessage>
            </div>

            <div>
              <label className={labelStyle}>Due Date *</label>

              <input
                type="date"
                min={getTodayDate()}
                {...registerEditProject("dueDate")}
                className={inputStyle}
              />

              <ErrorMessage>
                {editProjectErrors.dueDate?.message}
              </ErrorMessage>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProjectId(null)}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button type="submit" className={primaryButton}>
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Dashboard;