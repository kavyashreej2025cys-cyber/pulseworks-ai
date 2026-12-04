
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  Send,
  FileText,
  BarChart3,
  LoaderCircle,
  RotateCcw,
  X,
  Sparkles,
  MessageCircle,
  Minus,
} from "lucide-react";

const API_BASE = "http://localhost:5000/api";

const suggestions = [
  "Give me an overview of my workspace.",
  "Which tasks need the most attention?",
  "Show me the current project progress.",
  "Analyze the employee workload.",
];

function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "model",
      text: "Hello! I'm PulseWorks AI. I can answer questions about your workspace, summarize tasks and projects, and generate reports. What would you like to know?",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Summarization states
  const [resourceType, setResourceType] = useState("task");
  const [resourceId, setResourceId] = useState("");
  const [resourceList, setResourceList] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState("");

  const [reportType, setReportType] = useState("overview");
  const [activeTool, setActiveTool] = useState("chat");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading, isOpen]);

  /* -------------------- LOAD TASKS OR PROJECTS -------------------- */

  useEffect(() => {
    if (activeTool !== "summarize") return;

    const controller = new AbortController();

    const loadRecords = async () => {
      setRecordsLoading(true);
      setRecordsError("");
      setResourceList([]);
      setResourceId("");

      try {
        const endpoint =
          resourceType === "task" ? "/tasks" : "/projects";

        const response = await fetch(`${API_BASE}${endpoint}`, {
          method: "GET",
          credentials: "include",
          signal: controller.signal,
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message || `Unable to load ${resourceType}s.`
          );
        }

        const records =
          resourceType === "task"
            ? data.tasks || []
            : data.projects || [];

        setResourceList(records);
      } catch (err) {
        if (err.name !== "AbortError") {
          setRecordsError(
            err.message || `Unable to load ${resourceType}s.`
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setRecordsLoading(false);
        }
      }
    };

    loadRecords();

    return () => controller.abort();
  }, [activeTool, resourceType]);

  /* -------------------- SEND REQUEST TO BACKEND -------------------- */

  const sendRequest = async (payload, displayText) => {
    if (loading) return;

    setError("");
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: displayText,
      },
    ]);

    try {
      const response = await fetch(`${API_BASE}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          ...payload,
          history: messages.slice(-10),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "AI request failed.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "model",
          text: data.reply,
        },
      ]);
    } catch (err) {
      setError(err.message || "Unable to connect to PulseWorks AI.");

      setMessages((previous) => previous.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  /* -------------------- NORMAL CHAT -------------------- */

  const sendMessage = async (event) => {
    event?.preventDefault();

    const message = input.trim();

    if (!message || loading) return;

    setInput("");
    setActiveTool("chat");

    await sendRequest(
      {
        action: "chat",
        message,
      },
      message
    );
  };

  /* -------------------- GENERATE REPORT -------------------- */

  const generateReport = async () => {
    if (loading) return;

    const labels = {
      overview: "Generate an overall workspace report",
      overdue: "Generate an overdue tasks report",
      employeeWorkload: "Generate an employee workload report",
      projectStatus: "Generate a project status report",
      weeklyProgress: "Generate a weekly progress report",
    };

    await sendRequest(
      {
        action: "report",
        reportType,
      },
      labels[reportType]
    );

    setActiveTool("chat");
  };

  /* -------------------- SUMMARIZE TASK OR PROJECT -------------------- */

  const summarizeRecord = async () => {
    if (!resourceId) {
      setError(`Please select a ${resourceType} first.`);
      return;
    }

    const selectedRecord = resourceList.find(
      (item) => String(item._id) === String(resourceId)
    );

    if (!selectedRecord) {
      setError("Selected record could not be found. Please select it again.");
      return;
    }

    const recordName =
      resourceType === "task"
        ? selectedRecord.title
        : selectedRecord.name;

    await sendRequest(
      {
        action: "summarize",
        resourceType,
        resourceId,
      },
      `Summarize ${resourceType}: ${recordName}`
    );

    setActiveTool("chat");
  };

  /* -------------------- NEW CHAT -------------------- */

  const clearConversation = () => {
    if (loading) return;

    setMessages([
      {
        role: "model",
        text: "Hello! I'm PulseWorks AI. What would you like to explore in your workspace?",
      },
    ]);

    setInput("");
    setError("");
    setActiveTool("chat");
  };

  /* -------------------- CHAT PANEL -------------------- */

  return (
    <>
      {/* FLOATING AI BUTTON */}

      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open PulseWorks AI assistant"
          title="Chat with PulseWorks AI"
          className="fixed bottom-6 right-6 z-[60] flex h-16 w-16 items-center justify-center rounded-full bg-[#637545] text-white shadow-xl transition duration-200 hover:scale-105 hover:bg-[#455230] focus:outline-none focus:ring-4 focus:ring-[#9BA685]/50"
        >
          <Bot size={29} />

          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#EBEBD8] bg-white">
            <span className="h-2 w-2 rounded-full bg-green-500" />
          </span>
        </button>
      )}

      {/* CHAT WINDOW */}

      {isOpen && (
        <div className="fixed bottom-5 right-4 z-[60] flex h-[min(680px,calc(100dvh-2.5rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#9BA685]/60 bg-white shadow-2xl sm:bottom-6 sm:right-6">

          {/* HEADER */}

          <div className="flex shrink-0 items-center justify-between bg-[#455230] px-4 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                <Bot size={24} />
              </div>

              <div>
                <h2 className="font-semibold">PulseWorks AI</h2>

                <p className="flex items-center gap-1 text-xs text-[#DCE3D1]">
                  <span className="h-2 w-2 rounded-full bg-green-400" />
                  Workspace Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearConversation}
                disabled={loading}
                title="New chat"
                aria-label="New chat"
                className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <RotateCcw size={17} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize chatbot"
                aria-label="Minimize chatbot"
                className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <Minus size={19} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chatbot"
                aria-label="Close chatbot"
                className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>
          </div>

          {/* QUICK ACTION TABS */}

          <div className="grid shrink-0 grid-cols-3 border-b border-[#9BA685]/40 bg-[#F7F7EF]">
            <button
              type="button"
              onClick={() => {
                setActiveTool("chat");
                setError("");
              }}
              className={`flex items-center justify-center gap-1.5 border-b-2 px-2 py-3 text-xs font-medium ${
                activeTool === "chat"
                  ? "border-[#637545] text-[#455230]"
                  : "border-transparent text-gray-500 hover:text-[#455230]"
              }`}
            >
              <MessageCircle size={15} />
              Chat
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTool("summarize");
                setError("");
              }}
              className={`flex items-center justify-center gap-1.5 border-b-2 px-2 py-3 text-xs font-medium ${
                activeTool === "summarize"
                  ? "border-[#637545] text-[#455230]"
                  : "border-transparent text-gray-500 hover:text-[#455230]"
              }`}
            >
              <FileText size={15} />
              Summarize
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTool("report");
                setError("");
              }}
              className={`flex items-center justify-center gap-1.5 border-b-2 px-2 py-3 text-xs font-medium ${
                activeTool === "report"
                  ? "border-[#637545] text-[#455230]"
                  : "border-transparent text-gray-500 hover:text-[#455230]"
              }`}
            >
              <BarChart3 size={15} />
              Reports
            </button>
          </div>

          {/* SUMMARIZE TOOL */}

          {activeTool === "summarize" && (
            <div className="shrink-0 border-b border-[#9BA685]/30 bg-[#F7F7EF] p-3">
              <p className="mb-2 text-sm font-semibold text-[#455230]">
                Summarize a task or project
              </p>

              {/* SELECT RESOURCE TYPE */}

              <select
                value={resourceType}
                onChange={(event) => {
                  setResourceType(event.target.value);
                  setResourceId("");
                  setError("");
                }}
                className="mb-3 w-full rounded-lg border border-[#9BA685] bg-white px-3 py-2.5 text-sm text-[#455230] outline-none focus:ring-2 focus:ring-[#9BA685]/40"
              >
                <option value="task">Select a Task</option>
                <option value="project">Select a Project</option>
              </select>

              {/* SELECT TASK OR PROJECT */}

              <select
                value={resourceId}
                onChange={(event) => {
                  setResourceId(event.target.value);
                  setError("");
                }}
                disabled={recordsLoading || resourceList.length === 0}
                className="w-full rounded-lg border border-[#9BA685] bg-white px-3 py-2.5 text-sm text-[#455230] outline-none focus:ring-2 focus:ring-[#9BA685]/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">
                  {recordsLoading
                    ? `Loading ${resourceType}s...`
                    : `Choose a ${resourceType}`}
                </option>

                {resourceList.map((item) => (
                  <option key={item._id} value={item._id}>
                    {resourceType === "task" ? item.title : item.name}
                  </option>
                ))}
              </select>

              {recordsLoading && (
                <p className="mt-2 flex items-center gap-2 text-xs text-[#637545]">
                  <LoaderCircle size={14} className="animate-spin" />
                  Loading workspace records...
                </p>
              )}

              {!recordsLoading && !recordsError && resourceList.length === 0 && (
                <p className="mt-2 text-xs text-gray-500">
                  No {resourceType}s found in your workspace.
                </p>
              )}

              {recordsError && (
                <p className="mt-2 text-xs text-red-600">
                  {recordsError}
                </p>
              )}

              <button
                type="button"
                onClick={summarizeRecord}
                disabled={loading || recordsLoading || !resourceId}
                className="mt-3 w-full rounded-lg bg-[#637545] px-3 py-2.5 text-sm font-medium text-white hover:bg-[#455230] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "Generating Summary..."
                  : `Summarize ${resourceType}`}
              </button>
            </div>
          )}

          {/* REPORT TOOL */}

          {activeTool === "report" && (
            <div className="shrink-0 border-b border-[#9BA685]/30 bg-[#F7F7EF] p-3">
              <p className="mb-2 text-sm font-semibold text-[#455230]">
                Generate a workspace report
              </p>

              <select
                value={reportType}
                onChange={(event) => setReportType(event.target.value)}
                className="w-full rounded-lg border border-[#9BA685] bg-white px-3 py-2 text-sm text-[#455230] outline-none"
              >
                <option value="overview">Workspace overview</option>
                <option value="overdue">Overdue tasks</option>
                <option value="employeeWorkload">Employee workload</option>
                <option value="projectStatus">Project status</option>
                <option value="weeklyProgress">Weekly progress</option>
              </select>

              <button
                type="button"
                onClick={generateReport}
                disabled={loading}
                className="mt-2 w-full rounded-lg bg-[#637545] px-3 py-2 text-sm font-medium text-white hover:bg-[#455230] disabled:opacity-50"
              >
                Generate Report
              </button>
            </div>
          )}

          {/* MESSAGES */}

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-white p-3 sm:p-4">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`flex ${
                  item.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {item.role === "model" && (
                  <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EBEBD8] text-[#637545]">
                    <Sparkles size={15} />
                  </div>
                )}

                <div
                  className={`max-w-[85%] min-w-0 break-words rounded-2xl px-3 py-2.5 text-sm leading-6 ${
                    item.role === "user"
                      ? "rounded-br-sm whitespace-pre-wrap bg-[#637545] text-white"
                      : "rounded-bl-sm bg-[#F1F2E9] text-[#455230]"
                  }`}
                >
                  {item.role === "model" ? (
                    <div className="space-y-2 [&_h1]:mb-2 [&_h1]:mt-3 [&_h1]:text-base [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-3 [&_h2]:text-base [&_h2]:font-bold [&_h3]:mb-1.5 [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-bold [&_p]:mb-2 [&_p]:last:mb-0 [&_strong]:font-bold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_li]:pl-1 [&_hr]:my-3 [&_hr]:border-[#9BA685]/50 [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-[#9BA685] [&_blockquote]:pl-3 [&_blockquote]:italic">
                      <ReactMarkdown
                        components={{
                          table: ({ children }) => (
                            <div className="my-3 w-full overflow-x-auto">
                              <table className="w-full border-collapse text-left text-xs">
                                {children}
                              </table>
                            </div>
                          ),
                          th: ({ children }) => (
                            <th className="border border-[#9BA685] bg-[#EBEBD8] px-2 py-2 font-semibold">
                              {children}
                            </th>
                          ),
                          td: ({ children }) => (
                            <td className="border border-[#9BA685]/60 px-2 py-2">
                              {children}
                            </td>
                          ),
                          code: ({ children, className }) => (
                            <code className={`${className || ""} rounded bg-[#E5E8DA] px-1 py-0.5 text-xs font-mono`}>
                              {children}
                            </code>
                          ),
                        }}
                      >
                        {item.text || ""}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    item.text
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && activeTool === "chat" && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-medium text-gray-500">
                  Try asking:
                </p>

                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setInput(suggestion)}
                    className="block w-full rounded-lg border border-[#9BA685]/60 px-3 py-2 text-left text-xs text-[#455230] transition hover:bg-[#EBEBD8]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-sm text-[#637545]">
                <LoaderCircle className="animate-spin" size={18} />
                PulseWorks AI is thinking...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600"
              >
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* MESSAGE INPUT */}

          <form
            onSubmit={sendMessage}
            className="flex shrink-0 items-end gap-2 border-t border-[#9BA685]/40 bg-white p-3"
          >
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage(event);
                }
              }}
              rows={1}
              placeholder="Ask about your workspace..."
              className="max-h-24 min-h-11 min-w-0 flex-1 resize-y rounded-xl border border-[#9BA685] px-3 py-2.5 text-sm text-[#455230] outline-none focus:ring-2 focus:ring-[#9BA685]/40"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#637545] text-white transition hover:bg-[#455230] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export default AIAssistant;
